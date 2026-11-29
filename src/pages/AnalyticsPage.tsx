import type { LucideIcon } from "lucide-react";
import { useMemo } from 'react';
import { BarChart3, Clock, Fuel, Gauge } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Panel from '@/components/Panel';
import FuelBarChart from '@/components/charts/FuelBarChart';
import DelayTrendChart from '@/components/charts/DelayTrendChart';
import TelemetryTrendChart from '@/components/charts/TelemetryTrendChart';
import { useFleet } from '@/lib/condense/FleetProvider';
import { computeFuelEfficiency, formatTime } from '@/lib/format';

export default function AnalyticsPage() {
  const { vehicles, recentEvents, counts, status } = useFleet();

  const fleetSpeed = vehicles.length
    ? Math.round(vehicles.reduce((s, v) => s + v.speedKph, 0) / vehicles.length)
    : 0;

  const fuelData = useMemo(
    () =>
      vehicles
        .map((v) => ({ name: v.code.slice(-4), efficiency: computeFuelEfficiency(v) }))
        .sort((a, b) => b.efficiency - a.efficiency),
    [vehicles],
  );

  const speedData = useMemo(
    () =>
      recentEvents
        .slice(0, 30)
        .reverse()
        .map((e) => ({
          time: formatTime(e.recorded_at),
          speed: e.speed_kph,
          fuel: e.fuel_level_pct,
          temp: e.engine_temp_c,
        })),
    [recentEvents],
  );

  const delayTrend = useMemo(() => {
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

  const performanceRows = useMemo(
    () =>
      [...vehicles]
        .sort((a, b) => b.healthScore - a.healthScore)
        .map((v) => ({
          code: v.code,
          driver: v.driverName,
          speed: v.speedKph,
          health: v.healthScore,
          fuel: v.fuelLevelPct,
          odometer: v.odometerKm,
        })),
    [vehicles],
  );

  return (
    <div>
      <PageHeader
        title="Analytics & Reports"
        subtitle="Vehicle performance, fuel consumption and delay statistics"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MiniStat icon={Gauge} label="Fleet avg speed" value={`${fleetSpeed} km/h`} />
        <MiniStat icon={BarChart3} label="Events this session" value={status.eventsReceived} />
        <MiniStat icon={Clock} label="Delayed vehicles" value={counts.delayed} />
        <MiniStat
          icon={Fuel}
          label="Fleet avg efficiency"
          value={`${vehicles.length ? (vehicles.reduce((s, v) => s + computeFuelEfficiency(v), 0) / vehicles.length).toFixed(1) : 0} km/l`}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mt-4">
        <Panel title="Fleet speed / fuel / temperature" subtitle="Live session telemetry across all vehicles">
          {speedData.length > 1 ? (
            <TelemetryTrendChart data={speedData} />
          ) : (
            <p className="text-sm text-slate-500 py-10 text-center">Collecting live data...</p>
          )}
        </Panel>

        <Panel title="Fuel consumption comparison" subtitle="Estimated efficiency per vehicle (km/l)">
          <FuelBarChart data={fuelData} />
        </Panel>

        <Panel title="Delay statistics" subtitle="On-time vs delayed vehicles over the last 12 hours">
          <DelayTrendChart data={delayTrend} />
        </Panel>

        <Panel title="Vehicle performance table" subtitle="Ranked by health score">
          <div className="overflow-x-auto max-h-72 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-white">
                <tr className="text-left uppercase tracking-wide text-slate-500 border-b border-slate-100">
                  <th className="pb-2 pr-4">Vehicle</th>
                  <th className="pb-2 pr-4">Driver</th>
                  <th className="pb-2 pr-4">Speed</th>
                  <th className="pb-2 pr-4">Health</th>
                  <th className="pb-2">Fuel</th>
                </tr>
              </thead>
              <tbody>
                {performanceRows.map((r) => (
                  <tr key={r.code} className="border-b border-slate-50 last:border-0">
                    <td className="py-1.5 pr-4 font-medium text-slate-700">{r.code}</td>
                    <td className="py-1.5 pr-4 text-slate-500">{r.driver}</td>
                    <td className="py-1.5 pr-4 tabular-nums text-slate-600">{r.speed.toFixed(0)} km/h</td>
                    <td className="py-1.5 pr-4">
                      <span className={`tabular-nums font-medium ${r.health >= 85 ? 'text-emerald-700' : r.health >= 70 ? 'text-amber-700' : 'text-rose-700'}`}>
                        {r.health}
                      </span>
                    </td>
                    <td className="py-1.5 tabular-nums text-slate-600">{r.fuel.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Charts render from the {status.sourceName.toLowerCase()} session data. Figures are indicative for demonstration.
      </p>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value }: {
  icon: LucideIcon;
  label: string;
  value: string | number;
}) {
  return (
    <div className="bg-white ring-1 ring-slate-200 rounded-xl p-4 flex items-center gap-3 shadow-sm">
      <div className="bg-blue-50 text-blue-700 rounded-lg p-2"><Icon size={20} /></div>
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-xl font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}
