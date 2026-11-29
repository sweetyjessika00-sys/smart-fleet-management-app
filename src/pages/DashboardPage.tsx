import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Truck, Activity, PauseCircle, AlertTriangle, HeartPulse, Bell,
  ChevronRight, SignalHigh, SignalLow,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Panel from '@/components/Panel';
import StatCard from '@/components/StatCard';
import Badge from '@/components/Badge';
import HealthDonut from '@/components/charts/HealthDonut';
import DelayTrendChart from '@/components/charts/DelayTrendChart';
import { useFleet } from '@/lib/condense/FleetProvider';
import { formatTime, relativeTime } from '@/lib/format';
import type { Alert, Vehicle } from '@/lib/types';

const statusTone = {
  active: 'green', idle: 'slate', delayed: 'red', offline: 'amber',
} as const;

const severityTone = {
  critical: 'red', warning: 'amber', info: 'blue',
} as const;

const alertTypeLabel: Record<Alert['type'], string> = {
  delay: 'Delay',
  route_deviation: 'Route deviation',
  maintenance: 'Maintenance',
  health: 'Vehicle health',
  fuel: 'Fuel',
};

function healthBucket(score: number): 'healthy' | 'watch' | 'critical' {
  if (score >= 85) return 'healthy';
  if (score >= 70) return 'watch';
  return 'critical';
}

export default function DashboardPage() {
  const { vehicles, alerts, recentEvents, counts, status } = useFleet();

  const health = useMemo(() => {
    const buckets = { healthy: 0, watch: 0, critical: 0 };
    for (const v of vehicles) buckets[healthBucket(v.healthScore)] += 1;
    const avg = vehicles.length
      ? Math.round(vehicles.reduce((s, v) => s + v.healthScore, 0) / vehicles.length)
      : 0;
    return { ...buckets, averageScore: avg };
  }, [vehicles]);

  const openAlerts = alerts.filter((a) => !a.acknowledged);
  const criticalAlerts = openAlerts.filter((a) => a.severity === 'critical');

  const delayTrend = useMemo(() => {
    // Derive an indicative 12-hour pattern from current delay composition.
    const base = counts.delayed;
    return Array.from({ length: 12 }, (_, i) => {
      const hour = new Date(Date.now() - (11 - i) * 3600_000);
      const wave = Math.sin((i / 11) * Math.PI) * (base + 1);
      return {
        hour: hour.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        delayed: Math.max(0, Math.round(wave)),
        onTime: Math.max(0, counts.total - Math.max(0, Math.round(wave)) - counts.offline),
      };
    });
  }, [counts.total, counts.delayed, counts.offline]);

  return (
    <div>
      <PageHeader
        title="Fleet Dashboard"
        subtitle="Live operational picture across the fleet"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={Truck} label="Total vehicles" value={counts.total} sublabel="Registered in fleet" tone="blue" />
        <StatCard icon={Activity} label="Active" value={counts.active} sublabel="Moving right now" tone="green" />
        <StatCard icon={PauseCircle} label="Idle" value={counts.idle} sublabel="Stationary, engine on" tone="slate" />
        <StatCard icon={AlertTriangle} label="Delayed" value={counts.delayed} sublabel="Behind schedule" tone="red" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mt-4">
        <Panel title="Vehicle health summary" subtitle={`Average health score ${health.averageScore}/100`} className="xl:col-span-1">
          {vehicles.length > 0 ? (
            <HealthDonut healthy={health.healthy} watch={health.watch} critical={health.critical} />
          ) : (
            <p className="text-sm text-slate-500">No vehicles loaded.</p>
          )}
          <ul className="mt-2 space-y-1 text-xs text-slate-600">
            <li className="flex justify-between"><span>Healthy (85-100)</span><span className="font-semibold text-emerald-700">{health.healthy}</span></li>
            <li className="flex justify-between"><span>Watch (70-84)</span><span className="font-semibold text-amber-700">{health.watch}</span></li>
            <li className="flex justify-between"><span>Critical (below 70)</span><span className="font-semibold text-rose-700">{health.critical}</span></li>
          </ul>
        </Panel>

        <Panel
          title="Live alerts"
          subtitle={`${openAlerts.length} open, ${criticalAlerts.length} critical`}
          className="xl:col-span-2"
          actions={<Link to="/alerts" className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center">All alerts <ChevronRight size={14} /></Link>}
        >
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {openAlerts.slice(0, 6).map((a) => (
              <AlertRow key={a.id} alert={a} />
            ))}
            {openAlerts.length === 0 && (
              <p className="text-sm text-slate-500 py-4 text-center">No open alerts. Fleet is running clean.</p>
            )}
          </div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mt-4">
        <Panel title="Delay trend (last 12 hours)" subtitle="Indicative pattern derived from current fleet state">
          <DelayTrendChart data={delayTrend} />
        </Panel>

        <Panel
          title="Live activity feed"
          subtitle={`${status.isLive ? 'Streaming' : 'Waiting'} - ${status.eventsReceived} events received this session`}
        >
          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
            {recentEvents.slice(0, 12).map((e) => {
              const v = vehicles.find((x) => x.id === e.vehicle_id);
              return (
                <div key={`${e.id}-${e.recorded_at}`} className="flex items-center gap-2 text-xs py-1.5 border-b border-slate-50 last:border-0">
                  <span className={`w-1.5 h-1.5 rounded-full ${e.speed_kph > 0 ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  <span className="font-medium text-slate-700">{v?.code ?? 'Vehicle'}</span>
                  <span className="text-slate-500 truncate">{v?.driverName}</span>
                  <span className="ml-auto tabular-nums text-slate-400">{formatTime(e.recorded_at)}</span>
                </div>
              );
            })}
            {recentEvents.length === 0 && (
              <p className="text-sm text-slate-500 py-4 text-center">Waiting for the first telemetry event...</p>
            )}
          </div>
        </Panel>
      </div>

      <Panel title="Fleet roster" subtitle="Click a row to open live tracking" className="mt-4">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b border-slate-100">
                <th className="pb-2 pr-4">Vehicle</th>
                <th className="pb-2 pr-4">Driver</th>
                <th className="pb-2 pr-4">Status</th>
                <th className="pb-2 pr-4">Health</th>
                <th className="pb-2 pr-4">Fuel</th>
                <th className="pb-2 pr-4">Updated</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {vehicles.map((v) => (
                <tr key={v.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
                  <td className="py-2.5 pr-4 font-medium text-slate-800 whitespace-nowrap">{v.code}</td>
                  <td className="py-2.5 pr-4 text-slate-600 whitespace-nowrap">{v.driverName}</td>
                  <td className="py-2.5 pr-4"><Badge tone={statusTone[v.status]}>{v.status}</Badge></td>
                  <td className="py-2.5 pr-4">
                    <span className={`inline-flex items-center gap-1 font-medium ${v.healthScore >= 85 ? 'text-emerald-700' : v.healthScore >= 70 ? 'text-amber-700' : 'text-rose-700'}`}>
                      {v.healthScore >= 85 ? <SignalHigh size={14} /> : <SignalLow size={14} />}
                      {v.healthScore}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 tabular-nums text-slate-600">{v.fuelLevelPct.toFixed(0)}%</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-400">{relativeTime(v.updatedAt)}</td>
                  <td className="py-2.5 text-right">
                    <Link to={`/tracking?vehicle=${encodeURIComponent(v.code)}`} className="text-blue-600 hover:text-blue-700 inline-flex items-center text-xs font-medium">
                      Track <ChevronRight size={14} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

function AlertRow({ alert }: { alert: Alert }) {
  return (
    <div className="flex items-start gap-2 rounded-lg ring-1 ring-slate-100 px-3 py-2">
      <Bell size={14} className="mt-0.5 text-slate-400 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-semibold text-slate-800">{alert.title}</span>
          <Badge tone={severityTone[alert.severity]}>{alert.severity}</Badge>
          <Badge tone="slate">{alertTypeLabel[alert.type]}</Badge>
        </div>
        <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{alert.message}</p>
      </div>
      <span className="text-[10px] text-slate-400 whitespace-nowrap">{relativeTime(alert.createdAt)}</span>
    </div>
  );
}
