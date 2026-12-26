// ── PULSE PLATE Student Portal Mock API ────────────────────────────────────
import MockAdapter from 'axios-mock-adapter';

const today = new Date();
const fmt = (h, m, offset = 0) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offset);
  d.setHours(h, m, 0, 0);
  return d.toISOString();
};

const STUDENTS = {
  'student1@kpriet.ac.in': {
    user: { id: 1, name: 'Priya S', email: 'student1@kpriet.ac.in', role: 'STUDENT', token: 'mock_token_s1' },
    profile: {
      id: 1, name: 'Priya S', email: 'student1@kpriet.ac.in', role: 'STUDENT',
      roll_number: '23EC001', selected_bus_id: 1, bus_number: 'Bus 1', vehicle_number: 'TN 38 AB 1001',
      bus_status: 'INSIDE', route_id: 1, route_name: 'Coimbatore – Gandhipuram',
      boarding_stop: 'Peelamedu', boarding_stop_order: 3,
      driver_name: 'Murugan K', driver_present: true, last_entry_time: fmt(8, 22), last_exit_time: null,
      route_stops: [
        { name: 'KPRIET Campus', estimated_minutes: 0 },
        { name: 'Saravanampatti', estimated_minutes: 10 },
        { name: 'Singanallur', estimated_minutes: 22 },
        { name: 'Gandhipuram', estimated_minutes: 35 },
        { name: 'Town Hall', estimated_minutes: 45 },
      ],
    },
  },
  'student2@kpriet.ac.in': {
    user: { id: 2, name: 'Arun M', email: 'student2@kpriet.ac.in', role: 'STUDENT', token: 'mock_token_s2' },
    profile: {
      id: 2, name: 'Arun M', email: 'student2@kpriet.ac.in', role: 'STUDENT',
      roll_number: '23EC002', selected_bus_id: 2, bus_number: 'Bus 2', vehicle_number: 'TN 38 AB 1002',
      bus_status: 'INSIDE', route_id: 2, route_name: 'Coimbatore – Ukkadam',
      boarding_stop: 'Saibaba Colony', boarding_stop_order: 2,
      driver_name: 'Selvam R', driver_present: true, last_entry_time: fmt(8, 35), last_exit_time: null,
      route_stops: [
        { name: 'KPRIET Campus', estimated_minutes: 0 },
        { name: 'Peelamedu', estimated_minutes: 12 },
        { name: 'Ramanathapuram', estimated_minutes: 25 },
        { name: 'RS Puram', estimated_minutes: 38 },
        { name: 'Railway Station', estimated_minutes: 50 },
      ],
    },
  },
  'student3@kpriet.ac.in': {
    user: { id: 3, name: 'Deepa K', email: 'student3@kpriet.ac.in', role: 'STUDENT', token: 'mock_token_s3' },
    profile: {
      id: 3, name: 'Deepa K', email: 'student3@kpriet.ac.in', role: 'STUDENT',
      roll_number: '23EC003', selected_bus_id: 3, bus_number: 'Bus 3', vehicle_number: 'TN 38 AB 1003',
      bus_status: 'INSIDE', route_id: 3, route_name: 'Coimbatore – Singanallur',
      boarding_stop: 'Singanallur', boarding_stop_order: 1,
      driver_name: 'Rajan P', driver_present: true, last_entry_time: fmt(8, 50), last_exit_time: null,
      route_stops: [
        { name: 'KPRIET Campus', estimated_minutes: 0 },
        { name: 'Kovaipudur', estimated_minutes: 15 },
        { name: 'Ganapathy', estimated_minutes: 26 },
        { name: 'Ukkadam', estimated_minutes: 38 },
      ],
    },
  },
  'student4@kpriet.ac.in': {
    user: { id: 4, name: 'Vijay R', email: 'student4@kpriet.ac.in', role: 'STUDENT', token: 'mock_token_s4' },
    profile: {
      id: 4, name: 'Vijay R', email: 'student4@kpriet.ac.in', role: 'STUDENT',
      roll_number: '23EC004', selected_bus_id: 1, bus_number: 'Bus 1', vehicle_number: 'TN 38 AB 1001',
      bus_status: 'INSIDE', route_id: 1, route_name: 'Coimbatore – Gandhipuram',
      boarding_stop: 'Gandhipuram', boarding_stop_order: 1,
      driver_name: 'Murugan K', driver_present: true, last_entry_time: fmt(8, 22), last_exit_time: null,
      route_stops: [
        { name: 'KPRIET Campus', estimated_minutes: 0 },
        { name: 'Saravanampatti', estimated_minutes: 10 },
        { name: 'Singanallur', estimated_minutes: 22 },
        { name: 'Gandhipuram', estimated_minutes: 35 },
      ],
    },
  },
  'student5@kpriet.ac.in': {
    user: { id: 5, name: 'Kavitha T', email: 'student5@kpriet.ac.in', role: 'STUDENT', token: 'mock_token_s5' },
    profile: {
      id: 5, name: 'Kavitha T', email: 'student5@kpriet.ac.in', role: 'STUDENT',
      roll_number: '23EC005', selected_bus_id: 2, bus_number: 'Bus 2', vehicle_number: 'TN 38 AB 1002',
      bus_status: 'INSIDE', route_id: 2, route_name: 'Coimbatore – Ukkadam',
      boarding_stop: 'Ukkadam', boarding_stop_order: 1,
      driver_name: 'Selvam R', driver_present: true, last_entry_time: fmt(8, 35), last_exit_time: null,
      route_stops: [
        { name: 'KPRIET Campus', estimated_minutes: 0 },
        { name: 'Peelamedu', estimated_minutes: 12 },
        { name: 'RS Puram', estimated_minutes: 38 },
      ],
    },
  },
};

let currentLoggedInEmail = 'student2@kpriet.ac.in';

const ROUTE_NAMES = {
  1: 'Coimbatore – Gandhipuram',
  2: 'Coimbatore – Ukkadam',
  3: 'Coimbatore – Singanallur',
  4: 'Coimbatore – Podanur',
  5: 'Coimbatore – Mettupalayam Road',
  6: 'Tiruppur – Avinashi',
  7: 'Erode – Perundurai',
  8: 'Mettupalayam',
};

const ROUTE_STOPS = {
  1: [
    { name: 'Gandhipuram', estimated_minutes: 0 },
    { name: 'RS Puram', estimated_minutes: 5 },
    { name: 'Peelamedu', estimated_minutes: 15 },
    { name: 'Avinashi Road', estimated_minutes: 22 },
    { name: 'KPRIET College', estimated_minutes: 35 },
  ],
  2: [
    { name: 'Ukkadam', estimated_minutes: 0 },
    { name: 'Saibaba Colony', estimated_minutes: 8 },
    { name: 'Race Course', estimated_minutes: 15 },
    { name: 'Peelamedu', estimated_minutes: 22 },
    { name: 'KPRIET College', estimated_minutes: 35 },
  ],
  3: [
    { name: 'Singanallur', estimated_minutes: 0 },
    { name: 'Puliakulam', estimated_minutes: 7 },
    { name: 'Hopes College', estimated_minutes: 12 },
    { name: 'Peelamedu', estimated_minutes: 18 },
    { name: 'KPRIET College', estimated_minutes: 28 },
  ],
  4: [
    { name: 'Podanur', estimated_minutes: 0 },
    { name: 'Ganapathy', estimated_minutes: 10 },
    { name: 'Vadavalli', estimated_minutes: 18 },
    { name: 'Kovaipudur', estimated_minutes: 25 },
    { name: 'KPRIET College', estimated_minutes: 38 },
  ],
  5: [
    { name: 'Mettupalayam Road', estimated_minutes: 0 },
    { name: 'Kalapatti', estimated_minutes: 10 },
    { name: 'Vilankurichi', estimated_minutes: 18 },
    { name: 'Neelambur', estimated_minutes: 25 },
    { name: 'KPRIET College', estimated_minutes: 35 },
  ],
  6: [
    { name: 'Tiruppur Old Bus Stand', estimated_minutes: 0 },
    { name: 'Avinashi', estimated_minutes: 20 },
    { name: 'Karumathampatti', estimated_minutes: 45 },
    { name: 'Neelambur', estimated_minutes: 65 },
    { name: 'KPRIET College', estimated_minutes: 90 },
  ],
  7: [
    { name: 'Perundurai', estimated_minutes: 0 },
    { name: 'Avinashi', estimated_minutes: 35 },
    { name: 'Karumathampatti', estimated_minutes: 60 },
    { name: 'Neelambur', estimated_minutes: 80 },
    { name: 'KPRIET College', estimated_minutes: 105 },
  ],
  8: [
    { name: 'Mettupalayam Bus Stand', estimated_minutes: 0 },
    { name: 'Karamadai', estimated_minutes: 20 },
    { name: 'Thudiyalur', estimated_minutes: 50 },
    { name: 'Saravanampatti', estimated_minutes: 70 },
    { name: 'KPRIET College', estimated_minutes: 85 },
  ],
};

const routeIdForBus = (id) => {
  if (id <= 12) return ((id - 1) % 5) + 1;
  if (id <= 18) return 6;
  if (id <= 24) return 7;
  return 8;
};

const routeStopsFor = (routeId) => ROUTE_STOPS[routeId] || ROUTE_STOPS[1];

// All buses for browsing
const ALL_BUSES = [
  { id: 1, bus_number: 'Bus 1', vehicle_number: 'TN 38 AB 1001', status: 'INSIDE', route_id: 1, route_name: ROUTE_NAMES[1], driver_name: 'Murugan K', capacity: 52, last_entry_time: fmt(8, 22) },
  { id: 2, bus_number: 'Bus 2', vehicle_number: 'TN 38 AB 1002', status: 'INSIDE', route_id: 2, route_name: ROUTE_NAMES[2], driver_name: 'Selvam R', capacity: 48, last_entry_time: fmt(8, 35) },
  { id: 3, bus_number: 'Bus 3', vehicle_number: 'TN 38 AB 1003', status: 'INSIDE', route_id: 3, route_name: ROUTE_NAMES[3], driver_name: 'Rajan P', capacity: 52, last_entry_time: fmt(8, 50) },
  { id: 4, bus_number: 'Bus 4', vehicle_number: 'TN 38 AB 1004', status: 'INSIDE', route_id: 4, route_name: ROUTE_NAMES[4], driver_name: 'Arumugam S', capacity: 56, last_entry_time: fmt(8, 15) },
  { id: 5, bus_number: 'Bus 5', vehicle_number: 'TN 38 AB 1005', status: 'INSIDE', route_id: 5, route_name: ROUTE_NAMES[5], driver_name: 'Karthik V', capacity: 48, last_entry_time: fmt(8, 40) },
  ...Array.from({ length: 25 }, (_, index) => {
    const id = index + 6;
    const routeId = routeIdForBus(id);
    const platePrefix = routeId <= 5 ? 'TN 38 CB' : routeId === 6 ? 'TN 39 TT' : routeId === 7 ? 'TN 33 ER' : 'TN 40 MT';
    return {
      id, bus_number: `Bus ${id}`,
      vehicle_number: `${platePrefix} ${1000 + id}`,
      status: id % 4 === 0 ? 'OUTSIDE' : 'INSIDE',
      route_id: routeId, route_name: ROUTE_NAMES[routeId],
      driver_name: `Demo Driver ${String(id).padStart(2, '0')}`,
      capacity: 48 + (id % 8),
      last_entry_time: fmt(8, 20 + (id % 35)),
    };
  }),
];

const NOTIFICATIONS = [
  { id: 1, type: 'BUS_ENTRY', title: 'Bus 2 Arrived', message: 'Your bus (Bus 2) has arrived at KPRIET campus at 8:35 AM', sent_at: fmt(8, 35) },
  { id: 2, type: 'ALERT', title: 'Route Advisory', message: 'Avinashi Road traffic cleared. Route running on regular schedule.', sent_at: fmt(8, 15) },
  { id: 3, type: 'BUS_EXIT', title: 'Evening Departure', message: 'Bus 2 is ready for evening departure at 4:45 PM.', sent_at: fmt(16, 40) },
];

export function setupMock(axiosInstance) {
  const mock = new MockAdapter(axiosInstance, { delayResponse: 300 });

  // ── AUTH ────────────────────────────────────────────────────────────────────
  mock.onPost('/auth/student-login').reply((config) => {
    const { email, password } = JSON.parse(config.data);
    const normalized = email?.toLowerCase().trim();
    if (STUDENTS[normalized] && password === 'Student1') {
      currentLoggedInEmail = normalized;
      return [200, { token: STUDENTS[normalized].user.token, user: STUDENTS[normalized].user }];
    }
    return [401, { error: 'Invalid email or password' }];
  });

  mock.onGet('/auth/me').reply(() => {
    const s = STUDENTS[currentLoggedInEmail] || STUDENTS['student2@kpriet.ac.in'];
    return [200, s.user];
  });

  // ── STUDENT PROFILE ─────────────────────────────────────────────────────────
  mock.onGet('/students/profile').reply(() => {
    const s = STUDENTS[currentLoggedInEmail] || STUDENTS['student2@kpriet.ac.in'];
    return [200, s.profile];
  });

  mock.onPatch('/students/profile').reply((config) => {
    const data = JSON.parse(config.data);
    const s = STUDENTS[currentLoggedInEmail] || STUDENTS['student2@kpriet.ac.in'];
    Object.assign(s.profile, data);
    return [200, s.profile];
  });

  mock.onPatch('/students/select-bus').reply((config) => {
    const data = JSON.parse(config.data);
    const s = STUDENTS[currentLoggedInEmail] || STUDENTS['student2@kpriet.ac.in'];
    const chosenBus = ALL_BUSES.find(b => String(b.id) === String(data.selected_bus_id));
    if (chosenBus) {
      s.profile.selected_bus_id = chosenBus.id;
      s.profile.bus_number = chosenBus.bus_number;
      s.profile.vehicle_number = chosenBus.vehicle_number;
      s.profile.route_name = chosenBus.route_name;
      s.profile.route_id = chosenBus.route_id;
      s.profile.route_stops = routeStopsFor(chosenBus.route_id);
    }
    if (data.boarding_stop) {
      s.profile.boarding_stop = data.boarding_stop;
    }
    return [200, s.profile];
  });

  mock.onGet('/students/notifications').reply(200, NOTIFICATIONS);
  mock.onGet('/students/my-notifications').reply(200, NOTIFICATIONS);
  mock.onPatch('/students/notifications/read').reply(200, { ok: true });

  // ── BUSES ───────────────────────────────────────────────────────────────────
  mock.onGet('/buses').reply(200, ALL_BUSES);

  mock.onGet(/\/buses\/(\d+)$/).reply((config) => {
    const id = parseInt(config.url.split('/').pop());
    const bus = ALL_BUSES.find(b => b.id === id);
    if (!bus) return [404, { error: 'Bus not found' }];
    return [200, {
      ...bus,
      route_stops: routeStopsFor(bus.route_id),
      driver_present: true,
      driver_phone: '9876543210',
    }];
  });

  // ── ROUTES ──────────────────────────────────────────────────────────────────
  mock.onGet(/\/routes\/\d+\/eta/).reply((config) => {
    const now = new Date();
    const exitTime = new Date(fmt(17, 0));
    const routeIdMatch = config.url.match(/\/routes\/(\d+)\/eta/);
    const routeId = routeIdMatch ? Number(routeIdMatch[1]) : 1;
    const routeStops = routeStopsFor(routeId);
    const routeDuration = routeStops[routeStops.length - 1].estimated_minutes;
    return [200, {
      stops: [...routeStops].reverse().map((stop) => {
        const minutesFromCampus = Math.max(0, routeDuration - stop.estimated_minutes);
        const eta = new Date(exitTime.getTime() + minutesFromCampus * 60000);
        return {
          ...stop,
          eta_formatted: formatTime(eta),
          minutes_from_now: Math.round((eta.getTime() - now.getTime()) / 60000),
        };
      }),
    }];
  });

  console.log('🎭 PULSE PLATE Student Portal Mock API active');
  return mock;
}

function formatTime(date) {
  const h = date.getHours();
  const m = date.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  const hh = String(h % 12 || 12).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return `${hh}:${mm} ${ampm}`;
}
