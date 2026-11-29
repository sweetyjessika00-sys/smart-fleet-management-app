import type { VehicleTelemetryEvent } from '../types';
import type { TelemetrySource } from './source';
import type { CondenseAdapterOptions } from './source';

/**
 * Real Condense pipeline source.
 *
 * Connects to a Condense stream over WebSocket and normalises each incoming
 * message into a VehicleTelemetryEvent. Activate by setting:
 *
 *   VITE_CONDENSE_WS_URL=wss://<your-condense-endpoint>/streams/<id>
 *
 * in the environment. Until that variable exists the app refuses to start
 * this source and stays in demonstration mode - the UI never claims a live
 * Condense connection that is not actually established.
 *
 * The expected message body is a JSON object (or an array of objects)
 * matching the documented event schema in docs/EVENT_SCHEMA.md:
 *   { eventId, vehicleCode, recordedAt, latitude, longitude,
 *     speedKph, fuelLevelPct, engineTempC, odometerKm }
 */
export class CondenseWebSocketSource implements TelemetrySource {
  readonly name = 'Condense live stream';
  readonly isReal = true;

  private socket: WebSocket | null = null;
  private readonly url: string;
  private readonly opts: CondenseAdapterOptions;
  private closedByUs = false;

  constructor(url: string, opts: CondenseAdapterOptions) {
    this.url = url;
    this.opts = opts;
  }

  start(): void {
    this.closedByUs = false;
    this.opts.onStateChange?.(false, `Connecting to ${this.safeUrl()}`);
    try {
      this.socket = new WebSocket(this.url);
    } catch (err) {
      this.opts.onError?.(
        `Unable to open Condense socket: ${err instanceof Error ? err.message : 'unknown error'}`,
      );
      this.opts.onStateChange?.(false, 'Connection failed');
      return;
    }

    this.socket.onopen = () => {
      this.opts.onStateChange?.(true, 'Connected to Condense pipeline');
    };

    this.socket.onmessage = (raw) => {
      try {
        const parsed: unknown = JSON.parse(String(raw.data));
        const events = Array.isArray(parsed) ? parsed : [parsed];
        for (const item of events) {
          const event = normaliseEvent(item);
          if (event) this.opts.onEvent(event);
        }
      } catch {
        this.opts.onError?.('Received a message that is not valid event JSON');
      }
    };

    this.socket.onerror = () => {
      this.opts.onError?.('Condense socket error - check credentials/URL');
    };

    this.socket.onclose = () => {
      if (!this.closedByUs) {
        this.opts.onStateChange?.(false, 'Condense connection closed');
      }
    };
  }

  stop(): void {
    this.closedByUs = true;
    this.socket?.close();
    this.socket = null;
  }

  private safeUrl(): string {
    // Never log anything that could contain a token.
    try {
      const parsed = new URL(this.url);
      return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
    } catch {
      return 'configured Condense endpoint';
    }
  }
}

function normaliseEvent(raw: unknown): VehicleTelemetryEvent | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const vehicleCode = str(r.vehicleCode ?? r.vehicle_code);
  if (!vehicleCode) return null;
  const latitude = num(r.latitude);
  const longitude = num(r.longitude);
  if (latitude === null || longitude === null) return null;
  return {
    eventId: str(r.eventId ?? r.event_id) ?? `condense-${Date.now()}`,
    vehicleCode,
    recordedAt: str(r.recordedAt ?? r.recorded_at) ?? new Date().toISOString(),
    latitude,
    longitude,
    speedKph: num(r.speedKph ?? r.speed_kph) ?? 0,
    fuelLevelPct: num(r.fuelLevelPct ?? r.fuel_level_pct) ?? 0,
    engineTempC: num(r.engineTempC ?? r.engine_temp_c) ?? 0,
    odometerKm: num(r.odometerKm ?? r.odometer_km) ?? 0,
    source: 'condense',
  };
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function num(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}
