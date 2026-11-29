import { Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExerciseForm } from '../components/ExerciseForm'
import { MuscleChips, useFilteredExercises } from '../components/ExercisePicker'
import { PageHeader } from '../components/ui'
import type { MuscleGroup } from '../db/types'
import { EQUIPMENT_LABELS, MUSCLE_LABELS, relativeDay } from '../lib/format'
import { useWorkouts } from '../lib/hooks'

export default function Exercises() {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all')
  const [creating, setCreating] = useState(false)
  const list = useFilteredExercises(query, muscle)
  const workouts = useWorkouts()

  const usage = useMemo(() => {
    const m = new Map<string, { count: number; last: number }>()
    for (const w of workouts ?? []) for (const we of w.exercises) {
      const u = m.get(we.exerciseId) ?? { count: 0, last: 0 }
      u.count++
      u.last = Math.max(u.last, w.startedAt)
      m.set(we.exerciseId, u)
    }
    return m
  }, [workouts])

  return (
    <>
      <PageHeader title="Exercices" right={
        <button onClick={() => setCreating(true)} className="p-2 text-accent rounded-full hover:bg-surface" aria-label="Créer"><Plus size={22} /></button>
      } />
      <div className="max-w-2xl mx-auto">
        <div className="p-4 pb-3">
          <div className="flex items-center gap-2 bg-surface rounded-xl px-3">
            <Search size={18} className="text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Rechercher" className="bg-transparent py-2.5 outline-none flex-1" />
          </div>
        </div>
        <MuscleChips value={muscle} onChange={setMuscle} />
        <ul className="divide-y divide-line/60 mt-2">
          {list.map((e) => {
            const u = usage.get(e.id)
            return (
              <li key={e.id}>
                <Link to={`/exercises/${e.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface">
                  <div className="w-10 h-10 rounded-full bg-surface-2 text-muted flex items-center justify-center text-xs font-bold shrink-0">
                    {e.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate">{e.name}</div>
                    <div className="text-xs text-muted">{MUSCLE_LABELS[e.muscle]} · {EQUIPMENT_LABELS[e.equipment]}{e.custom ? ' · perso' : ''}</div>
                  </div>
                  {u && <div className="text-xs text-muted text-right shrink-0">{u.count}×<br />{relativeDay(u.last)}</div>}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
      <ExerciseForm open={creating} onClose={() => setCreating(false)} initialName={query} />
    </>
  )
}
