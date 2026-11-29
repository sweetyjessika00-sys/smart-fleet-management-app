import { useEffect, useState } from 'react';
import { Activity, CalendarClock, Brain, Wrench } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Panel from '@/components/Panel';
import Badge from '@/components/Badge';
import { supabase } from '@/lib/supabase';
import { useFleet } from '@/lib/condense/FleetProvider';
import { relativeTime } from '@/lib/format';
import type { MaintenanceRecord, Vehicle } from '@/lib/types';

function healthTone(score: number): 'green' | 'amber' | 'red' {
  if (score >= 85) return 'green';
  if (score >= 70) return 'amber';
  return 'red';
}

/**
 * Sample rule-based prediction. In the full architecture this is where a
 * model served through the Condense processing layer plugs in; for now it
 * is explicitly labelled as a heuristic, not AI.
 */
function samplePrediction(v: Vehicle): string {
  if (v.healthScore < 65) return 'High risk of component failure within 500 km. Book immediate inspection.';
  if (v.healthScore < 80) return 'Moderate wear detected. Schedule service at the next depot stop.';
  if (v.fuelLevelPct < 25) return 'Refuel recommended before the next leg.';
  return 'No action predicted in the next 1,000 km.';
}

export default function MaintenancePage() {
  const { vehicles, status } = useFleet();
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('maintenance_records')
        .select('*')
        .order('created_at', { ascending: false });
      if (!cancelled && !error && data) setRecords(data as MaintenanceRecord[]);
    })();
    return () => { cancelled = true; };
  }, []);

  const selected = vehicles.find((v) => v.id === selectedId) ?? vehicles[0] ?? null;
  const selectedRecords = records.filter((r) => r.vehicleId === selected?.id);
  const upcoming = records
    .filter((r) => r.status !== 'completed')
    .sort((a, b) => {
      const at = a.scheduledFor ? new Date(a.scheduledFor).getTime() : Infinity;
      const bt = b.scheduledFor ? new Date(b.scheduledFor).getTime() : Infinity;
      return at - bt;
    });

  return (
    <div>
      <PageHeader
        title="Predictive Maintenance"
        subtitle="Vehicle health, service history and reminders"
      />

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        <Panel title="Fleet vehicles" className="xl:col-span-1">
          <div className="space-y-1 max-h-[560px] overflow-y-auto pr-1">
            {vehicles.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedId(v.id)}
                className={`w-full text-left rounded-lg px-3 py-2 transition-colors ${
                  selected?.id === v.id ? 'bg-blue-50 ring-1 ring-blue-200' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-800">{v.code}</span>
                  <span className="ml-auto text-xs font-semibold tabular-nums">
                    <span className={v.healthScore >= 85 ? 'text-emerald-700' : v.healthScore >= 70 ? 'text-amber-700' : 'text-rose-700'}>
                      {v.healthScore}
                    </span>
                    <span className="text-slate-400">/100</span>
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{v.label}</div>
              </button>
            ))}
          </div>
        </Panel>

        <div className="xl:col-span-3 space-y-4">
          {selected && (
            <Panel
              title={`Health overview - ${selected.code}`}
              subtitle={selected.label}
              actions={<Badge tone={healthTone(selected.healthScore)} icon={Activity}>Health {selected.healthScore}/100</Badge>}
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${selected.healthScore >= 85 ? 'bg-emerald-500' : selected.healthScore >= 70 ? 'bg-amber-500' : 'bg-rose-500'}`}
                      style={{ width: `${selected.healthScore}%` }}
                    />
                  </div>
                  <dl className="mt-4 text-sm space-y-2">
                    <div className="flex justify-between border-b border-slate-50 pb-2">
                      <dt className="text-slate-500">Odometer</dt>
                      <dd className="font-medium tabular-nums">{Math.round(selected.odometerKm)} km</dd>
                    </div>
                    <div className="flex justify-between border-b border-slate-50 pb-2">
                      <dt className="text-slate-500">Engine temperature</dt>
                      <dd className="font-medium tabular-nums">{selected.engineTempC.toFixed(0)} C</dd>
                    </div>
                    <div className="flex justify-between border-b border-slate-50 pb-2">
                      <dt className="text-slate-500">Current status</dt>
                      <dd className="font-medium capitalize">{selected.status}</dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-xl bg-amber-50 ring-1 ring-amber-200 p-4">
                  <div className="flex items-center gap-2 text-amber-800">
                    <Brain size={16} />
                    <p className="text-sm font-semibold">Sample prediction (heuristic)</p>
                  </div>
                  <p className="text-sm text-amber-900 mt-2">{samplePrediction(selected)}</p>
                  <p className="text-xs text-amber-700 mt-3">
                    This is a rule-based estimate from the demo, not a machine-learning model output. When the
                    Condense pipeline feeds a trained model, this panel will switch to real AI predictions and
                    will be labelled accordingly.
                  </p>
                </div>
              </div>
            </Panel>
          )}

          <Panel title="Service reminders" subtitle="Scheduled and overdue maintenance">
            <div className="space-y-2">
              {upcoming.map((r) => {
                const v = vehicles.find((x) => x.id === r.vehicleId);
                const overdue = r.status === 'overdue';
                return (
                  <div
                    key={r.id}
                    className={`flex items-start gap-2 rounded-lg px-3 py-2 ring-1 text-xs ${
                      overdue ? 'bg-rose-50 ring-rose-200' : 'bg-blue-50 ring-blue-100'
                    }`}
                  >
                    <CalendarClock size={14} className={`mt-0.5 shrink-0 ${overdue ? 'text-rose-600' : 'text-blue-600'}`} />
                    <div className="flex-1">
                      <p className={`font-medium ${overdue ? 'text-rose-800' : 'text-blue-800'}`}>
                        {v?.code} - {r.serviceType}
                      </p>
                      <p className="text-slate-600 mt-0.5">
                        {r.scheduledFor
                          ? `Due ${new Date(r.scheduledFor).toLocaleDateString()}`
                          : 'Schedule pending'}
                        {r.odometerKm ? ` · at ${Math.round(r.odometerKm)} km` : ''}
                      </p>
                    </div>
                    <Badge tone={overdue ? 'red' : 'blue'}>{r.status}</Badge>
                  </div>
                );
              })}
              {upcoming.length === 0 && <p className="text-sm text-slate-500">No upcoming services.</p>}
            </div>
          </Panel>

          <Panel title="Maintenance history" subtitle={selected ? `Completed work for ${selected.code}` : undefined}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-100">
                    <th className="pb-2 pr-4">Service</th>
                    <th className="pb-2 pr-4">Description</th>
                    <th className="pb-2 pr-4">Odometer</th>
                    <th className="pb-2 pr-4">Date</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedRecords.map((r) => (
                    <tr key={r.id} className="border-b border-slate-50 last:border-0">
                      <td className="py-2 pr-4 font-medium text-slate-800 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <Wrench size={13} className="text-slate-400" />
                          {r.serviceType}
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-slate-600 max-w-xs">{r.description ?? '-'}</td>
                      <td className="py-2 pr-4 tabular-nums text-slate-600">{r.odometerKm ? `${Math.round(r.odometerKm)} km` : '-'}</td>
                      <td className="py-2 pr-4 text-slate-600">
                        {r.servicedAt ? new Date(r.servicedAt).toLocaleDateString() : '-'}
                      </td>
                      <td className="py-2">
                        <Badge tone={r.status === 'completed' ? 'green' : r.status === 'overdue' ? 'red' : 'blue'}>
                          {r.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                  {selectedRecords.length === 0 && (
                    <tr><td colSpan={5} className="py-4 text-center text-slate-500">No history for this vehicle.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Data source: {status.sourceName}. History loaded {records.length} records; predictions shown are sample heuristics.
        Last fleet sync {status.lastEventAt ? relativeTime(status.lastEventAt) : 'pending'}.
      </p>
    </div>
  );
}
