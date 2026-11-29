import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const axis = { stroke: '#8b94a7', fontSize: 11, tickLine: false, axisLine: false }
const tooltip = {
  contentStyle: { background: '#1d2330', border: '1px solid #2a3140', borderRadius: 12, fontSize: 12 },
  labelStyle: { color: '#8b94a7' },
  itemStyle: { color: '#e8ecf3' },
  cursor: { fill: 'rgba(255,255,255,0.04)', stroke: '#2a3140' },
}

export interface Point { x: string; y: number }

export function TrendLine({ data, format, name }: { data: Point[]; format: (v: number) => string; name: string }) {
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke="#2a3140" vertical={false} />
        <XAxis dataKey="x" {...axis} minTickGap={24} />
        <YAxis {...axis} width={48} tickFormatter={format} domain={['auto', 'auto']} />
        <Tooltip {...tooltip} formatter={(v) => [format(Number(v)), name]} />
        <Line type="monotone" dataKey="y" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3, fill: '#3b82f6' }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function Bars({ data, format, name }: { data: Point[]; format: (v: number) => string; name: string }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke="#2a3140" vertical={false} />
        <XAxis dataKey="x" {...axis} minTickGap={8} />
        <YAxis {...axis} width={48} tickFormatter={format} allowDecimals={false} />
        <Tooltip {...tooltip} formatter={(v) => [format(Number(v)), name]} />
        <Bar dataKey="y" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={28} />
      </BarChart>
    </ResponsiveContainer>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void
}) {
  return (
    <div className="flex bg-surface-2 rounded-xl p-1 text-sm">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)}
          className={`flex-1 py-1.5 rounded-lg ${value === o.value ? 'bg-accent text-white' : 'text-muted'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
