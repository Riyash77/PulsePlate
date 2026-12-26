const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const bcrypt = require('bcryptjs');
const pool = require('../src/db/pool');
const { importRoster } = require('../src/db/importStudents');
const { importDrivers } = require('../src/db/importDrivers');
const { applyRenderAccounts } = require('../src/db/renderAccounts');
const { login, studentLogin } = require('../src/controllers/authController');

test('roster preserves staff identities and maps students to their assigned buses', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const file of ['schema.sql', 'seed.sql', 'fleet_expansion.sql']) {
    await db.exec(readFileSync(path.resolve(__dirname, '../../database', file), 'utf8'));
  }
  await pool.applyStudentSchema(db);
  const { rows: [staff] } = await db.query("SELECT id, email FROM users WHERE role = 'ADMIN' LIMIT 1");
  const roster = [
    { name: 'Test A', roll: staff.email.split('@')[0].toUpperCase(), email: staff.email,
      year: 4, department: 'EC', address: 'Peelamedu', bus: 'Bus 01', password: 'test-only-a' },
    { name: 'Test B', roll: '23EC001', email: '23ec001@kpriet.ac.in',
      year: 2, department: 'EC', address: 'Unlisted location', bus: 'Bus 30', password: 'test-only-b' },
  ];
  await importRoster(db, structuredClone(roster), true);
  const read = async () => (await db.query(`SELECT u.id, u.password_hash, s.portal_email,
    s.boarding_stop, b.bus_number FROM students s JOIN users u ON u.id = s.user_id
    JOIN buses b ON b.id = s.selected_bus_id WHERE u.is_active ORDER BY s.name`)).rows;
  const students = await read();
  assert.equal(students.length, 2);
  assert.notEqual(students[0].id, staff.id);
  assert.equal(students[0].portal_email, staff.email);
  assert.equal(students[0].boarding_stop, 'Peelamedu');
  assert.equal(students[1].boarding_stop, null);
  assert.equal(students[1].bus_number, 'Bus 30');
  assert.ok(await bcrypt.compare(roster[1].password, students[1].password_hash));
  roster[1].bus = 'Bus 02';
  await importRoster(db, structuredClone(roster), true);
  const updated = await read();
  assert.deepEqual(updated.map(s => s.id), students.map(s => s.id));
  assert.equal(updated[1].bus_number, 'Bus 02');
  await assert.rejects(importRoster(db, roster, false), /conflicts with roster/);
});

test('driver imports retain the main assignment and create one unassigned substitute on reimport', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const file of ['schema.sql', 'seed.sql', 'fleet_expansion.sql']) {
    await db.exec(readFileSync(path.resolve(__dirname, '../../database', file), 'utf8'));
  }
  await pool.applyDriverSchema(db);
  const rows = [
    ['D010', 'main@example.invalid', 'test-main', 'Main', 'Main Driver', 'Bus 10'],
    ['D031', 'sub@example.invalid', 'test-sub', 'Sub', 'Substitute Driver', '-'],
  ];
  await importDrivers(db, rows);
  rows[0][2] = 'changed-test-password';
  await importDrivers(db, rows);
  const result = await db.query(`SELECT u.driver_account, u.password_hash, b.bus_number FROM users u
    JOIN drivers d ON d.user_id = u.id LEFT JOIN buses b ON b.id = d.assigned_bus_id
    WHERE u.driver_code IS NOT NULL ORDER BY u.driver_code`);
  assert.equal(result.rows.length, 2);
  assert.equal(result.rows[0].bus_number, 'Bus 10');
  assert.equal(result.rows[1].bus_number, null);
  for (const [i, user] of result.rows.entries()) {
    assert.equal(user.driver_account, rows[i][1]);
    assert.ok(await bcrypt.compare(rows[i][2], user.password_hash));
  }
});

test('Render imports are atomic and allow hosted student, driver and staff sign-in', async t => {
  const db = new PGlite();
  t.after(() => db.close());
  for (const file of ['schema.sql', 'seed.sql', 'fleet_expansion.sql']) {
    await db.exec(readFileSync(path.resolve(__dirname, '../../database', file), 'utf8'));
  }
  await pool.applyStudentSchema(db);
  await pool.applyDriverSchema(db);
  const { rows: staff } = await db.query(`SELECT role, email FROM users
    WHERE role = 'AO' OR id = '00000000-0000-0000-0000-000000000002'`);
  const password = require('node:crypto').randomUUID();
  const hash = await bcrypt.hash(password, 10);
  const data = {
    version: 1, staff: staff.map(row => ({ ...row, hash })),
    students: [{ roll: '24EC999', email: '24ec999@kpriet.ac.in', name: 'Student', bus: 'Bus 99',
      address: 'Peelamedu', year: 2, department: 'EC', hash }],
    drivers: [{ code: 'D010', account: 'driver10@example.invalid', name: 'Driver', bus: 'Bus 10', hash }],
  };
  await assert.rejects(applyRenderAccounts(db, JSON.stringify(data)), /Missing fleet assignment/);
  assert.equal((await db.query('SELECT id FROM users WHERE driver_code IS NOT NULL')).rows.length, 0);
  data.students[0].bus = 'Bus 01';
  await applyRenderAccounts(db, JSON.stringify(data));
  assert.equal((await db.query("SELECT id FROM users WHERE role = 'ADMIN' AND is_active")).rows.length, 1);
  await db.query(`UPDATE students SET boarding_stop = 'Updated' WHERE roll_number = '24EC999'`);
  await applyRenderAccounts(db, JSON.stringify(data));
  t.mock.method(pool, 'query', db.query.bind(db));
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = require('node:crypto').randomUUID();
  t.after(() => {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  });
  for (const { role, email } of [...staff, { role: 'DRIVER', email: data.drivers[0].account },
    { role: 'STUDENT', email: data.students[0].email }]) {
    let response;
    const handler = role === 'STUDENT' ? studentLogin : login;
    await handler({ body: { email, password }, headers: { 'x-forwarded-for': '192.0.2.1' },
      socket: { remoteAddress: '192.0.2.1' } },
    { status() { return this; }, json(body) { response = body; } });
    assert.equal(response.user?.role, role);
    if (role === 'STUDENT') assert.equal(response.user.student.boarding_stop, 'Updated');
  }
});
