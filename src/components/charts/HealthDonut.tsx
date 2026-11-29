import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

interface HealthDonutProps {
  healthy: number;
  watch: number;
  critical: number;
}

const COLORS = { healthy: '#059669', watch: '#D97706', critical: '#E11D48' };

export default function HealthDonut({ healthy, watch, critical }: HealthDonutProps) {
  const data = [
    { name: 'Healthy', value: healthy },
    { name: 'Watch', value: watch },
    { name: 'Critical', value: critical },
  ].filter((d) => d.value > 0);

  return (
    <ResponsiveContainer width="100%" height={240}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={3}
          strokeWidth={2}
        >
          {data.map((d) => (
            <Cell key={d.name} fill={COLORS[d.name.toLowerCase() as keyof typeof COLORS]} />
          ))}
        </Pie>
        <Tooltip contentStyle={{ borderRadius: 8, borderColor: '#E2E8F0', fontSize: 12 }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
      </PieChart>
    </ResponsiveContainer>
  );
}
