# Condense Pipeline Integration Guide

How the Condense streaming pipeline connects to the Smart Fleet Management
System dashboard.

## Big picture

```
Vehicles (GPS + OBD sensors)
        |
        v
Condense pipeline  (ingest -> normalise -> enrich -> window -> rules)
        |
        v  processed VehicleTelemetryEvent messages (WebSocket)
App data interface  (src/lib/condense/)
        |
        v
React dashboard    (map, telemetry, alerts, analytics)
```

The dashboard never talks to Condense directly. It talks to a small adapter
layer with a one-method contract, so the real pipeline and the demo
simulator are interchangeable:

```
src/lib/condense/
  source.ts                  TelemetrySource interface (the data contract)
  condenseWebSocketSource.ts Real Condense connection (WebSocket)
  simulatedSource.ts         Demonstration mode (synthetic telemetry)
  FleetProvider.tsx          Normalises events, updates UI, raises alerts
```

## Switching from demo mode to a real Condense connection

1. In your deployment environment (or a local `.env`), set:

   ```
   VITE_CONDENSE_WS_URL=wss://<your-condense-endpoint>/streams/<stream-id>
   ```

   Do not put tokens in source code. If your endpoint needs auth, append a
   short-lived token at connection time server-side, or terminate the
   socket behind a small proxy that injects credentials.

2. Restart the app. On boot, `FleetProvider` detects the variable and starts
   `CondenseWebSocketSource` instead of `SimulatedTelemetrySource`.

3. Verify the header badge shows **Condense live** (green). If the socket
   fails, the badge switches to an error state - the app never claims a
   Condense connection it does not have.

## Message contract

Each WebSocket message is one JSON object (or an array of objects) matching
the schema in `docs/EVENT_SCHEMA.md`:

```json
{
  "eventId": "evt_8f14e2",
  "vehicleCode": "KA-01-F-1204",
  "recordedAt": "2026-01-15T09:32:11.482Z",
  "latitude": 12.9716,
  "longitude": 77.5946,
  "speedKph": 54.2,
  "fuelLevelPct": 72.5,
  "engineTempC": 88.3,
  "odometerKm": 84210.4
}
```

Both camelCase and snake_case keys are accepted. Events whose
`vehicleCode` is not in the fleet roster are ignored.

## Recommended Condense-side processing

For the hackathon demo, the pipeline should:

1. **Ingest** raw GPS/OBD readings from vehicle devices.
2. **Normalise** units (mph to km/h, ohms to fuel %, etc.) into the schema above.
3. **Window** events per vehicle (e.g. 5-second tumbling windows) and emit
   the latest reading plus derived metrics.
4. **Evaluate rules** such as:
   - `fuelLevelPct < 25` -> low fuel alert
   - `engineTempC > 105` -> overheat alert
   - distance from planned route > 2 km -> route deviation alert
5. **Publish** processed events and alert events to the WebSocket endpoint
   the dashboard subscribes to.

Alert events can either arrive in-band (as extended event objects) or be
written directly to the `alerts` table by the pipeline using the service
role key. The dashboard reads both paths.

## Supporting an alternative transport (SSE / REST poll)

To add a transport other than WebSocket, implement the `TelemetrySource`
interface in a new file next to the existing sources and register it in
`FleetProvider.startSource()`:

```ts
export interface TelemetrySource {
  readonly name: string;
  readonly isReal: boolean;
  start(): void;
  stop(): void;
}
```

Call `opts.onEvent(event)` for every normalised event and
`opts.onStateChange(connected, detail)` on connection changes. Nothing in
the UI needs to change.

## Honest-connection guarantee

The UI derives all connection claims from runtime state, never from
configuration: the badge, sidebar footer and Condense page show "Condense
live" only after real events have arrived from the configured endpoint.
Without `VITE_CONDENSE_WS_URL` the app runs the simulator and explicitly
labels everything as simulated.
