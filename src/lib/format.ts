import type { VehicleTelemetryEvent } from './types';

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function computeFuelEfficiency(vehicle: {
  odometerKm: number;
  fuelLevelPct: number;
  tankCapacityL?: number;
}): number {
  // Approximate: assume 55 L tank unless specified; use odometer for context.
  const tankL = vehicle.tankCapacityL ?? 55;
  const fuelUsedL = ((100 - vehicle.fuelLevelPct) / 100) * tankL;
  if (fuelUsedL < 1) return 14.0;
  const estKm = (vehicle.odometerKm % 500) + 40;
  return Number(Math.max(4, Math.min(18, estKm / fuelUsedL)).toFixed(1));
}

export function eventLabel(event: VehicleTelemetryEvent): string {
  return `${event.vehicleCode} at ${event.latitude.toFixed(4)}, ${event.longitude.toFixed(4)}`;
}
