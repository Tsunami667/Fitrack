import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { Workout } from '../db/types'

const DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const monthFmt = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })
export const dayKey = (ts: number) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}` }

export function Calendar({ workouts, selected, onSelect }: {
  workouts: Workout[]; selected: string | null; onSelect: (key: string | null) => void
}) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const w of workouts) m.set(dayKey(w.startedAt), (m.get(dayKey(w.startedAt)) ?? 0) + 1)
    return m
  }, [workouts])

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const offset = (new Date(year, month, 1).getDay() + 6) % 7
  const days = new Date(year, month + 1, 0).getDate()
  const today = dayKey(Date.now())
  const monthCount = workouts.filter((w) => { const d = new Date(w.startedAt); return d.getFullYear() === year && d.getMonth() === month }).length
  const label = monthFmt.format(cursor)

  return (
    <div className="bg-surface rounded-2xl border border-line/60 p-4">
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => setCursor(new Date(year, month - 1, 1))} className="p-1.5 rounded-full hover:bg-surface-2" aria-label="Mois précédent"><ChevronLeft size={20} /></button>
        <div className="text-center">
          <div className="font-semibold">{label.charAt(0).toUpperCase() + label.slice(1)}</div>
          <div className="text-xs text-muted">{monthCount} séance{monthCount > 1 ? 's' : ''}</div>
        </div>
        <button onClick={() => setCursor(new Date(year, month + 1, 1))} className="p-1.5 rounded-full hover:bg-surface-2" aria-label="Mois suivant"><ChevronRight size={20} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {DAYS.map((d, i) => <div key={i} className="text-[11px] text-muted py-1">{d}</div>)}
        {Array.from({ length: offset }, (_, i) => <div key={`e${i}`} />)}
        {Array.from({ length: days }, (_, i) => {
          const key = `${year}-${month}-${i + 1}`
          const n = counts.get(key) ?? 0
          const isSel = selected === key
          return (
            <button
              key={key}
              disabled={!n}
              onClick={() => onSelect(isSel ? null : key)}
              className={`aspect-square rounded-full text-sm flex items-center justify-center relative
                ${n ? 'bg-fg text-bg font-semibold' : 'text-muted'}
                ${isSel ? 'ring-2 ring-offset-2 ring-offset-surface ring-fg' : ''}
                ${key === today && !n ? 'border border-line text-fg' : ''}`}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}
