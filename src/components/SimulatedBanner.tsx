import { Info } from 'lucide-react';

interface SimulatedBannerProps {
  detail: string;
  live: boolean;
}

/**
 * Honest labelling of data provenance. When Condense is not actually
 * connected this banner says so in plain terms on every page.
 */
export default function SimulatedBanner({ detail, live }: SimulatedBannerProps) {
  return (
    <div
      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium ring-1 ${
        live
          ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
          : 'bg-amber-50 text-amber-800 ring-amber-200'
      }`}
    >
      <Info size={14} className="shrink-0" />
      <span className="truncate">
        {live
          ? `Live data: ${detail}`
          : `Simulated data for demonstration: ${detail}`}
      </span>
    </div>
  );
}
