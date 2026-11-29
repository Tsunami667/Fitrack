import { Plus } from 'lucide-react'
import { useState } from 'react'
import type { WorkoutExercise } from '../db/types'
import { uid } from '../lib/format'
import { useExerciseMap } from '../lib/hooks'
import { linkWithNext, normalizeSupersets, supersetInfo, unlink } from '../lib/superset'
import { useSettings } from '../store/settings'
import { newSet } from '../store/workout'
import { ExerciseCard } from './ExerciseCard'
import { ExercisePicker } from './ExercisePicker'
import { Button } from './ui'

/** Édition d'une liste d'exercices hors séance en cours (routine, séance passée). */
export function ExerciseListEditor({ list, onChange, initialSets = 1 }: {
  list: WorkoutExercise[]
  onChange: (fn: (l: WorkoutExercise[]) => WorkoutExercise[]) => void
  /** Nombre de séries créées à l'ajout d'un exercice. */
  initialSets?: number
}) {
  const exercises = useExerciseMap()
  const defaultRest = useSettings((s) => s.defaultRestSec)
  const [picker, setPicker] = useState(false)
  const ss = supersetInfo(list)
  const mapEx = (weId: string, fn: (we: WorkoutExercise) => WorkoutExercise) =>
    onChange((l) => l.map((we) => (we.id === weId ? fn(we) : we)))

  return (
    <>
      {list.map((we, i) => (
        <div key={we.id} className={ss.get(we.id) && !ss.get(we.id)!.isLast ? '!mb-1' : ''}>
          <ExerciseCard
            we={we} exercise={exercises.get(we.exerciseId)} mode="template"
            isFirst={i === 0} isLast={i === list.length - 1} superset={ss.get(we.id)}
            h={{
              onUpdateSet: (sid, p) => mapEx(we.id, (x) => ({ ...x, sets: x.sets.map((s) => (s.id === sid ? { ...s, ...p } : s)) })),
              onRemoveSet: (sid) => mapEx(we.id, (x) => ({ ...x, sets: x.sets.filter((s) => s.id !== sid) })),
              onAddSet: () => mapEx(we.id, (x) => ({ ...x, sets: [...x.sets, newSet(x.sets[x.sets.length - 1])] })),
              onUpdate: (p) => mapEx(we.id, (x) => ({ ...x, ...p })),
              onRemove: () => onChange((l) => normalizeSupersets(l.filter((x) => x.id !== we.id))),
              onMove: (d) => onChange((l) => {
                const j = i + d
                if (j < 0 || j >= l.length) return l
                const c = [...l]; [c[i], c[j]] = [c[j], c[i]]
                return normalizeSupersets(c)
              }),
              onLinkNext: () => onChange((l) => linkWithNext(l, we.id)),
              onUnlink: () => onChange((l) => unlink(l, we.id)),
            }}
          />
        </div>
      ))}
      <Button variant="secondary" className="w-full" onClick={() => setPicker(true)}><Plus size={18} />Ajouter un exercice</Button>
      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={(ids) =>
        onChange((l) => [...l, ...ids.map((exerciseId) => ({
          id: uid(), exerciseId, restSec: defaultRest, sets: Array.from({ length: initialSets }, () => newSet()),
        }))])
      } />
    </>
  )
}
