import { Radio, Database, Workflow, ShieldCheck, ExternalLink } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Panel from '@/components/Panel';
import Badge from '@/components/Badge';
import { useFleet } from '@/lib/condense/FleetProvider';

export default function CondensePage() {
  const { status, recentEvents } = useFleet();

  const modeTone = status.isLive && status.mode === 'condense' ? 'green' : status.mode === 'error' ? 'red' : 'amber';
  const modeLabel =
    status.mode === 'condense'
      ? 'Condense connected'
      : status.mode === 'connecting'
        ? 'Connecting'
        : status.mode === 'error'
          ? 'Connection error'
          : 'Demonstration mode (simulated)';

  return (
    <div>
      <PageHeader
        title="Condense Integration"
        subtitle="How the streaming pipeline connects to this dashboard"
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Panel title="Connection status">
          <div className="flex items-center gap-3">
            <span className={`relative flex h-3 w-3`}>
              <span className={`absolute inline-flex h-full w-full rounded-full ${status.isLive ? 'bg-emerald-400 opacity-75 animate-ping' : 'bg-amber-400 opacity-40'} `} />
              <span className={`relative inline-flex rounded-full h-3 w-3 ${status.isLive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-800">{modeLabel}</p>
              <p className="text-xs text-slate-500">{status.detail}</p>
            </div>
            <Badge tone={modeTone} className="ml-auto">{status.sourceName}</Badge>
          </div>

          <dl className="mt-4 text-sm space-y-2">
            <Row label="Events received (session)" value={String(status.eventsReceived)} />
            <Row label="Last event" value={status.lastEventAt ? new Date(status.lastEventAt).toLocaleTimeString() : 'none yet'} />
            <Row label="Events in UI buffer" value={String(recentEvents.length)} />
            <Row label="Adapter module" value="src/lib/condense/" />
          </dl>

          <div className={`mt-4 rounded-lg p-3 text-xs ring-1 ${status.mode === 'condense' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-amber-50 text-amber-800 ring-amber-200'}`}>
            {status.mode === 'condense'
              ? 'This dashboard is receiving live processed events from the Condense pipeline.'
              : 'Condense is NOT connected. The dashboard is running on synthetic telemetry generated locally. No claim of a live pipeline connection is made while this banner is visible.'}
          </div>
        </Panel>

        <Panel title="Integration flow">
          <ol className="space-y-3 text-sm">
            {[
              { icon: Radio, title: '1. Vehicle telemetry captured', body: 'GPS units and OBD sensors publish raw readings per vehicle.' },
              { icon: Workflow, title: '2. Condense ingests and processes', body: 'The Condense pipeline normalises, enriches and window-processes the raw stream, then emits processed VehicleTelemetryEvent messages.' },
              { icon: Database, title: '3. Events delivered to the app', body: 'Processed events arrive over a WebSocket endpoint configured via VITE_CONDENSE_WS_URL, or - until configured - from the built-in simulator.' },
              { icon: ShieldCheck, title: '4. Dashboard renders live', body: 'The FleetProvider normalises each event, updates vehicle snapshots, evaluates alert rules and refreshes every page in real time.' },
            ].map((step) => (
              <li key={step.title} className="flex gap-3">
                <div className="bg-blue-50 text-blue-700 rounded-lg p-2 h-fit"><step.icon size={16} /></div>
                <div>
                  <p className="font-medium text-slate-800">{step.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
          <a
            href="https://github.com/niveus/condense-docs"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
          >
            Condense documentation reference <ExternalLink size={12} />
          </a>
        </Panel>
      </div>

      <Panel title="Sample event payload" subtitle="Documented schema - see docs/EVENT_SCHEMA.md" className="mt-4">
        <pre className="bg-slate-900 text-slate-100 rounded-lg p-4 text-xs overflow-x-auto leading-relaxed">
{`{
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
}`}
        </pre>
      </Panel>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-slate-50 pb-2 last:border-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-800 tabular-nums">{value}</dd>
    </div>
  );
}
