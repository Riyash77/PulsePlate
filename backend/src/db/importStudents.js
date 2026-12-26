const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcryptjs');
const pool = require('./pool');

function readRoster(file, local, newPassword) {
  const rows = JSON.parse(execFileSync('python', [path.join(__dirname, 'readRoster.py'), file,
    'name', 'year', 'roll.no', 'address location', 'bus no', 'gmail account', 'password', 'dep'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }));
  if (!rows.length) throw Error('Empty roster');
  const rolls = new Set();
  const emails = new Set();
  const passwords = new Set();
  return rows.map(([name, year, roll, address, bus, email, password, department], i) => {
    email = email.trim().toLowerCase();
    roll = roll.trim().toUpperCase();
    if (newPassword) password = newPassword(email, roll);
    if (!/^[1-4]$/.test(year) || !/^\d{1,2}$/.test(bus) || !/^[a-z0-9]+$/i.test(roll)
      || email !== `${roll.toLowerCase()}@kpriet.ac.in` || rolls.has(roll) || emails.has(email)) {
      throw Error(`Invalid or duplicate student on record ${i + 1}`);
    }
    if (!local && (password.length < 16 || Buffer.byteLength(password) > 72 ||
        password.toUpperCase().includes(roll) || passwords.has(password))) {
      throw Error(`Use a unique random password of 16-72 bytes on record ${i + 1}`);
    }
    rolls.add(roll);
    emails.add(email);
    passwords.add(password);
    return { name, year, roll, address, bus: `Bus ${bus.padStart(2, '0')}`, email, password, department };
  });
}

async function importRoster(db, rows, local) {
  console.log(`Hashing ${rows.length} student passwords before import...`);
  for (const row of rows) {
    row.hash = await bcrypt.hash(row.password, 10);
    delete row.password;
  }
  await saveStudents(db, rows, local);
}

async function saveStudents(db, rows, local, inTransaction = false) {
  const buses = await db.query(`SELECT b.id, b.bus_number, r.stops FROM buses b
    LEFT JOIN routes r ON r.id = b.route_id WHERE b.is_active`);
  const existing = await db.query(`SELECT s.user_id, s.roll_number, s.portal_email, s.local_test, u.role
    FROM students s JOIN users u ON u.id = s.user_id WHERE s.portal_email IS NOT NULL`);
  const accounts = new Map(existing.rows.map(s => [s.portal_email, s]));
  for (const row of rows) {
    const bus = buses.rows.find(b => b.bus_number === row.bus);
    if (!bus) throw Error(`Missing fleet assignment: ${row.bus}`);
    const current = accounts.get(row.email);
    if (current && (current.roll_number !== row.roll || current.role !== 'STUDENT' || current.local_test !== local)) {
      throw Error('Existing account conflicts with roster. Import cancelled.');
    }
    row.uid = current?.user_id || randomUUID();
    row.bus_id = bus.id;
    const stop = bus.stops?.find(s => s.name.toLowerCase() === row.address.trim().toLowerCase());
    row.stop = stop?.name;
    row.stop_order = stop?.order;
  }

  if (!inTransaction) await db.query('BEGIN');
  try {
    // Archive only the five seeded identities. Never attach a new profile to an old session.
    await db.query(`UPDATE users SET is_active = false WHERE role = 'STUDENT'
      AND id::text ~ '^00000000-0000-0000-0002-00000000000[1-5]$'
      AND email ~ '^student[1-5]@kpriet[.]ac[.]in$'`);
    await db.query(`UPDATE students s SET roll_number = 'demo-' || s.roll_number
      FROM users u WHERE s.user_id = u.id AND NOT u.is_active AND s.portal_email IS NULL
      AND u.id::text ~ '^00000000-0000-0000-0002-00000000000[1-5]$'
      AND u.email ~ '^student[1-5]@kpriet[.]ac[.]in$' AND s.roll_number LIKE '23EC00_'`);
    await db.query(`CREATE TEMP TABLE roster ON COMMIT DROP AS
      SELECT * FROM jsonb_to_recordset($1::jsonb) AS t(uid uuid, name text, year smallint,
        roll text, address text, bus_id uuid, email text, hash text, department text, stop text, stop_order int)`,
      [JSON.stringify(rows)]);
    // The student portal has its own email namespace; staff may share a college address.
    await db.query(`INSERT INTO users (id, name, email, password_hash, role)
      SELECT uid, name, uid::text || '@students.invalid', hash, 'STUDENT' FROM roster
      ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
      WHERE users.role = 'STUDENT'`);
    await db.query(`INSERT INTO students (user_id, name, roll_number, selected_bus_id, boarding_stop,
        boarding_stop_order, portal_email, study_year, department, address_location, local_test)
      SELECT uid, name, roll, bus_id, stop, stop_order, email, year, department, address, $1 FROM roster
      ON CONFLICT (portal_email) DO UPDATE SET name = EXCLUDED.name, study_year = EXCLUDED.study_year,
        department = EXCLUDED.department, address_location = EXCLUDED.address_location,
        selected_bus_id = EXCLUDED.selected_bus_id, boarding_stop = EXCLUDED.boarding_stop,
        boarding_stop_order = EXCLUDED.boarding_stop_order, updated_at = NOW()`, [local]);
    if (!inTransaction) await db.query('COMMIT');
  } catch (err) {
    if (!inTransaction) await db.query('ROLLBACK');
    throw err;
  }
  if (!inTransaction) console.log(`Imported ${rows.length} students. ${rows.filter(r => !r.stop).length} need a boarding stop selected.`);
}

async function main() {
  const [, , mode, file] = process.argv;
  const local = mode === 'local';
  if (!local && mode !== 'render') throw Error('Specify local or render');
  if (local && (process.env.DATABASE_URL || process.env.NODE_ENV === 'production' ||
      !['localhost', '127.0.0.1'].includes(process.env.DB_HOST || 'localhost'))) {
    throw Error('Local test passwords require a local development database');
  }
  if (!local && (!file || !process.env.DATABASE_URL)) throw Error('Supply a secure workbook and DATABASE_URL');
  const rows = readRoster(file || path.resolve(__dirname, '../../../Students database.xlsx'), local);
  let db;
  let localPool;
  if (local) {
    db = await pool.getDb();
    if (db.connect) {
      localPool = db;
      db = await localPool.connect();
    }
  } else {
    const { Client } = require('pg');
    const url = new URL(process.env.DATABASE_URL);
    if (url.search) throw Error('Use the external PostgreSQL URL without SSL overrides');
    db = new Client({ connectionString: url.href, ssl: { rejectUnauthorized: true } });
    await db.connect();
  }
  try {
    if (!local) await pool.applyStudentSchema(db);
    await importRoster(db, rows, local);
  } finally {
    if (localPool) {
      db.release();
      await localPool.end();
    }
    else if (db.close) await db.close();
    else await db.end();
  }
}

if (require.main === module) {
  main().catch(err => {
    console.error('Student import failed:', err.code || err.message);
    process.exitCode = 1;
  });
}

module.exports = { importRoster, readRoster, saveStudents };
