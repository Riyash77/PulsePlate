const path = require('path');
const fs = require('fs');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

let dbInstance = null;
let initPromise = null;

async function applyFleetExpansion(db, useExternal) {
  const migrationPath = path.join(__dirname, '../../../database/fleet_expansion.sql');
  const migration = fs.readFileSync(migrationPath, 'utf8');

  if (useExternal) {
    await db.query(migration);
  } else {
    await db.exec(migration);
  }
  await applyStudentSchema(db);
  await applyDriverSchema(db);

  const demoDriverHash = await bcrypt.hash('Driver1', 10);
  await db.query(
    `UPDATE users SET password_hash = $1 WHERE email LIKE 'driver%@example.test' AND driver_code IS NULL`,
    [demoDriverHash]
  );
}

async function applyDriverSchema(db) {
  await db.query(`ALTER TABLE users
    ADD COLUMN IF NOT EXISTS driver_code VARCHAR(50) UNIQUE,
    ADD COLUMN IF NOT EXISTS driver_account VARCHAR(255) UNIQUE,
    ADD COLUMN IF NOT EXISTS driver_local_test BOOLEAN NOT NULL DEFAULT TRUE`);
  await db.query('ALTER TABLE drivers ALTER COLUMN license_number DROP NOT NULL');
}

async function applyStudentSchema(db) {
  await db.query(`ALTER TABLE students
    ADD COLUMN IF NOT EXISTS portal_email VARCHAR(255) UNIQUE,
    ADD COLUMN IF NOT EXISTS study_year SMALLINT,
    ADD COLUMN IF NOT EXISTS department VARCHAR(100),
    ADD COLUMN IF NOT EXISTS address_location VARCHAR(255),
    ADD COLUMN IF NOT EXISTS local_test BOOLEAN NOT NULL DEFAULT FALSE`);

}

async function configureStaff(db) {
  const accounts = [
    ['ADMIN', '23ec094@kpriet.ac.in', process.env.STAFF_ADMIN_PASSWORD],
    ['AO', 'riyashmoorthy@gmail.com', process.env.STAFF_AO_PASSWORD],
  ];
  for (const [role, email, password] of accounts) {
    if (!password) continue;
    const { rows } = await db.query(
      'SELECT id, password_hash FROM users WHERE role = $1 AND email = $2 AND is_active',
      [role, email]
    );
    if (rows.length !== 1) throw Error(`Expected one active ${role} account`);
    if (!await bcrypt.compare(password, rows[0].password_hash)) {
      await db.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [await bcrypt.hash(password, 12), rows[0].id]);
    }
  }
}

async function getDb() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const pgHost = process.env.DB_HOST || 'localhost';
    const pgPort = parseInt(process.env.DB_PORT || '5432');
    let useExternal = false;

    // 1. Try external PostgreSQL if available (Render, Neon, Supabase, or local PG)
    try {
      const { Pool } = require('pg');
      const connectionString = process.env.DATABASE_URL;
      const isCloudOrSSL = Boolean(connectionString) || process.env.DB_SSL === 'true';

      const poolConfig = connectionString
        ? {
            connectionString,
            ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
            connectionTimeoutMillis: 5000,
          }
        : {
            host: pgHost,
            port: pgPort,
            database: process.env.DB_NAME || 'pulseplate',
            user: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'postgres',
            ssl: isCloudOrSSL ? { rejectUnauthorized: false } : false,
            connectionTimeoutMillis: 2000,
          };

      const testPool = new Pool(poolConfig);
      await testPool.query('SELECT 1');
      console.log('✅ Connected to external PostgreSQL database');

      // Check if external database needs schema & seed data
      let needsInit = false;
      try {
        const check = await testPool.query("SELECT 1 FROM information_schema.tables WHERE table_name = 'users'");
        if (check.rows.length === 0) needsInit = true;
      } catch {
        needsInit = true;
      }

      if (needsInit) {
        console.log('📦 Bootstrapping external PostgreSQL schema and seed data...');
        const schemaPath = path.join(__dirname, '../../../database/schema.sql');
        const seedPath = path.join(__dirname, '../../../database/seed.sql');

        let schema = fs.readFileSync(schemaPath, 'utf8');
        await testPool.query(schema);

        let seed = fs.readFileSync(seedPath, 'utf8');
        await testPool.query(seed);

        const passwords = {
          AO: await bcrypt.hash('AO@KPRIET', 10),
          ADMIN94: await bcrypt.hash('23EC094', 10),
          ADMIN15: await bcrypt.hash('23EC115', 10),
          ADMINL3: await bcrypt.hash('23ECL03', 10),
          DRIVER: await bcrypt.hash('Driver1', 10),
          STUDENT: await bcrypt.hash('Student1', 10),
        };

        await testPool.query(`UPDATE users SET password_hash = $1 WHERE email = 'riyashmoorthy@gmail.com'`, [passwords.AO]);
        await testPool.query(`UPDATE users SET password_hash = $1 WHERE email = '23ec094@kpriet.ac.in'`, [passwords.ADMIN94]);
        await testPool.query(`UPDATE users SET password_hash = $1 WHERE email = '23ec115@kpriet.ac.in'`, [passwords.ADMIN15]);
        await testPool.query(`UPDATE users SET password_hash = $1 WHERE email = '23ecl03@kpriet.ac.in'`, [passwords.ADMINL3]);
        await testPool.query(`UPDATE users SET password_hash = $1 WHERE role = 'DRIVER'`, [passwords.DRIVER]);
        await testPool.query(`UPDATE users SET password_hash = $1 WHERE role = 'STUDENT'`, [passwords.STUDENT]);

        console.log('✅ External Database initialized with all demo users and credentials!');
      }

      dbInstance = testPool;
      useExternal = true;
    } catch (err) {
      if (process.env.DATABASE_URL) throw err;
      console.log('ℹ️ External PostgreSQL connection not available (' + err.message + '), falling back to PGlite...');
      useExternal = false;
    }

    // 2. Fall back to embedded persistent PGlite (PostgreSQL WASM with disk storage)
    if (!useExternal) {
      console.log('⚡ Using Embedded PostgreSQL (PGlite)...');
      const { PGlite } = require('@electric-sql/pglite');
      const dataDir = path.join(__dirname, '../../../database/pgdata');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      const pglite = new PGlite(dataDir);

      let needsInit = false;
      try {
        const check = await pglite.query('SELECT COUNT(*) FROM users');
        if (parseInt(check.rows[0].count, 10) === 0) needsInit = true;
      } catch {
        needsInit = true;
      }

      if (needsInit) {
        console.log('📦 Bootstrapping database schema and seed data...');
        const schemaPath = path.join(__dirname, '../../../database/schema.sql');
        const seedPath = path.join(__dirname, '../../../database/seed.sql');

        let schema = fs.readFileSync(schemaPath, 'utf8');
        schema = schema.replace(/CREATE EXTENSION IF NOT EXISTS "uuid-ossp";/g, '');
        schema = schema.replace(/uuid_generate_v4\(\)/g, 'gen_random_uuid()');
        await pglite.exec(schema);

        let seed = fs.readFileSync(seedPath, 'utf8');
        await pglite.exec(seed);

        // Update real password hashes
        const passwords = {
          AO: await bcrypt.hash('AO@KPRIET', 10),
          ADMIN94: await bcrypt.hash('23EC094', 10),
          ADMIN15: await bcrypt.hash('23EC115', 10),
          ADMINL3: await bcrypt.hash('23ECL03', 10),
          DRIVER: await bcrypt.hash('Driver1', 10),
          STUDENT: await bcrypt.hash('Student1', 10),
        };

        await pglite.query(`UPDATE users SET password_hash = $1 WHERE email = 'riyashmoorthy@gmail.com'`, [passwords.AO]);
        await pglite.query(`UPDATE users SET password_hash = $1 WHERE email = '23ec094@kpriet.ac.in'`, [passwords.ADMIN94]);
        await pglite.query(`UPDATE users SET password_hash = $1 WHERE email = '23ec115@kpriet.ac.in'`, [passwords.ADMIN15]);
        await pglite.query(`UPDATE users SET password_hash = $1 WHERE email = '23ecl03@kpriet.ac.in'`, [passwords.ADMINL3]);
        await pglite.query(`UPDATE users SET password_hash = $1 WHERE role = 'DRIVER'`, [passwords.DRIVER]);
        await pglite.query(`UPDATE users SET password_hash = $1 WHERE role = 'STUDENT'`, [passwords.STUDENT]);

        console.log('✅ Embedded Database initialized with all demo users and credentials!');
      } else {
        console.log('✅ Embedded PostgreSQL database loaded.');
      }

      dbInstance = pglite;
    }

    await applyFleetExpansion(dbInstance, useExternal);
    const accountFile = '/etc/secrets/render-accounts.json';
    if (fs.existsSync(accountFile)) {
      const { applyRenderAccounts } = require('./renderAccounts');
      const client = useExternal ? await dbInstance.connect() : dbInstance;
      try {
        await applyRenderAccounts(client, fs.readFileSync(accountFile, 'utf8'));
      } catch (err) {
        console.error('Render account initialization failed:', err.code || err.name);
        throw new Error('Could not initialize Render accounts. Check the backend secret file.');
      } finally {
        if (useExternal) client.release();
      }
    } else {
      await configureStaff(dbInstance);
    }
    return dbInstance;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    throw err;
  }
}

const pool = {
  getDb,
  applyStudentSchema,
  applyDriverSchema,
  query: async (text, params) => {
    const db = await getDb();
    return db.query(text, params);
  },
  on: (event, handler) => {
    if (event === 'connect') {
      getDb().then(() => handler()).catch(() => {});
    }
  },
};

module.exports = pool;
