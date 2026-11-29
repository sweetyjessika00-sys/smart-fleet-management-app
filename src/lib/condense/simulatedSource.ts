import type { Vehicle, VehicleTelemetryEvent } from '../types';
import type { TelemetrySource } from './source';
import type { CondenseAdapterOptions } from './source';

interface VehicleRuntime {
  lat: number;
  lng: number;
  heading: number;
  speedKph: number;
  fuelLevelPct: number;
  engineTempC: number;
  odometerKm: number;
}

const IDLE_SPEED = 0;

function drift(pos: number, jitter: number, min: number, max: number): number {
  const next = pos + (Math.random() - 0.5) * jitter;
  return Math.min(max, Math.max(min, next));
}

/**
 * Demonstration telemetry source.
 *
 * Generates a deterministic, realistic stream of vehicle events that mimics
 * the output of the Condense pipeline: roughly one event per vehicle every
 * few seconds, with active vehicles moving along a bearing, temperatures
 * drifting, fuel draining and health degrading on failing vehicles.
 */
export class SimulatedTelemetrySource implements TelemetrySource {
  readonly name = 'Simulated demo stream';
  readonly isReal = false;

  private timer: number | null = null;
  private readonly runtime = new Map<string, VehicleRuntime>();
  private readonly vehicles: Vehicle[];
  private readonly opts: CondenseAdapterOptions;
  private tickCount = 0;

  constructor(vehicles: Vehicle[], opts: CondenseAdapterOptions) {
    this.vehicles = vehicles;
    this.opts = opts;
  }

  start(): void {
    if (this.timer !== null) return;
    this.opts.onStateChange?.(true, 'Simulated demonstration stream running');
    this.emitAll();
    this.timer = window.setInterval(() => this.emitAll(), 3000);
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private emitAll(): void {
    this.tickCount += 1;
    for (const vehicle of this.vehicles) {
      const event = this.nextEvent(vehicle);
      if (event) this.opts.onEvent(event);
    }
    // Every 10th tick, surface a simulated pipeline-style anomaly so the
    // alert feed keeps moving during a demo.
    if (this.tickCount % 10 === 0 && this.vehicles.length > 0) {
      const candidate =
        this.vehicles[Math.floor(Math.random() * this.vehicles.length)];
      const runtime = this.runtime.get(candidate.code);
      if (runtime) runtime.engineTempC = Math.min(118, runtime.engineTempC + 9);
    }
  }

  private nextEvent(vehicle: Vehicle): VehicleTelemetryEvent | null {
    let rt = this.runtime.get(vehicle.code);
    if (!rt) {
      rt = {
        lat: vehicle.latitude ?? 12.95 + Math.random() * 0.05,
        lng: vehicle.longitude ?? 77.58 + Math.random() * 0.05,
        heading: Math.random() * 360,
        speedKph: vehicle.speedKph,
        fuelLevelPct: vehicle.fuelLevelPct,
        engineTempC: vehicle.engineTempC,
        odometerKm: vehicle.odometerKm,
      };
      this.runtime.set(vehicle.code, rt);
    }

    if (vehicle.status === 'offline') return null;

    const moving = vehicle.status !== 'idle';
    if (moving) {
      // Vary speed and advance along the current heading.
      const targetSpeed =
        vehicle.status === 'delayed'
          ? 22 + Math.random() * 20
          : 38 + Math.random() * 28;
      rt.speedKph = rt.speedKph * 0.6 + targetSpeed * 0.4;
      rt.heading = (rt.heading + (Math.random() - 0.5) * 30 + 360) % 360;
      const rad = (rt.heading * Math.PI) / 180;
      const kmPerTick = (rt.speedKph * 3) / 3600;
      rt.lat += (kmPerTick / 110.574) * Math.cos(rad);
      rt.lng += (kmPerTick / (111.32 * Math.cos((rt.lat * Math.PI) / 180))) *
        Math.sin(rad);
      rt.lat = drift(rt.lat, 0.004, 12.7, 13.3);
      rt.lng = drift(rt.lng, 0.004, 77.35, 77.85);
      rt.odometerKm += kmPerTick;
      rt.fuelLevelPct = Math.max(4, rt.fuelLevelPct - 0.05 - kmPerTick * 0.02);
      rt.engineTempC = drift(rt.engineTempC, 2.2, 76, 112);
    } else {
      rt.speedKph = IDLE_SPEED;
      rt.engineTempC = drift(rt.engineTempC, 1.4, 72, 88);
      rt.fuelLevelPct = Math.max(4, rt.fuelLevelPct - 0.005);
    }

    return {
      eventId: `sim-${vehicle.code}-${Date.now()}`,
      vehicleCode: vehicle.code,
      recordedAt: new Date().toISOString(),
      latitude: Number(rt.lat.toFixed(5)),
      longitude: Number(rt.lng.toFixed(5)),
      speedKph: Number(rt.speedKph.toFixed(1)),
      fuelLevelPct: Number(rt.fuelLevelPct.toFixed(1)),
      engineTempC: Number(rt.engineTempC.toFixed(1)),
      odometerKm: Number(rt.odometerKm.toFixed(1)),
      source: 'simulated',
    };
  }
}
