-- Idempotently expands the demo fleet from 5 to 30 buses.
-- The added route minutes are sample estimates and must be verified before real use.

UPDATE routes SET route_name = 'Coimbatore - Gandhipuram', description = 'Gandhipuram to KPRIET via Peelamedu, Coimbatore'
WHERE id = '10000000-0000-0000-0000-000000000001';
UPDATE routes SET route_name = 'Coimbatore - Ukkadam', description = 'Ukkadam to KPRIET via Saibaba Colony, Coimbatore'
WHERE id = '10000000-0000-0000-0000-000000000002';
UPDATE routes SET route_name = 'Coimbatore - Singanallur', description = 'Singanallur to KPRIET, Coimbatore'
WHERE id = '10000000-0000-0000-0000-000000000003';
UPDATE routes SET route_name = 'Coimbatore - Podanur', description = 'Podanur to KPRIET via Ganapathy, Coimbatore'
WHERE id = '10000000-0000-0000-0000-000000000004';
UPDATE routes SET route_name = 'Coimbatore - Mettupalayam Road', description = 'Mettupalayam Road to KPRIET, Coimbatore'
WHERE id = '10000000-0000-0000-0000-000000000005';

INSERT INTO routes (id, route_name, description, stops) VALUES
  ('10000000-0000-0000-0000-000000000006', 'Route 6 - Tiruppur', 'Tiruppur to KPRIET via Avinashi',
   '[{"order":1,"name":"Tiruppur Old Bus Stand","estimated_minutes":0},{"order":2,"name":"Avinashi","estimated_minutes":20},{"order":3,"name":"Karumathampatti","estimated_minutes":45},{"order":4,"name":"Neelambur","estimated_minutes":65},{"order":5,"name":"KPRIET College","estimated_minutes":90}]'),
  ('10000000-0000-0000-0000-000000000007', 'Route 7 - Erode / Perundurai', 'Perundurai to KPRIET via Avinashi',
   '[{"order":1,"name":"Perundurai","estimated_minutes":0},{"order":2,"name":"Avinashi","estimated_minutes":35},{"order":3,"name":"Karumathampatti","estimated_minutes":60},{"order":4,"name":"Neelambur","estimated_minutes":80},{"order":5,"name":"KPRIET College","estimated_minutes":105}]'),
  ('10000000-0000-0000-0000-000000000008', 'Route 8 - Mettupalayam', 'Mettupalayam to KPRIET via Karamadai and Thudiyalur',
   '[{"order":1,"name":"Mettupalayam Bus Stand","estimated_minutes":0},{"order":2,"name":"Karamadai","estimated_minutes":20},{"order":3,"name":"Thudiyalur","estimated_minutes":50},{"order":4,"name":"Saravanampatti","estimated_minutes":70},{"order":5,"name":"KPRIET College","estimated_minutes":85}]')
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, email, password_hash, role, name)
SELECT
  ('00000000-0000-0000-0001-' || lpad(n::text, 12, '0'))::uuid,
  'driver' || lpad(n::text, 2, '0') || '@example.test',
  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
  'DRIVER',
  'Demo Driver ' || lpad(n::text, 2, '0')
FROM generate_series(6, 30) AS n
ON CONFLICT (email) DO NOTHING;

INSERT INTO drivers (id, user_id, name, license_number, is_present)
SELECT
  ('20000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid,
  u.id,
  u.name,
  'DEMO-LIC-' || lpad(n::text, 3, '0'),
  n % 6 <> 0
FROM generate_series(6, 30) AS n
JOIN users u ON u.email = 'driver' || lpad(n::text, 2, '0') || '@example.test'
ON CONFLICT (id) DO NOTHING;

INSERT INTO buses (id, bus_number, vehicle_number, route_id, capacity, current_driver_id, status)
SELECT
  ('30000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid,
  'Bus ' || lpad(n::text, 2, '0'),
  CASE
    WHEN n <= 12 THEN 'TN 38 CB ' || lpad((1000 + n)::text, 4, '0')
    WHEN n <= 18 THEN 'TN 39 TT ' || lpad((1000 + n)::text, 4, '0')
    WHEN n <= 24 THEN 'TN 33 ER ' || lpad((1000 + n)::text, 4, '0')
    ELSE 'TN 40 MT ' || lpad((1000 + n)::text, 4, '0')
  END,
  CASE
    WHEN n <= 12 THEN ('10000000-0000-0000-0000-' || lpad((((n - 6) % 5) + 1)::text, 12, '0'))::uuid
    WHEN n <= 18 THEN '10000000-0000-0000-0000-000000000006'::uuid
    WHEN n <= 24 THEN '10000000-0000-0000-0000-000000000007'::uuid
    ELSE '10000000-0000-0000-0000-000000000008'::uuid
  END,
  48 + (n % 8),
  d.id,
  CASE WHEN n % 4 = 0 THEN 'OUTSIDE'::bus_status ELSE 'INSIDE'::bus_status END
FROM generate_series(6, 30) AS n
JOIN users u ON u.email = 'driver' || lpad(n::text, 2, '0') || '@example.test'
JOIN drivers d ON d.user_id = u.id
ON CONFLICT (id) DO NOTHING;

UPDATE drivers d
SET assigned_bus_id = b.id
FROM buses b
WHERE b.current_driver_id = d.id
  AND d.license_number LIKE 'DEMO-LIC-%';
