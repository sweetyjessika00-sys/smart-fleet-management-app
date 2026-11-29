import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface TelemetryTrendChartProps {
  data: { time: string; speed: number; fuel: number; temp: number }[];
}

export default function TelemetryTrendChart({ data }: TelemetryTrendChartProps) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
        <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748B' }} />
        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
        <Tooltip
          contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }}
        />
        <Line type="monotone" dataKey="speed" name="Speed (km/h)" stroke="#2563EB" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="fuel" name="Fuel (%)" stroke="#059669" strokeWidth={2} dot={false} />
        <Line type="monotone" dataKey="temp" name="Engine temp (C)" stroke="#EA580C" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
