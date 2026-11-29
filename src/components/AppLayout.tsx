import { Menu, Truck } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { useUIStore } from '@/lib/useUIStore';
import { useFleet } from '@/lib/condense/FleetProvider';

export default function AppLayout() {
  const { toggleSidebar } = useUIStore();
  const { status } = useFleet();

  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar />
      <div className="lg:pl-64 flex flex-col min-h-screen">
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200">
          <div className="flex items-center gap-3 px-4 sm:px-6 h-14">
            <button
              onClick={toggleSidebar}
              className="lg:hidden text-slate-600 hover:text-slate-900"
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm">
              <Truck size={16} className="text-blue-600" />
              <span className="font-semibold text-slate-800">Smart Fleet Management System</span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-500">Configure 2026 Hackathon</span>
            </div>
            <div className="ml-auto flex items-center gap-2 text-xs">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ring-1 ${
                  status.mode === 'condense'
                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                    : 'bg-amber-50 text-amber-700 ring-amber-200'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${status.isLive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                {status.mode === 'condense' ? 'Condense live' : 'Simulated demo data'}
              </span>
            </div>
          </div>
        </header>
        <main className="flex-1 px-4 sm:px-6 py-6">
          <Outlet />
        </main>
        <footer className="px-6 py-4 text-xs text-slate-400 border-t border-slate-200">
          Synthetic Vehicle Data → Condense Pipeline → Real-Time Processing → Fleet Dashboard → Alerts &amp; Analytics
        </footer>
      </div>
    </div>
  );
}
