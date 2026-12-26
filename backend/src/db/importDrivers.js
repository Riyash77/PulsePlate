const { execFileSync } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const pool = require('./pool');

function readDrivers(file) {
  return JSON.parse(execFileSync('python', [path.join(__dirname, 'readRoster.py'), file,
    'driver id', 'account', 'password', 'name', 'substitute or not', 'assigned bus'], { encoding: 'utf8' }));
}

async function prepareDrivers(rows, newPassword) {
  const codes = new Set();
  const accounts = new Set();
  const buses = new Set();
  const roster = [];
  for (const [rawCode, rawAccount, password, name, role, bus] of rows) {
    const code = rawCode.trim().toUpperCase();
    const account = rawAccount.trim().toLowerCase();
    const main = role === 'Main Driver';
    if (!/^D\d{3}$/.test(code) || codes.has(code) || !/^[^\s@]+@[^\s@]+$/.test(account) ||
        accounts.has(account) || !password || Buffer.byteLength(password) > 72 ||
        (main ? !/^Bus \d{2}$/.test(bus) || buses.has(bus) : role !== 'Substitute Driver')) {
      throw Error(`Invalid or duplicate driver record ${roster.length + 1}`);
    }
    codes.add(code);
    accounts.add(account);
    if (main) buses.add(bus);
    const secret = newPassword ? newPassword(account, code) : password;
    roster.push({ code, account, name: name.trim(), bus: main ? bus : null, hash: await bcrypt.hash(secret, 10) });
  }
  if (!buses.size) throw Error('No main drivers in workbook');
  return roster;
}

async function importDrivers(db, rows) {
  return saveDrivers(db, await prepareDrivers(rows), true);
}

async function saveDrivers(db, roster, local, inTransaction = false) {
  if (!inTransaction) await db.query('BEGIN');
  try {
    for (const { code, account, name, bus, hash } of roster) {
      const { rows: matches } = await db.query(`
        SELECT u.id, u.driver_code, b.bus_number FROM users u
        JOIN drivers d ON d.user_id = u.id LEFT JOIN buses b ON b.id = d.assigned_bus_id
        WHERE u.role = 'DRIVER' AND (u.driver_code = $1 OR b.bus_number = $2)
        FOR UPDATE OF u, d`, [code, bus]);
      const current = matches[0];
      if (matches.length > 1 || (bus && !current) || (current && (current.bus_number !== bus ||
          (current.driver_code && current.driver_code !== code)))) {
        throw Error(`Driver assignment conflict for ${code}`);
      }
      const id = current?.id || randomUUID();
      const conflict = await db.query(`SELECT 1 FROM users WHERE id <> $1
        AND (lower(email) = $2 OR driver_account = $2)`, [id, account]);
      if (conflict.rows.length) throw Error(`Account conflict for ${code}`);
      if (!current) {
        await db.query(`INSERT INTO users (id, email, role, name, password_hash)
          VALUES ($1, $2, 'DRIVER', $3, $4)`, [id, account, name, hash]);
        await db.query(`INSERT INTO drivers (user_id, name, is_present) VALUES ($1, $2, false)`, [id, name]);
      } else {
        await db.query('UPDATE drivers SET name = $1 WHERE user_id = $2', [name, id]);
      }
      await db.query(`UPDATE users SET driver_code = $1, driver_account = $2, password_hash = $3,
        name = $4, driver_local_test = $6, updated_at = NOW() WHERE id = $5`, [code, account, hash, name, id, local]);
    }
    if (!inTransaction) await db.query('COMMIT');
  } catch (err) {
    if (!inTransaction) await db.query('ROLLBACK');
    throw err;
  }
  return roster.length;
}

async function main() {
  if (process.env.DATABASE_URL || process.env.NODE_ENV === 'production' ||
      !['localhost', '127.0.0.1'].includes(process.env.DB_HOST || 'localhost')) {
    throw Error('Workbook driver passwords are for local testing only');
  }
  const file = process.argv[2] || path.resolve(__dirname, "../../../Driver's database.xlsx");
  const rows = readDrivers(file);
  const db = await pool.getDb();
  const client = db.connect ? await db.connect() : db;
  try {
    console.log(`Imported ${await importDrivers(client, rows)} driver accounts.`);
  } finally {
    if (client.release) client.release();
    if (db.close) await db.close();
    else await db.end();
  }
}

if (require.main === module) {
  main().catch(err => {
    console.error('Driver import failed:', err.code || err.message);
    process.exitCode = 1;
  });
}

module.exports = { importDrivers, readDrivers, prepareDrivers, saveDrivers };
