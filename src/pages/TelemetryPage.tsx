import type { LucideIcon } from "lucide-react";
import { useMemo, useState } from 'react';
import { Thermometer, Fuel, Gauge, MapPin, Radio } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Panel from '@/components/Panel';
import Badge from '@/components/Badge';
import TelemetryTrendChart from '@/components/charts/TelemetryTrendChart';
import { useFleet } from '@/lib/condense/FleetProvider';
import { formatTime } from '@/lib/format';

export default function TelemetryPage() {
  const { vehicles, recentEvents, status } = useFleet();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeVehicleId = selectedId ?? vehicles[0]?.id ?? null;
  const vehicle = vehicles.find((v) => v.id === activeVehicleId) ?? null;

  const vehicleEvents = useMemo(
    () => recentEvents.filter((e) => e.vehicle_id === activeVehicleId).slice(0, 20).reverse(),
    [recentEvents, activeVehicleId],
  );

  const chartData = vehicleEvents.map((e) => ({
    time: formatTime(e.recorded_at),
    speed: e.speed_kph,
    fuel: e.fuel_level_pct,
    temp: e.engine_temp_c,
  }));

  return (
    <div>
      <PageHeader
        title="Real-Time Telemetry"
        subtitle="Processed vehicle events delivered through the Condense data interface"
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <Panel title="Vehicles" className="lg:col-span-1">
          <div className="space-y-1 max-h-[560px] overflow-y-auto pr-1">
            {vehicles.map((v) => (
              <button
                key={v.id}
                onClick={() => setSelectedId(v.id)}
                className={`w-full text-left rounded-lg px-3 py-2 transition-colors ${
                  activeVehicleId === v.id ? 'bg-blue-50 ring-1 ring-blue-200' : 'hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-slate-800">{v.code}</span>
                  <span className="ml-auto text-xs tabular-nums text-slate-400">{v.speedKph.toFixed(0)} km/h</span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{v.driverName}</div>
              </button>
            ))}
          </div>
        </Panel>

        <div className="lg:col-span-3 space-y-4">
          {vehicle ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <TelemetryStat icon={MapPin} label="Latitude" value={vehicle.latitude?.toFixed(5) ?? '-'} />
                <TelemetryStat icon={MapPin} label="Longitude" value={vehicle.longitude?.toFixed(5) ?? '-'} />
                <TelemetryStat icon={Gauge} label="Speed" value={`${vehicle.speedKph.toFixed(0)} km/h`} />
                <TelemetryStat icon={Fuel} label="Fuel level" value={`${vehicle.fuelLevelPct.toFixed(1)} %`} />
                <TelemetryStat icon={Thermometer} label="Engine temp" value={`${vehicle.engineTempC.toFixed(0)} C`} />
                <TelemetryStat icon={Radio} label="Last event" value={vehicle.updatedAt ? formatTime(vehicle.updatedAt) : '-'} />
              </div>

              <Panel
                title={`Telemetry trend - ${vehicle.code}`}
                subtitle={vehicleEvents.length > 0
                  ? `${vehicleEvents.length} events in the current session window`
                  : 'Collecting events...'}
                actions={<Badge tone={vehicleEvents[vehicleEvents.length - 1]?.source === 'condense' ? 'green' : 'amber'}>
                  {vehicleEvents[vehicleEvents.length - 1]?.source === 'condense' ? 'Condense' : 'Simulated'}
                </Badge>}
              >
                {chartData.length > 1 ? (
                  <TelemetryTrendChart data={chartData} />
                ) : (
                  <p className="text-sm text-slate-500 py-8 text-center">
                    Waiting for more events for this vehicle. The chart fills in as the stream delivers readings.
                  </p>
                )}
              </Panel>
            </>
          ) : (
            <Panel><p className="text-sm text-slate-500">No vehicle selected.</p></Panel>
          )}

          <Panel title="Event log" subtitle={`Newest first - ${status.eventsReceived} events received this session`}>
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-white">
                  <tr className="text-left uppercase tracking-wide text-slate-500 border-b border-slate-100">
                    <th className="pb-2 pr-4">Time</th>
                    <th className="pb-2 pr-4">Vehicle</th>
                    <th className="pb-2 pr-4">Lat</th>
                    <th className="pb-2 pr-4">Lng</th>
                    <th className="pb-2 pr-4">Speed</th>
                    <th className="pb-2 pr-4">Fuel</th>
                    <th className="pb-2 pr-4">Temp</th>
                    <th className="pb-2">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEvents.map((e, idx) => {
                    const v = vehicles.find((x) => x.id === e.vehicle_id);
                    return (
                      <tr key={`${e.id}-${e.recorded_at}-${idx}`} className="border-b border-slate-50 last:border-0">
                        <td className="py-1.5 pr-4 tabular-nums text-slate-600">{formatTime(e.recorded_at)}</td>
                        <td className="py-1.5 pr-4 font-medium text-slate-700">{v?.code ?? '-'}</td>
                        <td className="py-1.5 pr-4 tabular-nums text-slate-600">{e.latitude.toFixed(4)}</td>
                        <td className="py-1.5 pr-4 tabular-nums text-slate-600">{e.longitude.toFixed(4)}</td>
                        <td className="py-1.5 pr-4 tabular-nums text-slate-600">{e.speed_kph.toFixed(0)}</td>
                        <td className="py-1.5 pr-4 tabular-nums text-slate-600">{e.fuel_level_pct.toFixed(0)}%</td>
                        <td className="py-1.5 pr-4 tabular-nums text-slate-600">{e.engine_temp_c.toFixed(0)}C</td>
                        <td className="py-1.5">
                          <Badge tone={e.source === 'condense' ? 'green' : 'amber'}>{e.source}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                  {recentEvents.length === 0 && (
                    <tr><td colSpan={8} className="py-4 text-center text-slate-500">Waiting for telemetry events...</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function TelemetryStat({ icon: Icon, label, value }: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-slate-50 ring-1 ring-slate-100 rounded-xl p-4">
      <div className="flex items-center gap-2 text-slate-500 text-xs font-medium uppercase tracking-wide">
        <Icon size={14} />
        {label}
      </div>
      <p className="text-lg font-semibold text-slate-800 mt-1 tabular-nums">{value}</p>
    </div>
  );
}
