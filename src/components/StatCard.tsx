import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number | string;
  sublabel?: string;
  tone?: 'blue' | 'green' | 'amber' | 'red' | 'slate';
}

const toneMap = {
  blue: { bg: 'bg-blue-50', ring: 'ring-blue-100', text: 'text-blue-700', iconBg: 'bg-blue-100' },
  green: { bg: 'bg-emerald-50', ring: 'ring-emerald-100', text: 'text-emerald-700', iconBg: 'bg-emerald-100' },
  amber: { bg: 'bg-amber-50', ring: 'ring-amber-100', text: 'text-amber-700', iconBg: 'bg-amber-100' },
  red: { bg: 'bg-rose-50', ring: 'ring-rose-100', text: 'text-rose-700', iconBg: 'bg-rose-100' },
  slate: { bg: 'bg-slate-50', ring: 'ring-slate-100', text: 'text-slate-700', iconBg: 'bg-slate-200' },
} as const;

export default function StatCard({ icon: Icon, label, value, sublabel, tone = 'blue' }: StatCardProps) {
  const t = toneMap[tone];
  return (
    <div className={`${t.bg} ${t.ring} ring-1 rounded-xl p-4 flex items-start gap-3 shadow-sm`}>
      <div className={`${t.iconBg} ${t.text} rounded-lg p-2`}>
        <Icon size={20} strokeWidth={2} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className={`text-2xl font-semibold ${t.text} leading-tight`}>{value}</p>
        {sublabel && <p className="text-xs text-slate-500 mt-0.5 truncate">{sublabel}</p>}
      </div>
    </div>
  );
}
