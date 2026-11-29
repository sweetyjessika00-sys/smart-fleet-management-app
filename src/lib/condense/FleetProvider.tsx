import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  Alert,
  ConnectionMode,
  TelemetryEventRow,
  Vehicle,
  VehicleTelemetryEvent,
} from '../types';
import type { CondenseAdapterOptions, TelemetrySource } from './source';
import { SimulatedTelemetrySource } from './simulatedSource';
import { CondenseWebSocketSource } from './condenseWebSocketSource';
import { supabase } from '../supabase';

export interface CondenseStatus {
  mode: ConnectionMode;
  sourceName: string;
  isLive: boolean;
  detail: string;
  eventsReceived: number;
  lastEventAt: string | null;
}

interface FleetState {
  vehicles: Vehicle[];
  alerts: Alert[];
  recentEvents: TelemetryEventRow[];
  status: CondenseStatus;
}

interface FleetContextValue extends FleetState {
  /** Fleet-wide derived counters for the dashboard. */
  counts: {
    total: number;
    active: number;
    idle: number;
    delayed: number;
    offline: number;
  };
  acknowledgeAlert: (id: string) => void;
  acknowledgeAll: () => void;
}

const FleetContext = createContext<FleetContextValue | null>(null);

const EVENT_HISTORY_LIMIT = 60;

export function FleetProvider({ children }: { children: ReactNode }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [recentEvents, setRecentEvents] = useState<TelemetryEventRow[]>([]);
  const [status, setStatus] = useState<CondenseStatus>({
    mode: 'connecting',
    sourceName: 'Starting...',
    isLive: false,
    detail: 'Loading fleet',
    eventsReceived: 0,
    lastEventAt: null,
  });
  const sourceRef = useRef<TelemetrySource | null>(null);

  // Initial load: roster + alert history from the database.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [{ data: vehicleRows, error: vErr }, { data: alertRows, error: aErr }] =
        await Promise.all([
          supabase.from('vehicles').select('*').order('code'),
          supabase
            .from('alerts')
            .select('*')
            .order('created_at', { ascending: false })
            .limit(50),
        ]);
      if (cancelled) return;
      if (vErr || !vehicleRows) {
        setStatus((s) => ({
          ...s,
          mode: 'error',
          sourceName: 'Database error',
          detail: vErr?.message ?? 'Fleet roster unavailable',
        }));
        return;
      }
      const loaded: Vehicle[] = vehicleRows.map((row) => ({
        id: row.id,
        code: row.code,
        label: row.label,
        driverName: row.driver_name,
        driverPhone: row.driver_phone,
        status: row.status,
        latitude: row.latitude,
        longitude: row.longitude,
        speedKph: row.speed_kph,
        fuelLevelPct: row.fuel_level_pct,
        engineTempC: row.engine_temp_c,
        odometerKm: row.odometer_km,
        healthScore: row.health_score,
        updatedAt: row.updated_at,
      }));
      setVehicles(loaded);
      if (!aErr && alertRows) setAlerts(alertRows as Alert[]);

      if (loaded.length === 0) {
        setStatus((s) => ({
          ...s,
          mode: 'error',
          sourceName: 'No vehicles',
          detail: 'Fleet roster is empty - seed data missing',
        }));
        return;
      }
      startSource(loaded);
    })();
    return () => {
      cancelled = true;
      sourceRef.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startSource(vehicles: Vehicle[]): void {
    const opts: CondenseAdapterOptions = {
      onEvent: (event) => handleEvent(event, vehicles),
      onStateChange: (connected, detail) =>
        setStatus((s) => ({
          ...s,
          mode: connected ? 'condense' : 'error',
          isLive: connected,
          detail,
        })),
      onError: (message) =>
        setStatus((s) => ({ ...s, mode: 'error', detail: message })),
    };

    const wsUrl = import.meta.env.VITE_CONDENSE_WS_URL as string | undefined;
    let source: TelemetrySource;
    if (wsUrl && wsUrl.startsWith('ws')) {
      source = new CondenseWebSocketSource(wsUrl, opts);
      setStatus((s) => ({
        ...s,
        sourceName: source.name,
        mode: 'connecting',
        detail: 'Connecting to Condense endpoint...',
      }));
    } else {
      source = new SimulatedTelemetrySource(vehicles, opts);
      setStatus((s) => ({
        ...s,
        mode: 'simulated',
        sourceName: source.name,
        detail:
          'Demonstration mode - synthetic telemetry. Configure VITE_CONDENSE_WS_URL to connect Condense.',
      }));
    }
    sourceRef.current = source;
    source.start();
  }

  function handleEvent(event: VehicleTelemetryEvent, roster: Vehicle[]): void {
    const vehicle = roster.find((v) => v.code === event.vehicleCode);
    if (!vehicle) return;

    const row: TelemetryEventRow = {
      id: event.eventId,
      vehicle_id: vehicle.id,
      recorded_at: event.recordedAt,
      latitude: event.latitude,
      longitude: event.longitude,
      speed_kph: event.speedKph,
      fuel_level_pct: event.fuelLevelPct,
      engine_temp_c: event.engineTempC,
      source: event.source,
    };

    setRecentEvents((prev) =>
      [row, ...prev].slice(0, EVENT_HISTORY_LIMIT),
    );
    setStatus((s) => ({
      ...s,
      mode: event.source === 'condense' ? 'condense' : s.mode === 'condense' ? 'condense' : 'simulated',
      isLive: true,
      eventsReceived: s.eventsReceived + 1,
      lastEventAt: event.recordedAt,
      detail:
        event.source === 'condense'
          ? 'Receiving live events from Condense'
          : s.detail,
    }));

    // Mirror the event into the vehicle snapshot the UI binds to.
    setVehicles((prev) =>
      prev.map((v) =>
        v.code === event.vehicleCode
          ? {
              ...v,
              latitude: event.latitude,
              longitude: event.longitude,
              speedKph: event.speedKph,
              fuelLevelPct: event.fuelLevelPct,
              engineTempC: event.engineTempC,
              odometerKm: event.odometerKm,
              status: deriveStatus(v, event),
              updatedAt: event.recordedAt,
            }
          : v,
      ),
    );

    // Rule engine: raise alerts the way the Condense processing layer would.
    evaluateAlertRules(vehicle, event);
  }

  function deriveStatus(
    vehicle: Vehicle,
    event: VehicleTelemetryEvent,
  ): Vehicle['status'] {
    if (vehicle.status === 'offline') return 'offline';
    if (event.speedKph === 0) return 'idle';
    return vehicle.status === 'delayed' ? 'delayed' : 'active';
  }

  function raiseAlert(
    vehicle: Vehicle,
    type: Alert['type'],
    severity: Alert['severity'],
    title: string,
    message: string,
  ): void {
    const key = `${vehicle.id}:${type}`;
    setAlerts((prev) => {
      if (prev.some((a) => !a.acknowledged && a.title === title && a.vehicleId === vehicle.id)) {
        return prev;
      }
      const alert: Alert = {
        id: `live-${key}-${Date.now()}`,
        vehicleId: vehicle.id,
        type,
        severity,
        title,
        message,
        acknowledged: false,
        createdAt: new Date().toISOString(),
      };
      // Fire-and-forget persistence; UI already reflects the alert.
      void supabase.from('alerts').insert({
        vehicle_id: vehicle.id,
        type,
        severity,
        title,
        message,
      });
      return [alert, ...prev].slice(0, 50);
    });
  }

  function evaluateAlertRules(
    vehicle: Vehicle,
    event: VehicleTelemetryEvent,
  ): void {
    if (event.fuelLevelPct < 25) {
      raiseAlert(
        vehicle,
        'fuel',
        'critical',
        'Low fuel level',
        `${vehicle.code} is at ${event.fuelLevelPct.toFixed(0)}% fuel.`,
      );
    }
    if (event.engineTempC > 105) {
      raiseAlert(
        vehicle,
        'health',
        'warning',
        'Engine running hot',
        `${vehicle.code} engine temperature is ${event.engineTempC.toFixed(0)} degrees C.`,
      );
    }
    if (vehicle.healthScore < 65) {
      raiseAlert(
        vehicle,
        'maintenance',
        'warning',
        'Maintenance recommended',
        `${vehicle.code} health score is ${vehicle.healthScore}/100.`,
      );
    }
  }

  async function acknowledgeAlert(id: string): Promise<void> {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)),
    );
    if (!id.startsWith('live-')) {
      await supabase.from('alerts').update({ acknowledged: true }).eq('id', id);
    }
  }

  async function acknowledgeAll(): Promise<void> {
    const openIds = alerts.filter((a) => !a.acknowledged).map((a) => a.id);
    setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
    const persisted = openIds.filter((id) => !id.startsWith('live-'));
    if (persisted.length > 0) {
      await supabase.from('alerts').update({ acknowledged: true }).in('id', persisted);
    }
  }

  const counts = useMemo(
    () => ({
      total: vehicles.length,
      active: vehicles.filter((v) => v.status === 'active').length,
      idle: vehicles.filter((v) => v.status === 'idle').length,
      delayed: vehicles.filter((v) => v.status === 'delayed').length,
      offline: vehicles.filter((v) => v.status === 'offline').length,
    }),
    [vehicles],
  );

  const value: FleetContextValue = {
    vehicles,
    alerts,
    recentEvents,
    status,
    counts,
    acknowledgeAlert,
    acknowledgeAll,
  };

  return <FleetContext.Provider value={value}>{children}</FleetContext.Provider>;
}

export function useFleet(): FleetContextValue {
  const ctx = useContext(FleetContext);
  if (!ctx) throw new Error('useFleet must be used within FleetProvider');
  return ctx;
}
