const { randomBytes } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const { readRoster } = require('./importStudents');
const { readDrivers, prepareDrivers } = require('./importDrivers');

async function prepare() {
  const root = path.resolve(__dirname, '../../..');
  const output = path.join(process.env.LOCALAPPDATA, 'PulsePlate', 'Render');
  fs.mkdirSync(output, { recursive: true });
  const workbook = path.join(output, 'Render Logins.xlsx');
  const setup = path.join(output, 'render-accounts.json');
  if (fs.existsSync(workbook) || fs.existsSync(setup)) {
    throw Error('Move the existing Render login files to a secure location before rotating passwords.');
  }

  const logins = { Staff: [], Drivers: [], Students: [] };
  const issue = sheet => (email, id) => {
    const password = randomBytes(18).toString('base64url');
    logins[sheet].push([id, email, password]);
    return password;
  };
  const staff = [];
  for (const [role, email] of [['AO', 'riyashmoorthy@gmail.com'], ['ADMIN', '23ec094@kpriet.ac.in']]) {
    staff.push({ role, email, hash: await bcrypt.hash(issue('Staff')(email, role), 12) });
  }
  const drivers = await prepareDrivers(readDrivers(path.join(root, "Driver's database.xlsx")), issue('Drivers'));
  const students = readRoster(path.join(root, 'Students database.xlsx'), false, issue('Students'));
  console.log(`Preparing ${students.length} students and ${drivers.length} drivers. This takes several minutes.`);
  for (const student of students) {
    student.hash = await bcrypt.hash(student.password, 10);
    delete student.password;
  }
  const data = JSON.stringify({ version: 1, staff, drivers, students });
  if (Buffer.byteLength(data) >= 1000000) throw Error('Roster exceeds the Render secret file size limit.');
  execFileSync('python', [path.join(__dirname, 'writeLogins.py'), workbook], { input: JSON.stringify(logins) });
  fs.writeFileSync(setup, data, { flag: 'wx', mode: 0o600 });
  console.log(`Keep ${workbook} private. Only use ${setup} as a backend secret file.`);
}

prepare().catch(err => {
  console.error('Render preparation failed:', err.code || err.message);
  process.exitCode = 1;
});
