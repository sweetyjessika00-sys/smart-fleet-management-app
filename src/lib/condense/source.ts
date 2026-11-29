import type { VehicleTelemetryEvent } from '../types';

export interface CondenseAdapterOptions {
  /** Called for every normalised event emitted by the source. */
  onEvent: (event: VehicleTelemetryEvent) => void;
  /** Called when the underlying connection state changes. */
  onStateChange?: (connected: boolean, detail: string) => void;
  /** Called when the source encounters a recoverable error. */
  onError?: (message: string) => void;
}

/**
 * Contract every Condense data source implements.
 *
 * The UI never talks to the pipeline directly - it only ever sees this
 * interface, so swapping the simulated source for a real Condense
 * subscription (WebSocket, SSE or MQTT bridge) touches nothing else.
 */
export interface TelemetrySource {
  readonly name: string;
  readonly isReal: boolean;
  start(): void;
  stop(): void;
}
