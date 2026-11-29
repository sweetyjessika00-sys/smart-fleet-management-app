/**
 * Canonical event schema for the Smart Fleet Management System.
 *
 * Every processed vehicle event that flows through the Condense streaming
 * pipeline - or through the built-in demonstration simulator - is
 * normalised into this shape before it reaches the UI.
 */

export type VehicleStatus = 'active' | 'idle' | 'delayed' | 'offline';
export type AlertSeverity = 'critical' | 'warning' | 'info';
export type AlertType =
  | 'delay'
  | 'route_deviation'
  | 'maintenance'
  | 'health'
  | 'fuel';
export type RouteStatus = 'on_route' | 'deviated' | 'delayed' | 'completed';
export type MaintenanceStatus = 'completed' | 'scheduled' | 'overdue';
export type EventSource = 'condense' | 'simulated';
export type ConnectionMode = 'simulated' | 'condense' | 'connecting' | 'error';

/** A single processed telemetry event. See docs/EVENT_SCHEMA.md. */
export interface VehicleTelemetryEvent {
  /** Unique event id assigned by the pipeline. */
  eventId: string;
  /** Fleet vehicle code, e.g. "KA-01-F-1204". */
  vehicleCode: string;
  /** ISO-8601 timestamp of when the reading was captured. */
  recordedAt: string;
  latitude: number;
  longitude: number;
  speedKph: number;
  fuelLevelPct: number;
  engineTempC: number;
  odometerKm: number;
  /** Where the event came from - real pipeline or demo simulator. */
  source: EventSource;
}

export interface Vehicle {
  id: string;
  code: string;
  label: string;
  driverName: string;
  driverPhone: string | null;
  status: VehicleStatus;
  latitude: number | null;
  longitude: number | null;
  speedKph: number;
  fuelLevelPct: number;
  engineTempC: number;
  odometerKm: number;
  healthScore: number;
  updatedAt: string;
}

export interface TelemetryEventRow {
  id: string;
  vehicle_id: string;
  recorded_at: string;
  latitude: number;
  longitude: number;
  speed_kph: number;
  fuel_level_pct: number;
  engine_temp_c: number;
  source: EventSource;
}

export interface RoutePathPoint {
  lat: number;
  lng: number;
}

export interface Route {
  id: string;
  vehicleId: string;
  name: string;
  origin: string;
  destination: string;
  plannedPath: RoutePathPoint[];
  actualPath: RoutePathPoint[];
  distanceKm: number;
  plannedArrival: string;
  estimatedArrival: string;
  deviationKm: number;
  status: RouteStatus;
}

export interface Alert {
  id: string;
  vehicleId: string | null;
  type: AlertType;
  severity: AlertSeverity;
  title: string;
  message: string;
  acknowledged: boolean;
  createdAt: string;
}

export interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  serviceType: string;
  description: string | null;
  odometerKm: number | null;
  servicedAt: string | null;
  scheduledFor: string | null;
  status: MaintenanceStatus;
  createdAt: string;
}

export interface FuelAnalytics {
  vehicleCode: string;
  vehicleLabel: string;
  fuelLevelPct: number;
  avgEfficiencyKmPerL: number;
  consumptionTrend: number[];
  distanceLast100Km: number;
  status: 'healthy' | 'watch' | 'critical';
}

export interface HealthSummary {
  healthy: number;
  watch: number;
  critical: number;
  averageScore: number;
}
