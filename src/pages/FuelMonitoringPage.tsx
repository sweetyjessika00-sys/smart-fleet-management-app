import type { LucideIcon } from "lucide-react";
import { useMemo, useState } from 'react';
import { Fuel, TrendingDown, Wrench } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Panel from '@/components/Panel';
import Badge from '@/components/Badge';
import FuelBarChart from '@/components/charts/FuelBarChart';
import { useFleet } from '@/lib/condense/FleetProvider';
import { computeFuelEfficiency } from '@/lib/format';
import type { Vehicle } from '@/lib/types';

interface VehicleFuelRow {
  vehicle: Vehicle;
  efficiency: number;
  trend: number[];
  status: 'healthy' | 'watch' | 'critical';
}

function classify(efficiency: number, fuelPct: number): VehicleFuelRow['status'] {
  if (fuelPct < 25 || efficiency < 8) return 'critical';
  if (fuelPct < 40 || efficiency < 11) return 'watch';
  return 'healthy';
}

export default function FuelMonitoringPage() {
  const { vehicles, status } = useFleet();
  const [selectedCode, setSelectedCode] = useState<string | null>(null);

  const rows: VehicleFuelRow[] = useMemo(() => {
    return vehicles
      .map((v) => {
        const efficiency = computeFuelEfficiency(v);
        const trend = Array.from({ length: 8 }, (_, i) => {
          const wobble = Math.sin((i / 7) * Math.PI) * 1.4;
          return Number((efficiency - wobble + (Math.random() - 0.5) * 0.6).toFixed(2));
        });
        return { vehicle: v, efficiency, trend, status: classify(efficiency, v.fuelLevelPct) };
      })
      .sort((a, b) => b.efficiency - a.efficiency);
  }, [vehicles]);

  const selected = rows.find((r) => r.vehicle.code === selectedCode) ?? rows[0] ?? null;
  const fleetAvg = rows.length
    ? Number((rows.reduce((s, r) => s + r.efficiency, 0) / rows.length).toFixed(1))
    : 0;

  return (
    <div>
      <PageHeader
        title="Fuel Monitoring"
        subtitle="Consumption, vehicle-wise analytics and efficiency reports"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCardLocal icon={Fuel} label="Fleet avg efficiency" value={`${fleetAvg} km/l`} />
        <StatCardLocal
          icon={TrendingDown}
          label="Vehicles below target"
          value={rows.filter((r) => r.efficiency < 11).length}
        />
        <StatCardLocal
          icon={Wrench}
          label="Low fuel alerts"
          value={rows.filter((r) => r.vehicle.fuelLevelPct < 25).length}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4 mt-4">
        <Panel title="Fuel efficiency by vehicle" subtitle="Estimated km per litre from live telemetry" className="xl:col-span-3">
          <FuelBarChart data={rows.map((r) => ({ name: r.vehicle.code.slice(-4), efficiency: r.efficiency }))} />
        </Panel>

        <Panel title="Vehicle-wise analytics" subtitle="Select a vehicle for its trend" className="xl:col-span-2">
          <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
            {rows.map((r) => (
              <button
                key={r.vehicle.id}
                onClick={() => setSelectedCode(r.vehicle.code)}
                className={`w-full text-left rounded-lg px-3 py-2 ring-1 transition-colors ${
                  selected?.vehicle.id === r.vehicle.id
                    ? 'bg-blue-50 ring-blue-200'
                    : 'ring-slate-100 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-800">{r.vehicle.code}</span>
                  <span className="ml-auto text-xs tabular-nums text-slate-600">{r.efficiency} km/l</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${r.vehicle.fuelLevelPct < 25 ? 'bg-rose-500' : r.vehicle.fuelLevelPct < 40 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${r.vehicle.fuelLevelPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 tabular-nums">{r.vehicle.fuelLevelPct.toFixed(0)}%</span>
                </div>
              </button>
            ))}
          </div>
        </Panel>
      </div>

      {selected && (
        <Panel
          title={`Efficiency report - ${selected.vehicle.code}`}
          subtitle={selected.vehicle.label}
          className="mt-4"
          actions={
            <Badge tone={selected.status === 'healthy' ? 'green' : selected.status === 'watch' ? 'amber' : 'red'}>
              {selected.status === 'healthy' ? 'On target' : selected.status === 'watch' ? 'Watch' : 'Needs attention'}
            </Badge>
          }
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <FuelBarChart
                data={selected.trend.map((v, i) => ({ name: `T-${7 - i}`, efficiency: v }))}
              />
              <p className="text-xs text-slate-500 mt-2">Indicative per-leg efficiency over the recent window.</p>
            </div>
            <div className="text-sm space-y-2">
              <ReportRow label="Current fuel level" value={`${selected.vehicle.fuelLevelPct.toFixed(1)} %`} />
              <ReportRow label="Estimated efficiency" value={`${selected.efficiency} km/l`} />
              <ReportRow label="Odometer" value={`${Math.round(selected.vehicle.odometerKm)} km`} />
              <ReportRow label="Idle status" value={selected.vehicle.status === 'idle' ? 'Idling - excess fuel burn' : 'Moving / off'} />
              <ReportRow
                label="Recommendation"
                value={
                  selected.status === 'critical'
                    ? 'Refuel at the next stop and schedule an efficiency inspection.'
                    : selected.status === 'watch'
                      ? 'Monitor consumption; check tyre pressure and idling time.'
                      : 'No action required.'
                }
              />
            </div>
          </div>
        </Panel>
      )}

      <p className="mt-4 text-xs text-slate-500">
        Data source: {status.sourceName}. {status.detail} Efficiency figures are model estimates from the demo telemetry, not certified fuel readings.
      </p>
    </div>
  );
}

function StatCardLocal({ icon: Icon, label, value }: {
  icon: LucideIcon;
  label: string;
  value: string | number;
}) {
  return (
    <div className="bg-blue-50 ring-1 ring-blue-100 rounded-xl p-4 flex items-center gap-3">
      <div className="bg-blue-100 text-blue-700 rounded-lg p-2"><Icon size={20} /></div>
      <div>
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-semibold text-blue-700">{value}</p>
      </div>
    </div>
  );
}

function ReportRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-slate-50 pb-2 last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium text-slate-800 text-right">{value}</span>
    </div>
  );
}
