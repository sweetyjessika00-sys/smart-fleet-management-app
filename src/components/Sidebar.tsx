import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard, Map, Radio, Route, Fuel, Wrench, BellRing,
  BarChart3, Truck, X,
} from 'lucide-react';
import { useUIStore } from '@/lib/useUIStore';
import { useFleet } from '@/lib/condense/FleetProvider';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/tracking', label: 'Live Tracking', icon: Map },
  { to: '/telemetry', label: 'Telemetry', icon: Radio },
  { to: '/condense', label: 'Condense Pipeline', icon: Radio },
  { to: '/routes', label: 'Route Monitoring', icon: Route },
  { to: '/fuel', label: 'Fuel Monitoring', icon: Fuel },
  { to: '/maintenance', label: 'Maintenance', icon: Wrench },
  { to: '/alerts', label: 'Alerts', icon: BellRing },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

export default function Sidebar() {
  const { sidebarOpen, closeSidebar } = useUIStore();
  const { status, counts } = useFleet();

  return (
    <>
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-slate-800">
          <div className="bg-blue-600 rounded-lg p-1.5">
            <Truck size={18} />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm leading-tight">Smart Fleet</p>
            <p className="text-[10px] text-slate-400 tracking-wide uppercase">Configure 2026</p>
          </div>
          <button
            onClick={closeSidebar}
            className="ml-auto lg:hidden text-slate-400 hover:text-white"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white font-medium'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon size={17} />
              {label}
              {label === 'Alerts' && <SidebarAlertBadge />}
            </NavLink>
          ))}
        </nav>

        <div className="px-4 py-3 border-t border-slate-800 text-[11px] leading-relaxed">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${status.isLive ? 'bg-emerald-400' : 'bg-amber-400'}`}
            />
            <span className="text-slate-300 font-medium">
              {status.isLive ? 'Stream live' : 'Demo mode'}
            </span>
          </div>
          <p className="text-slate-500 mt-1">
            {counts.total} vehicles · {status.eventsReceived} events
          </p>
          <p className="text-slate-600 mt-1">
            {status.isLive ? 'Condense connected' : 'Simulated telemetry (not live)'}
          </p>
        </div>
      </aside>
    </>
  );
}

function SidebarAlertBadge() {
  const { alerts } = useFleet();
  const open = alerts.filter((a) => !a.acknowledged).length;
  if (open === 0) return null;
  return (
    <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-semibold text-white">
      {open}
    </span>
  );
}
