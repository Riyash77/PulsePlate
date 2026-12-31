const { test, before, after, mock } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const path = require('node:path');
const { PGlite } = require('@electric-sql/pglite');
const jwt = require('jsonwebtoken');
const pool = require('../src/db/pool');
const { minutesOfDay, formatTime } = require('../src/lib/campusTime');

const BUS_1 = '30000000-0000-0000-0000-000000000001';
const BUS_2 = '30000000-0000-0000-0000-000000000002';
const ids = {
  AO: '00000000-0000-0000-0000-000000000001',
  ADMIN: '00000000-0000-0000-0000-000000000002',
  DRIVER: '00000000-0000-0000-0001-000000000001',
  STUDENT: '00000000-0000-0000-0002-000000000001',
};
let db, server, base;

const tokenFor = (role) => jwt.sign({ id: ids[role], role }, process.env.JWT_SECRET);
const call = async (role, method, url, body) => {
  const res = await fetch(`${base}/api${url}`, {
    method,
    headers: { Authorization: `Bearer ${tokenFor(role)}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

before(async () => {
  db = new PGlite();
  for (const file of ['schema.sql', 'seed.sql', 'fleet_expansion.sql']) {
    await db.exec(readFileSync(path.resolve(__dirname, '../../database', file), 'utf8'));
  }
  mock.method(pool, 'query', db.query.bind(db));
  process.env.JWT_SECRET = randomUUID();
  process.env.PORT = '0';
  process.env.BIND_HOST = '127.0.0.1';
  ({ server } = require('../src/index'));
  if (!server.listening) await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  server.close();
  await db.close();
});

test('students and drivers cannot write camera events or read staff records', async () => {
  for (const role of ['STUDENT', 'DRIVER']) {
    assert.equal((await call(role, 'POST', '/attendance', { bus_id: BUS_1, event_type: 'EXIT' })).status, 403);
    assert.equal((await call(role, 'POST', '/drivers/verify', { bus_id: BUS_1 })).status, 403);
    assert.equal((await call(role, 'GET', '/drivers/verification-logs')).status, 403);
  }
  assert.equal((await call('STUDENT', 'GET', '/drivers')).status, 403);
  assert.equal((await call('STUDENT', 'GET', '/gate-passes')).status, 403);
  assert.equal((await call('STUDENT', 'GET', '/route-changes')).status, 403);
});

test('drivers see only their own record and licences are hidden from students', async () => {
  const mine = await call('DRIVER', 'GET', '/drivers');
  assert.deepEqual(mine.body.map((d) => d.user_id), [ids.DRIVER]);
  assert.ok((await call('ADMIN', 'GET', '/drivers')).body.length > 1);
  assert.ok((await call('STUDENT', 'GET', '/buses')).body.every((b) => !('license_number' in b)));
  assert.ok((await call('ADMIN', 'GET', `/buses/${BUS_1}`)).body.license_number);
});

test('drivers can only submit requests for their assigned bus', async () => {
  const request = { reason: 'Fuel', request_type: 'FUEL' };
  assert.equal((await call('DRIVER', 'POST', '/gate-passes', { ...request, bus_id: BUS_2 })).status, 403);
  assert.equal((await call('DRIVER', 'POST', '/gate-passes', { ...request, bus_id: BUS_1, reason: ' ' })).status, 400);
  assert.equal((await call('DRIVER', 'POST', '/gate-passes', { ...request, bus_id: BUS_1 })).status, 201);
});

test('campus exits and approved route changes reach students on that bus', async () => {
  const exit = await call('ADMIN', 'POST', '/attendance', { bus_id: BUS_1, event_type: 'EXIT' });
  assert.equal(exit.status, 201);
  const change = await call('DRIVER', 'POST', '/route-changes', {
    bus_id: BUS_1, reason: 'Diversion', requested_route_id: '10000000-0000-0000-0000-000000000003',
  });
  assert.equal(change.status, 201);
  assert.equal((await call('AO', 'PATCH', `/route-changes/${change.body.id}/review`, { status: 'APPROVED' })).status, 200);
  const { body } = await call('STUDENT', 'GET', '/students/notifications');
  assert.deepEqual(body.map((n) => n.type).sort(), ['BUS_EXIT', 'ROUTE_CHANGE']);
});

test('live updates require a valid account and drivers receive only their own reviews', async (t) => {
  const { io } = require('socket.io-client');
  const connect = (token) => {
    const socket = io(base, { auth: { token }, reconnection: false, transports: ['websocket'] });
    t.after(() => socket.disconnect());
    return socket;
  };
  const [refused] = await once(connect(undefined), 'connect_error');
  assert.equal(refused.message, 'Unauthorized');

  const driver = connect(tokenFor('DRIVER'));
  const student = connect(tokenFor('STUDENT'));
  await Promise.all([once(driver, 'connect'), once(student, 'connect')]);
  const seen = [];
  student.onAny((event) => seen.push(event));
  const reviewed = once(driver, 'gate_pass_reviewed');
  const pass = await call('DRIVER', 'POST', '/gate-passes', { bus_id: BUS_1, reason: 'Service' });
  await call('AO', 'PATCH', `/gate-passes/${pass.body.id}/review`, { status: 'APPROVED' });
  assert.deepEqual((await reviewed)[0], { id: pass.body.id, status: 'APPROVED' });

  const update = once(student, 'attendance_update');
  await call('ADMIN', 'POST', '/attendance', { bus_id: BUS_1, event_type: 'ENTRY' });
  await update;
  assert.deepEqual(seen, ['attendance_update']);
});

test('disabled accounts lose access immediately', async () => {
  await db.query('UPDATE users SET is_active = false WHERE id = $1', [ids.STUDENT]);
  assert.equal((await call('STUDENT', 'GET', '/buses')).status, 401);
});

test('campus times are in IST whatever the server timezone', () => {
  const date = new Date('2026-01-05T03:20:00Z');
  assert.equal(minutesOfDay(date), 8 * 60 + 50);
  assert.match(formatTime(date), /^08:50/);
});
