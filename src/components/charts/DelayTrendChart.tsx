import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface DelayTrendChartProps {
  data: { hour: string; delayed: number; onTime: number }[];
}

export default function DelayTrendChart({ data }: DelayTrendChartProps) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
        <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748B' }} />
        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
        <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
        <Area type="monotone" dataKey="onTime" name="On time" stackId="1" stroke="#059669" fill="#A7F3D0" />
        <Area type="monotone" dataKey="delayed" name="Delayed" stackId="1" stroke="#E11D48" fill="#FECDD3" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
