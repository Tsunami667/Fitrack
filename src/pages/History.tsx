import { History as HistoryIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Calendar, dayKey } from '../components/Calendar'
import { Segmented } from '../components/Charts'
import { WorkoutCard } from '../components/WorkoutCard'
import { Empty, PageHeader } from '../components/ui'
import type { Workout } from '../db/types'
import { useExerciseMap, useWorkouts } from '../lib/hooks'
import { detectPRs } from '../lib/stats'

const monthFmt = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })

export default function HistoryPage() {
  const workouts = useWorkouts()
  const exercises = useExerciseMap()
  const [view, setView] = useState<'list' | 'calendar'>('list')
  const [day, setDay] = useState<string | null>(null)

  const groups = useMemo(() => {
    const m = new Map<string, Workout[]>()
    for (const w of workouts ?? []) {
      const k = monthFmt.format(w.startedAt)
      m.set(k, [...(m.get(k) ?? []), w])
    }
    return [...m.entries()]
  }, [workouts])

  const prCounts = useMemo(() => {
    const all = workouts ?? []
    return new Map(all.map((w) => [w.id, detectPRs(w, all, exercises).length]))
  }, [workouts, exercises])

  return (
    <>
      <PageHeader title="Historique" />
      <div className="max-w-2xl mx-auto p-4">
        {workouts && workouts.length > 0 && (
          <div className="mb-4">
            <Segmented value={view} onChange={setView} options={[{ value: 'list', label: 'Liste' }, { value: 'calendar', label: 'Calendrier' }]} />
          </div>
        )}
        {view === 'calendar' && workouts && (
          <div className="space-y-3">
            <Calendar workouts={workouts} selected={day} onSelect={setDay} />
            {day
              ? workouts.filter((w) => dayKey(w.startedAt) === day).map((w) => <WorkoutCard key={w.id} w={w} exercises={exercises} prCount={prCounts.get(w.id)} />)
              : <p className="text-sm text-muted text-center">Touche un jour pour voir ses séances.</p>}
          </div>
        )}
        {workouts && workouts.length === 0 && (
          <Empty icon={<HistoryIcon size={22} />} title="Aucune séance enregistrée">Termine une séance pour la retrouver ici.</Empty>
        )}
        {view === 'list' && groups.map(([month, list]) => (
          <section key={month} className="mb-6">
            <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-2">
              {month} · {list.length} séance{list.length > 1 ? 's' : ''}
            </h2>
            <div className="space-y-3">
              {list.map((w) => <WorkoutCard key={w.id} w={w} exercises={exercises} prCount={prCounts.get(w.id)} />)}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
