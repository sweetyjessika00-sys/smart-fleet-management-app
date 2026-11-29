# Project memory

## Product intent & audience

- Hackathon-ready fleet management dashboard for Configure 2026 jury demonstration.
- Demonstrates the data flow: Synthetic Vehicle Data → Condense Pipeline → Real-Time Processing → Fleet Dashboard → Alerts and Analytics.
- Primary users: fleet managers monitoring vehicles, delays, health, fuel, and alerts in real time.

## Brand personality & voice

- Professional, technically clear, honest about demo vs. live state.
- Never claims Condense is connected when running simulated data.
- Explicitly labels synthetic data and heuristic (non-AI) maintenance predictions.

## Visual design & UX direction

- Clean blue-and-white professional theme; responsive layout.
- Sidebar navigation across nine pages; reusable components (e.g. `Badge` accepts `className`, `MiniStat` typed with `LucideIcon`).
- Interactive map with moving vehicle markers; telemetry trend charts; donut health summary; filterable alert list with acknowledge actions.
- Simulated-data indicators surfaced in header badge, sidebar footer, and dedicated Condense page.

## Decisions, constraints & rationale

- Stack: Vite + React + TypeScript + Tailwind + Lucide React; `@/` path alias for `src/`.
- Condense integration isolated behind an adapter layer; WebSocket adapter for real connection, demo simulator shares the same interface so UI code is pipeline-agnostic.
- Single env var controls real Condense connection (`VITE_CONDENSE_URL`); no credentials in source.
- Fleet data (12 vehicles, routes, alerts, maintenance history) persisted in Supabase; auto-seeds on first load; live demo alerts also persisted.
- Documented event schema and integration guide kept under `docs/`; README covers install, architecture, pipeline integration, demo script.
- Build and typecheck pass; visual runtime not yet verified in environment.

## Open questions & assumptions

- Real Condense credentials and connection details not yet available; integration guide and WebSocket adapter are prepared but untested against a live pipeline.
- Map rendering and per-page visual correctness need manual verification before presentation.
- Telemetry event volume/rate for live demo unconfirmed; simulator rate may need tuning for jury pacing.