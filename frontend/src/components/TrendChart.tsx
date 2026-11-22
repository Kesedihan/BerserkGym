import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { fmtDate } from '@/lib/format';

/** Gráfica de evolución (peso corporal en rojo, fuerza en dorado), estilo del diseño. */
export function TrendChart({ points, color, unit }: { points: { date: string; value: number }[]; color: string; unit: string }) {
  if (points.length < 2) {
    return <div className="grid h-40 place-items-center text-sm text-subtle">Registra al menos dos datos para ver tu evolución.</div>;
  }
  const values = points.map((p) => p.value);
  const pad = Math.max(1, (Math.max(...values) - Math.min(...values)) * 0.15);
  return (
    <div className="h-44 w-full">
      <ResponsiveContainer>
        <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
          <CartesianGrid vertical={false} stroke="#2e2e33" />
          <XAxis
            dataKey="date"
            tickFormatter={(d: string) => fmtDate(d, { day: 'numeric', month: 'short' })}
            tick={{ fill: '#7c7c82', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={28}
          />
          <YAxis
            domain={[Math.floor(Math.min(...values) - pad), Math.ceil(Math.max(...values) + pad)]}
            tick={{ fill: '#7c7c82', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={44}
            tickCount={4}
          />
          <Tooltip
            cursor={{ stroke: '#3a3a40' }}
            contentStyle={{ background: '#1b1b1d', border: '1px solid #2e2e33', borderRadius: 12, fontSize: 12 }}
            labelFormatter={(d: string) => fmtDate(d)}
            formatter={(v: number) => [`${v} ${unit}`, '']}
            separator=""
          />
          <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: '#121212', stroke: color, strokeWidth: 2 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
