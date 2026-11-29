import { useEffect, useRef } from 'react';

/**
 * Lightweight canvas map that plots vehicle positions with a simple
 * road-network backdrop. No external tile service is used, so the map is
 * fully offline and safe to demo without credentials.
 *
 * Positions are real lat/lng coordinates; the component projects them
 * linearly onto the canvas viewport.
 */
interface MapPoint {
  lat: number;
  lng: number;
  label: string;
  sublabel?: string;
  tone: 'green' | 'amber' | 'red' | 'slate' | 'blue';
}

const BOUNDS = { minLat: 12.7, maxLat: 13.3, minLng: 77.35, maxLng: 77.85 };

const toneFill: Record<MapPoint['tone'], string> = {
  green: '#059669',
  amber: '#D97706',
  red: '#E11D48',
  slate: '#64748B',
  blue: '#2563EB',
};

export default function FleetMap({ points, selected, onSelect }: {
  points: MapPoint[];
  selected?: string | null;
  onSelect?: (label: string) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const W = rect.width;
    const H = rect.height;
    const pad = 24;
    const { minLat, maxLat, minLng, maxLng } = BOUNDS;

    const px = (lat: number) =>
      pad + ((lat - minLat) / (maxLat - minLat)) * (H - pad * 2);
    const py = (lng: number) =>
      pad + ((lng - minLng) / (maxLng - minLng)) * (W - pad * 2);

    // Background
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, W, H);

    // Stylised water body and parkland for visual orientation.
    ctx.fillStyle = '#DBEAFE';
    ctx.beginPath();
    ctx.ellipse(W * 0.72, H * 0.28, W * 0.09, H * 0.10, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DCFCE7';
    ctx.beginPath();
    ctx.ellipse(W * 0.22, H * 0.72, W * 0.10, H * 0.09, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Road network lines
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 4; i++) {
      const y = (H / 5) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.3, y - 14, W * 0.6, y + 14, W, y);
      ctx.stroke();
    }
    for (let i = 1; i <= 5; i++) {
      const x = (W / 6) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x - 12, H * 0.3, x + 12, H * 0.6, x, H);
      ctx.stroke();
    }
    // Highlight one arterial route
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(px(13.1), py(77.55));
    ctx.bezierCurveTo(px(12.95), py(77.6), px(12.9), py(77.68), px(12.85), py(77.75));
    ctx.stroke();

    // Points
    for (const pt of points) {
      const x = py(pt.lng);
      const y = px(pt.lat);
      const fill = toneFill[pt.tone];
      const isSel = selected === pt.label;

      // halo pulse for alerts
      if (pt.tone === 'red' || pt.tone === 'amber') {
        ctx.beginPath();
        ctx.arc(x, y, 11, 0, Math.PI * 2);
        ctx.fillStyle = `${fill}22`;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(x, y, isSel ? 8 : 6, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (isSel) {
        ctx.beginPath();
        ctx.arc(x, y, 12, 0, Math.PI * 2);
        ctx.strokeStyle = fill;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Label
      ctx.font = '600 10px system-ui, sans-serif';
      const labelW = ctx.measureText(pt.label).width;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillRect(x + 10, y - 8, labelW + 8, 15);
      ctx.fillStyle = '#334155';
      ctx.fillText(pt.label, x + 14, y + 3);
    }
  }, [points, selected]);

  return (
    <div className="relative w-full h-full">
      <canvas ref={canvasRef} className="w-full h-full rounded-lg" />
      <div className="absolute bottom-2 left-2 bg-white/90 rounded-md px-2 py-1 text-[10px] text-slate-500 ring-1 ring-slate-200">
        Simulated positions - schematic city view, not to scale
      </div>
    </div>
  );
}
