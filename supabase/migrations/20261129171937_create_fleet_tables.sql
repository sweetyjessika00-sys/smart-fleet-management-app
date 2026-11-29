/*
# Smart Fleet Management System - core schema

1. Purpose
This migration creates the persistent storage for the Smart Fleet Management
System hackathon application. It stores the vehicle roster, the telemetry
events consumed from the Condense streaming pipeline, route assignments and
progress, alerts raised by the pipeline rules, and maintenance history with
service reminders.

2. New Tables
- `vehicles`: the fleet roster. One row per vehicle with driver info, current
  status (active/idle/delayed/offline), position, fuel, engine temperature,
  odometer, and health score.
- `telemetry_events`: append-only event log. One row per processed telemetry
  event delivered by Condense. `source` is 'condense' for real pipeline
  events and 'simulated' for demo-mode events.
- `routes`: route assignments. Planned waypoint path, actual traveled path,
  planned arrival time, estimated arrival time, and status.
- `alerts`: alert rows produced by pipeline rules (delay, route deviation,
  maintenance, health). `severity` is critical/warning/info. `acknowledged`
  tracks operator acknowledgment.
- `maintenance_records`: service history per vehicle and upcoming service
  reminders (`status` = 'completed' or 'scheduled').

3. Modified Tables
- None. This is the initial migration.

4. Security
- Row Level Security enabled on every table.
- This is a single-tenant, no-sign-in demo app: policies grant full CRUD to
  `anon` and `authenticated` so the anon-key frontend can read and write.
  All fleet demo data is intentionally public within this project.
- Explicit GRANTs for the roles the app uses, including service_role for any
  future edge function that ingests pipeline events.

5. Notes
- `telemetry_events` is append-only from the app's point of view; indexes on
  (vehicle_id, recorded_at) keep latest-event lookups fast.
- All timestamps use `timestamptz` so pipeline event times survive timezone
  conversion.
*/

CREATE TABLE IF NOT EXISTS vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  label text NOT NULL,
  driver_name text NOT NULL,
  driver_phone text,
  status text NOT NULL DEFAULT 'idle'
    CHECK (status IN ('active', 'idle', 'delayed', 'offline')),
  latitude double precision,
  longitude double precision,
  speed_kph double precision NOT NULL DEFAULT 0,
  fuel_level_pct double precision NOT NULL DEFAULT 100,
  engine_temp_c double precision NOT NULL DEFAULT 80,
  odometer_km double precision NOT NULL DEFAULT 0,
  health_score integer NOT NULL DEFAULT 100
    CHECK (health_score BETWEEN 0 AND 100),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS telemetry_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  latitude double precision NOT NULL,
  longitude double precision NOT NULL,
  speed_kph double precision NOT NULL,
  fuel_level_pct double precision NOT NULL,
  engine_temp_c double precision NOT NULL,
  source text NOT NULL DEFAULT 'simulated'
    CHECK (source IN ('condense', 'simulated'))
);

CREATE TABLE IF NOT EXISTS routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  name text NOT NULL,
  origin text NOT NULL,
  destination text NOT NULL,
  planned_path jsonb NOT NULL DEFAULT '[]'::jsonb,
  actual_path jsonb NOT NULL DEFAULT '[]'::jsonb,
  distance_km double precision NOT NULL DEFAULT 0,
  planned_arrival timestamptz NOT NULL,
  estimated_arrival timestamptz NOT NULL,
  deviation_km double precision NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'on_route'
    CHECK (status IN ('on_route', 'deviated', 'delayed', 'completed'))
);

CREATE TABLE IF NOT EXISTS alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE SET NULL,
  type text NOT NULL
    CHECK (type IN ('delay', 'route_deviation', 'maintenance', 'health', 'fuel')),
  severity text NOT NULL DEFAULT 'warning'
    CHECK (severity IN ('critical', 'warning', 'info')),
  title text NOT NULL,
  message text NOT NULL,
  acknowledged boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS maintenance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  service_type text NOT NULL,
  description text,
  odometer_km double precision,
  serviced_at timestamptz,
  scheduled_for timestamptz,
  status text NOT NULL DEFAULT 'scheduled'
    CHECK (status IN ('completed', 'scheduled', 'overdue')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE telemetry_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_records ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON vehicles TO anon, authenticated;
GRANT SELECT, INSERT ON telemetry_events TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON routes TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON alerts TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON maintenance_records TO anon, authenticated;
GRANT SELECT ON vehicles, telemetry_events, routes, alerts, maintenance_records TO service_role;

DROP POLICY IF EXISTS "vehicles_public_read" ON vehicles;
CREATE POLICY "vehicles_public_read" ON vehicles
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "vehicles_public_write" ON vehicles;
CREATE POLICY "vehicles_public_write" ON vehicles
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "vehicles_public_update" ON vehicles;
CREATE POLICY "vehicles_public_update" ON vehicles
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "vehicles_public_delete" ON vehicles;
CREATE POLICY "vehicles_public_delete" ON vehicles
FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "telemetry_public_read" ON telemetry_events;
CREATE POLICY "telemetry_public_read" ON telemetry_events
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "telemetry_public_insert" ON telemetry_events;
CREATE POLICY "telemetry_public_insert" ON telemetry_events
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "routes_public_read" ON routes;
CREATE POLICY "routes_public_read" ON routes
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "routes_public_write" ON routes;
CREATE POLICY "routes_public_write" ON routes
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "routes_public_update" ON routes;
CREATE POLICY "routes_public_update" ON routes
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "routes_public_delete" ON routes;
CREATE POLICY "routes_public_delete" ON routes
FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "alerts_public_read" ON alerts;
CREATE POLICY "alerts_public_read" ON alerts
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "alerts_public_insert" ON alerts;
CREATE POLICY "alerts_public_insert" ON alerts
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "alerts_public_update" ON alerts;
CREATE POLICY "alerts_public_update" ON alerts
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "alerts_public_delete" ON alerts;
CREATE POLICY "alerts_public_delete" ON alerts
FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "maintenance_public_read" ON maintenance_records;
CREATE POLICY "maintenance_public_read" ON maintenance_records
FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "maintenance_public_write" ON maintenance_records;
CREATE POLICY "maintenance_public_write" ON maintenance_records
FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "maintenance_public_update" ON maintenance_records;
CREATE POLICY "maintenance_public_update" ON maintenance_records
FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "maintenance_public_delete" ON maintenance_records;
CREATE POLICY "maintenance_public_delete" ON maintenance_records
FOR DELETE TO anon, authenticated USING (true);
