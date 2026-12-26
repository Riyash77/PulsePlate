const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const bcrypt = require('bcryptjs');
const pool = require('../src/db/pool');
const { importRoster } = require('../src/db/importStudents');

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
