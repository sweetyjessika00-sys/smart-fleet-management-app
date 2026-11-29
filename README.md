# Smart Fleet Management System

A real-time fleet operations dashboard built for the **Configure 2026**
hackathon. It demonstrates a complete mobility data flow:

**Synthetic Vehicle Data → Condense Pipeline → Real-Time Processing → Fleet
Dashboard → Alerts and Analytics**

Fleet managers can monitor vehicles on a live map, spot delays, track vehicle
health, analyse fuel usage and act on real-time alerts - all in one place.

## Modules

| Module              | Route         | What it shows                                                        |
| ------------------- | ------------- | -------------------------------------------------------------------- |
| Main dashboard      | `/`           | Fleet counters, health summary, live alerts, activity feed, roster    |
| Live tracking       | `/tracking`   | Interactive map, vehicle markers, driver info, route status           |
| Real-time telemetry | `/telemetry`  | Per-vehicle lat/lng, speed, fuel, engine temp, timestamps, event log  |
| Condense integration| `/condense`   | Connection status, integration flow, sample event payload             |
| Route monitoring    | `/routes`     | Planned vs actual routes, deviation alerts, ETAs, delay notifications |
| Fuel monitoring     | `/fuel`       | Consumption analytics, vehicle-wise efficiency, efficiency reports    |
| Predictive maintenance | `/maintenance` | Health scores, maintenance history, service reminders, sample predictions |
| Alert management    | `/alerts`     | Delays, deviations, maintenance and health alerts with acknowledgment |
| Analytics & reports | `/analytics`  | Interactive charts: performance, fuel, delay statistics               |

## Architecture

```
src/
  lib/
    types.ts                    Event + domain types (documented schema)
    supabase.ts                 Database client (vehicle roster, alerts, history)
    condense/
      source.ts                 TelemetrySource interface - the data contract
      condenseWebSocketSource.ts Real Condense WebSocket adapter
      simulatedSource.ts        Demonstration simulator (synthetic telemetry)
      FleetProvider.tsx         Event normalisation, UI state, alert rules
  components/                   Reusable UI (map, panels, charts, cards)
  pages/                        One page per module
```

- **Frontend**: React 18 + TypeScript + Tailwind CSS, Recharts for charts,
  Lucide icons. Blue-and-white professional theme, responsive from mobile
  to desktop.
- **Data persistence**: Supabase (Postgres) stores the vehicle roster,
  routes, alerts and maintenance history. Row Level Security is enabled;
  the demo data is intentionally shared within the project.
- **Streaming**: the Condense adapter layer is fully separated from the UI.
  Swap the simulator for the real pipeline by setting one environment
  variable (below). All connection claims in the UI are derived from
  runtime state - the app never shows "Condense live" unless real events
  arrive from the configured endpoint.

## Installation & setup

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build
```

Environment variables (never commit secrets):

```
# Provided by the Bolt/Supabase integration
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...

# Optional - enables the real Condense connection
VITE_CONDENSE_WS_URL=wss://<condense-endpoint>/streams/<id>
```

Without `VITE_CONDENSE_WS_URL` the app runs in **demonstration mode**: a
built-in simulator emits realistic synthetic telemetry (vehicles moving,
fuel draining, temperatures rising) through the exact same data interface
the real pipeline uses. Every page labels this clearly as simulated.

## Pipeline integration

See `docs/CONDENSE_INTEGRATION.md` for the step-by-step guide and
`docs/EVENT_SCHEMA.md` for the documented event schema that processed
Condense events must follow.

## Demonstration script (for the jury)

1. Open the **Dashboard** - note the banner clearly states simulated data.
2. Watch the **activity feed**: new telemetry events arrive every few
   seconds and counters update in real time.
3. Go to **Live Tracking** - vehicle markers move; click one to see driver
   and route status.
4. Open **Telemetry** - inspect lat/lng, speed, fuel, engine temperature
   and the timestamped event log; the trend chart fills live.
5. Visit **Route Monitoring** - a deviated route and a delayed route are
   flagged with deviation distance and revised ETAs.
6. Open **Alerts** - low fuel and overheating vehicles raise alerts from
   the live rule engine; acknowledge them individually or all at once.
7. Show **Fuel Monitoring**, **Maintenance** (sample predictions are
   explicitly labelled as heuristics, not AI) and **Analytics** charts.
8. Finish on the **Condense Pipeline** page to explain the architecture and
   how a real connection is enabled with one environment variable.

## Data provenance labelling

- Simulated/demo data is labelled on every page (header badge, banners and
  footers).
- Predictive maintenance shows **sample predictions (heuristic)** - never
  presented as real AI output.
- Efficiency figures are model estimates from demo telemetry, not
  certified fuel readings.

No API keys, tokens or passwords are present in the source code.
