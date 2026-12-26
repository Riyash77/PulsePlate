const { createHash } = require('node:crypto');
const { saveStudents } = require('./importStudents');
const { saveDrivers } = require('./importDrivers');

async function applyRenderAccounts(db, contents) {
  const digest = createHash('sha256').update(contents).digest('hex');
  const { version, students, drivers, staff } = JSON.parse(contents);
  if (version !== 1 || !Array.isArray(students) || !students.length || !Array.isArray(drivers) ||
      !drivers.length || !Array.isArray(staff) || staff.length !== 2 ||
      !staff.some(s => s.role === 'AO') || !staff.some(s => s.role === 'ADMIN') ||
      [...students, ...drivers, ...staff].some(row => !/^\$2[ab]\$(10|12)\$[./A-Za-z0-9]{53}$/.test(row.hash))) {
    throw Error('Invalid Render account file. Regenerate the file with npm run prepare-render.');
  }
  await db.query('BEGIN');
  try {
    await db.query(`CREATE TABLE IF NOT EXISTS render_account_import (
      id smallint PRIMARY KEY CHECK (id = 1), digest text NOT NULL)`);
    const result = await db.query(`INSERT INTO render_account_import VALUES (1, $1)
      ON CONFLICT (id) DO UPDATE SET digest = EXCLUDED.digest
      WHERE render_account_import.digest <> EXCLUDED.digest RETURNING id`, [digest]);
    if (result.rows.length) {
      for (const { role, email, hash } of staff) {
        const updated = await db.query(`UPDATE users SET password_hash = $1, updated_at = NOW()
          WHERE role = $2 AND email = $3 AND is_active RETURNING id`, [hash, role, email]);
        if (updated.rows.length !== 1) throw Error(`Missing active ${role} account`);
      }
      await db.query(`UPDATE users SET is_active = false, updated_at = NOW()
        WHERE role = 'ADMIN' AND id IN ('00000000-0000-0000-0000-000000000003',
          '00000000-0000-0000-0000-000000000004') AND email <> $1`,
        [staff.find(s => s.role === 'ADMIN').email]);
      await saveDrivers(db, drivers, false, true);
      await saveStudents(db, students, false, true);
    }
    await db.query('COMMIT');
    console.log(`Render accounts ready: ${staff.length} staff, ${drivers.length} drivers, ${students.length} students.`);
  } catch (err) {
    await db.query('ROLLBACK');
    throw err;
  }
}

module.exports = { applyRenderAccounts };
