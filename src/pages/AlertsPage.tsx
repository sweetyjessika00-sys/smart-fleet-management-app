import { useState } from 'react';
import { BellOff, CheckCheck, Filter } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Panel from '@/components/Panel';
import Badge from '@/components/Badge';
import { useFleet } from '@/lib/condense/FleetProvider';
import { relativeTime } from '@/lib/format';
import type { Alert, AlertType } from '@/lib/types';

const severityTone = { critical: 'red', warning: 'amber', info: 'blue' } as const;

const typeLabel: Record<AlertType, string> = {
  delay: 'Vehicle delay',
  route_deviation: 'Route deviation',
  maintenance: 'Maintenance warning',
  health: 'Vehicle health',
  fuel: 'Fuel',
};

type FilterKey = 'all' | AlertType;

export default function AlertsPage() {
  const { alerts, vehicles, acknowledgeAlert, acknowledgeAll, status } = useFleet();
  const [filter, setFilter] = useState<FilterKey>('all');
  const [showAcked, setShowAcked] = useState(false);

  const filtered = alerts
    .filter((a) => (filter === 'all' ? true : a.type === filter))
    .filter((a) => (showAcked ? true : !a.acknowledged));

  const open = alerts.filter((a) => !a.acknowledged);

  return (
    <div>
      <PageHeader
        title="Alert Management"
        subtitle="Delays, deviations, maintenance warnings and health alerts"
        actions={
          <button
            onClick={() => void acknowledgeAll()}
            disabled={open.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <CheckCheck size={15} />
            Acknowledge all ({open.length})
          </button>
        }
      />

      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <Filter size={14} className="text-slate-400" />
        {(['all', 'delay', 'route_deviation', 'maintenance', 'health', 'fuel'] as FilterKey[]).map((k) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              filter === k
                ? 'bg-blue-600 text-white'
                : 'bg-white ring-1 ring-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {k === 'all' ? 'All' : typeLabel[k]}
          </button>
        ))}
        <label className="ml-auto inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={showAcked}
            onChange={(e) => setShowAcked(e.target.checked)}
            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          Show acknowledged
        </label>
      </div>

      <Panel subtitle={`${filtered.length} alerts shown - data source: ${status.sourceName}`}>
        <div className="space-y-2">
          {filtered.map((a) => {
            const v = vehicles.find((x) => x.id === a.vehicleId);
            return (
              <div
                key={a.id}
                className={`flex flex-col sm:flex-row sm:items-start gap-3 rounded-lg px-4 py-3 ring-1 transition-colors ${
                  a.acknowledged
                    ? 'bg-slate-50 ring-slate-100 opacity-70'
                    : a.severity === 'critical'
                      ? 'bg-rose-50/60 ring-rose-200'
                      : 'bg-white ring-slate-200'
                }`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-800">{a.title}</span>
                    <Badge tone={severityTone[a.severity]}>{a.severity}</Badge>
                    <Badge tone="slate">{typeLabel[a.type]}</Badge>
                    {v && <Badge tone="blue">{v.code}</Badge>}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{a.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {relativeTime(a.createdAt)} · {v?.driverName ?? 'Unassigned'}
                  </p>
                </div>
                {!a.acknowledged && (
                  <button
                    onClick={() => void acknowledgeAlert(a.id)}
                    className="self-start inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 ring-1 ring-blue-200 hover:bg-blue-100 transition-colors"
                  >
                    <BellOff size={13} />
                    Acknowledge
                  </button>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <p className="text-sm text-slate-500 py-8 text-center">
              {alerts.length === 0 ? 'No alerts recorded yet.' : 'Nothing matches the current filter.'}
            </p>
          )}
        </div>
      </Panel>
    </div>
  );
}
