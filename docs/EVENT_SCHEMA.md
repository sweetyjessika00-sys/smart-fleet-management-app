# Vehicle Telemetry Event Schema

Version 1.0 - Smart Fleet Management System (Configure 2026)

Every processed event that the Condense pipeline (or the built-in
demonstration simulator) delivers to the dashboard must match this schema.

## Canonical shape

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
  "odometerKm": 84210.4,
  "source": "condense"
}
```

## Field reference

| Field          | Type   | Required | Description                                                        |
| -------------- | ------ | -------- | ------------------------------------------------------------------ |
| `eventId`      | string | yes      | Unique id assigned by the pipeline (used for de-duplication).      |
| `vehicleCode`  | string | yes      | Fleet registration code, e.g. `KA-01-F-1204`. Must match the roster. |
| `recordedAt`   | string | yes      | ISO-8601 UTC timestamp of when the reading was captured.           |
| `latitude`     | number | yes      | Vehicle latitude in decimal degrees (WGS-84).                      |
| `longitude`    | number | yes      | Vehicle longitude in decimal degrees (WGS-84).                     |
| `speedKph`     | number | yes      | Ground speed in km/h (`0` for stationary vehicles).                |
| `fuelLevelPct` | number | yes      | Fuel tank level as a percentage (0-100).                           |
| `engineTempC`  | number | yes      | Engine coolant/oil temperature in Celsius.                         |
| `odometerKm`   | number | yes      | Lifetime distance travelled in kilometres.                         |
| `source`       | string | auto     | Set by the app: `condense` for pipeline events, `simulated` for demo events. |

## Validation rules

The app normalises incoming messages with these rules
(see `src/lib/condense/condenseWebSocketSource.ts`):

1. A message may be a single JSON object or an array of objects.
2. `vehicleCode` must be a non-empty string matching a vehicle in the roster;
   events for unknown vehicles are dropped.
3. `latitude`/`longitude` must be finite numbers; otherwise the event is dropped.
4. Numeric fields accept both `camelCase` (`speedKph`) and `snake_case`
   (`speed_kph`) keys so the pipeline can use either convention.
5. Missing optional numerics default to `0`; missing `eventId`/`recordedAt`
   are generated client-side.

## Database persistence

Events are mirrored into the `telemetry_events` table (Supabase Postgres)
with the same fields in `snake_case`. The table is append-only and indexed
on `(vehicle_id, recorded_at)`.

## Delivery contract

Condense delivers processed events to the application over a WebSocket
connection configured with `VITE_CONDENSE_WS_URL`. Each WebSocket message
carries one event object or an array of event objects, JSON-encoded,
matching the schema above. See `docs/CONDENSE_INTEGRATION.md` for the full
integration guide.
