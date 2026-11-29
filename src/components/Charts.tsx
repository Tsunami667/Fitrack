import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { useThemeColors } from '../lib/hooks'

function useChartStyle() {
  const c = useThemeColors()
  return {
    c,
    axis: { stroke: c.muted, fontSize: 11, tickLine: false, axisLine: false },
    tooltip: {
      contentStyle: { background: c.card, border: `1px solid ${c.line}`, borderRadius: 12, fontSize: 12 },
      labelStyle: { color: c.muted },
      itemStyle: { color: c.fg },
      cursor: { fill: c.line, fillOpacity: 0.4, stroke: c.line },
    },
  }
}

export interface Point { x: string; y: number }

export function TrendLine({ data, format, name }: { data: Point[]; format: (v: number) => string; name: string }) {
  const { c, axis, tooltip } = useChartStyle()
  return (
    <ResponsiveContainer width="100%" height={200}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={c.line} vertical={false} />
        <XAxis dataKey="x" {...axis} minTickGap={24} />
        <YAxis {...axis} width={48} tickFormatter={format} domain={['auto', 'auto']} />
        <Tooltip {...tooltip} formatter={(v) => [format(Number(v)), name]} />
        <Line type="monotone" dataKey="y" stroke={c.accent} strokeWidth={2.5} dot={{ r: 3, fill: c.accent }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  )
}

export function Bars({ data, format, name }: { data: Point[]; format: (v: number) => string; name: string }) {
  const { c, axis, tooltip } = useChartStyle()
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
        <CartesianGrid stroke={c.line} vertical={false} />
        <XAxis dataKey="x" {...axis} minTickGap={8} />
        <YAxis {...axis} width={48} tickFormatter={format} allowDecimals={false} />
        <Tooltip {...tooltip} formatter={(v) => [format(Number(v)), name]} />
        <Bar dataKey="y" fill={c.accent} radius={[4, 4, 0, 0]} maxBarSize={28} />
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
          className={`flex-1 py-1.5 rounded-lg ${value === o.value ? 'bg-accent text-on-accent' : 'text-muted'}`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export type Range = '3m' | '1y' | 'all'
export const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: '3m', label: '3 mois' }, { value: '1y', label: '1 an' }, { value: 'all', label: 'Tout' },
]
export function inRange(ts: number, range: Range, now = Date.now()): boolean {
  if (range === 'all') return true
  const days = range === '3m' ? 91 : 365
  return ts >= now - days * 86400000
}
