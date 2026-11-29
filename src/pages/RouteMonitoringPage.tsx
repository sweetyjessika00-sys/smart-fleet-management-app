import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Clock, MapPin, Route as RouteIcon } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Panel from '@/components/Panel';
import Badge from '@/components/Badge';
import FleetMap from '@/components/FleetMap';
import { supabase } from '@/lib/supabase';
import { useFleet } from '@/lib/condense/FleetProvider';
import { formatTime } from '@/lib/format';
import type { Route, RoutePathPoint } from '@/lib/types';

function minutesLate(route: Route): number {
  const diff = new Date(route.estimatedArrival).getTime() - new Date(route.plannedArrival).getTime();
  return Math.round(diff / 60000);
}

interface RouteMapPoint {
  lat: number;
  lng: number;
  kind: 'plan' | 'actual' | 'vehicle';
}

function parsePath(raw: unknown): RoutePathPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((p) => {
      if (Array.isArray(p) && p.length >= 2) return { lat: p[0] as number, lng: p[1] as number };
      if (typeof p === 'object' && p !== null && 'lat' in p && 'lng' in p) {
        return { lat: (p as RoutePathPoint).lat, lng: (p as RoutePathPoint).lng };
      }
      return null;
    })
    .filter((p): p is RoutePathPoint => p !== null);
}

export default function RouteMonitoringPage() {
  const { vehicles, status } = useFleet();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase.from('routes').select('*').order('name');
      if (cancelled || error || !data) return;
      const mapped: Route[] = data.map((r) => ({
        id: r.id,
        vehicleId: r.vehicle_id,
        name: r.name,
        origin: r.origin,
        destination: r.destination,
        plannedPath: parsePath(r.planned_path),
        actualPath: parsePath(r.actual_path),
        distanceKm: r.distance_km,
        plannedArrival: r.planned_arrival,
        estimatedArrival: r.estimated_arrival,
        deviationKm: r.deviation_km,
        status: r.status,
      }));
      setRoutes(mapped);
      if (mapped.length > 0) setSelectedRouteId((prev) => prev ?? mapped[0].id);
    })();
    return () => { cancelled = true; };
  }, []);

  const selected = routes.find((r) => r.id === selectedRouteId) ?? null;
  const selectedVehicle = selected
    ? vehicles.find((v) => v.id === selected.vehicleId) ?? null
    : null;

  const mapPoints = useMemo(() => {
    if (!selected) return [];
    const pts: RouteMapPoint[] = [
      ...selected.plannedPath.map((p) => ({ ...p, kind: 'plan' as const })),
      ...selected.actualPath.map((p) => ({ ...p, kind: 'actual' as const })),
    ];
    if (selectedVehicle && selectedVehicle.latitude && selectedVehicle.longitude) {
      pts.push({ lat: selectedVehicle.latitude, lng: selectedVehicle.longitude, kind: 'vehicle' as const });
    }
    return pts;
  }, [selected, selectedVehicle]);

  const routeMapPoints = mapPoints.map((p: RouteMapPoint, i: number) => ({
    lat: p.lat,
    lng: p.lng,
    label:
      p.kind === 'vehicle'
        ? (selectedVehicle?.code ?? 'Vehicle')
        : `${selected?.origin ?? ''} / ${selected?.destination ?? ''} ${i === 0 ? 'start' : 'wp'}`.trim(),
    tone: p.kind === 'vehicle' ? 'blue' as const : p.kind === 'actual' ? 'green' as const : 'slate' as const,
  }));

  return (
    <div>
      <PageHeader
        title="Route Monitoring"
        subtitle="Planned vs actual routes, deviation detection and arrival estimates"
      />

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <Panel title="Assigned routes" subtitle={`${routes.length} routes in operation`} className="xl:col-span-2">
          <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
            {routes.map((r) => {
              const late = minutesLate(r);
              const v = vehicles.find((x) => x.id === r.vehicleId);
              return (
                <button
                  key={r.id}
                  onClick={() => setSelectedRouteId(r.id)}
                  className={`w-full text-left rounded-lg px-3 py-2.5 ring-1 transition-colors ${
                    selectedRouteId === r.id
                      ? 'bg-blue-50 ring-blue-200'
                      : 'ring-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-slate-800">{r.name}</span>
                    <Badge tone={r.status === 'deviated' ? 'red' : r.status === 'delayed' ? 'amber' : r.status === 'completed' ? 'slate' : 'green'}>
                      {r.status.replace('_', ' ')}
                    </Badge>
                    {late > 5 && (
                      <Badge tone="red" icon={AlertTriangle}>+{late} min</Badge>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                    <MapPin size={11} /> {r.origin} → {r.destination} · {v?.code ?? 'unassigned'}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
                    <Clock size={11} /> ETA {formatTime(r.estimatedArrival)} (planned {formatTime(r.plannedArrival)}) · {r.distanceKm.toFixed(1)} km
                  </div>
                </button>
              );
            })}
            {routes.length === 0 && <p className="text-sm text-slate-500">No routes configured.</p>}
          </div>
        </Panel>

        <div className="xl:col-span-3 space-y-4">
          {selected && (
            <Panel
              title={`Route detail - ${selected.name}`}
              subtitle={`${selected.origin} to ${selected.destination}`}
              actions={
                <div className="flex gap-2">
                  {selected.deviationKm > 2 && (
                    <Badge tone="red" icon={AlertTriangle}>Deviation {selected.deviationKm.toFixed(1)} km</Badge>
                  )}
                  <Badge tone={minutesLate(selected) > 5 ? 'amber' : 'green'} icon={Clock}>
                    {minutesLate(selected) > 0 ? `+${minutesLate(selected)} min` : 'On time'}
                  </Badge>
                </div>
              }
            >
              <div className="h-[300px]">
                <FleetMap points={routeMapPoints} selected={selectedVehicle?.code ?? null} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
                <div><p className="text-slate-500">Planned arrival</p><p className="font-semibold text-slate-800">{formatTime(selected.plannedArrival)}</p></div>
                <div><p className="text-slate-500">Estimated arrival</p><p className="font-semibold text-slate-800">{formatTime(selected.estimatedArrival)}</p></div>
                <div><p className="text-slate-500">Distance</p><p className="font-semibold text-slate-800">{selected.distanceKm.toFixed(1)} km</p></div>
                <div><p className="text-slate-500">Deviation</p><p className="font-semibold text-slate-800">{selected.deviationKm.toFixed(1)} km</p></div>
              </div>
            </Panel>
          )}

          <Panel title="Delay notifications" subtitle="Routes running behind their planned schedule">
            <div className="space-y-2">
              {routes
                .filter((r) => minutesLate(r) > 5 || r.status === 'deviated')
                .map((r) => (
                  <div key={r.id} className="flex items-start gap-2 rounded-lg ring-1 ring-rose-100 bg-rose-50/50 px-3 py-2 text-xs">
                    <RouteIcon size={14} className="mt-0.5 text-rose-600 shrink-0" />
                    <div>
                      <p className="font-medium text-rose-800">
                        {r.name} - {vehicles.find((v) => v.id === r.vehicleId)?.code}
                      </p>
                      <p className="text-rose-700 mt-0.5">
                        {r.status === 'deviated'
                          ? `Route deviated by ${r.deviationKm.toFixed(1)} km. Dispatch notified.`
                          : `Running ${minutesLate(r)} minutes late. New ETA ${formatTime(r.estimatedArrival)}.`}
                      </p>
                    </div>
                  </div>
                ))}
              {routes.filter((r) => minutesLate(r) > 5 || r.status === 'deviated').length === 0 && (
                <p className="text-sm text-slate-500">All routes are within tolerance.</p>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-500">Data source: {status.sourceName}. {status.detail}</p>
    </div>
  );
}
