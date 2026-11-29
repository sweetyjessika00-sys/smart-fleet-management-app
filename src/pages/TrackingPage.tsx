import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapPin, Navigation, Gauge, User } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Panel from '@/components/Panel';
import Badge from '@/components/Badge';
import FleetMap from '@/components/FleetMap';
import { useFleet } from '@/lib/condense/FleetProvider';
import { relativeTime } from '@/lib/format';
import type { Vehicle } from '@/lib/types';

const toneFor = (v: Vehicle): 'green' | 'amber' | 'red' | 'slate' | 'blue' => {
  switch (v.status) {
    case 'active': return 'green';
    case 'delayed': return 'red';
    case 'offline': return 'amber';
    default: return 'slate';
  }
};

export default function TrackingPage() {
  const { vehicles, status } = useFleet();
  const [params, setParams] = useSearchParams();
  const selectedCode = params.get('vehicle');

  const points = useMemo(
    () =>
      vehicles
        .filter((v) => v.latitude !== null && v.longitude !== null)
        .map((v) => ({
          lat: v.latitude as number,
          lng: v.longitude as number,
          label: v.code,
          sublabel: v.driverName,
          tone: toneFor(v),
        })),
    [vehicles],
  );

  const selected = vehicles.find((v) => v.code === selectedCode) ?? null;

  return (
    <div>
      <PageHeader
        title="Live Vehicle Tracking"
        subtitle="Simulated positions streamed through the Condense event interface"
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Panel className="xl:col-span-2" title="Fleet map" subtitle="Click a marker or list entry to inspect a vehicle">
          <div className="h-[480px]">
            <FleetMap
              points={points}
              selected={selectedCode}
              onSelect={(label) => setParams({ vehicle: label })}
            />
          </div>
        </Panel>

        <div className="space-y-4">
          {selected ? (
            <Panel title={`Vehicle ${selected.code}`} subtitle={selected.label}>
              <dl className="space-y-3 text-sm">
                <div className="flex items-center gap-2">
                  <User size={15} className="text-slate-400" />
                  <dt className="text-slate-500 w-24">Driver</dt>
                  <dd className="font-medium text-slate-800">{selected.driverName}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <Navigation size={15} className="text-slate-400" />
                  <dt className="text-slate-500 w-24">Route status</dt>
                  <dd><Badge tone={toneFor(selected)}>{selected.status}</Badge></dd>
                </div>
                <div className="flex items-center gap-2">
                  <Gauge size={15} className="text-slate-400" />
                  <dt className="text-slate-500 w-24">Speed</dt>
                  <dd className="tabular-nums text-slate-800">{selected.speedKph.toFixed(0)} km/h</dd>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin size={15} className="text-slate-400" />
                  <dt className="text-slate-500 w-24">Position</dt>
                  <dd className="tabular-nums text-slate-800">
                    {selected.latitude?.toFixed(5)}, {selected.longitude?.toFixed(5)}
                  </dd>
                </div>
                <div className="flex items-center gap-2">
                  <Navigation size={15} className="text-slate-400" />
                  <dt className="text-slate-500 w-24">Last update</dt>
                  <dd className="text-slate-800">{relativeTime(selected.updatedAt)}</dd>
                </div>
              </dl>
            </Panel>
          ) : (
            <Panel title="Vehicle details">
              <p className="text-sm text-slate-500">Select a vehicle on the map or from the list to see driver and route details.</p>
            </Panel>
          )}

          <Panel title="Vehicle list" subtitle={`${vehicles.length} vehicles`}>
            <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
              {vehicles.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setParams({ vehicle: v.code })}
                  className={`w-full text-left rounded-lg px-3 py-2 flex items-center gap-2 transition-colors ${
                    selectedCode === v.code ? 'bg-blue-50 ring-1 ring-blue-200' : 'hover:bg-slate-50'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${
                    v.status === 'active' ? 'bg-emerald-500' : v.status === 'delayed' ? 'bg-rose-500' : v.status === 'offline' ? 'bg-amber-500' : 'bg-slate-300'
                  }`} />
                  <span className="text-sm font-medium text-slate-800">{v.code}</span>
                  <span className="text-xs text-slate-500 truncate">{v.driverName}</span>
                  <span className="ml-auto text-xs tabular-nums text-slate-400">{v.speedKph.toFixed(0)} km/h</span>
                </button>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Data source: {status.sourceName}. {status.detail}
      </p>
    </div>
  );
}
