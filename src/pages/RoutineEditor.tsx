import { useLiveQuery } from 'dexie-react-hooks'
import { Play, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ExerciseCard } from '../components/ExerciseCard'
import { ExercisePicker } from '../components/ExercisePicker'
import { Button, PageHeader } from '../components/ui'
import { db } from '../db/db'
import type { Routine, WorkoutExercise } from '../db/types'
import { uid } from '../lib/format'
import { useExerciseMap } from '../lib/hooks'
import { useSettings } from '../store/settings'
import { newSet, useWorkout } from '../store/workout'

export default function RoutineEditor() {
  const { id } = useParams()
  const nav = useNavigate()
  const isNew = !id
  const stored = useLiveQuery(async () => (id ? (await db.routines.get(id)) ?? null : undefined), [id])
  const exercises = useExerciseMap()
  const defaultRest = useSettings((s) => s.defaultRestSec)
  const [name, setName] = useState('')
  const [list, setList] = useState<WorkoutExercise[]>([])
  const [loaded, setLoaded] = useState(isNew)
  const [picker, setPicker] = useState(false)

  useEffect(() => {
    if (stored && !loaded) { setName(stored.name); setList(stored.exercises); setLoaded(true) }
  }, [stored, loaded])

  const mapEx = (weId: string, fn: (we: WorkoutExercise) => WorkoutExercise) =>
    setList((l) => l.map((we) => (we.id === weId ? fn(we) : we)))

  const save = async (): Promise<Routine | null> => {
    if (!name.trim()) { alert('Donne un nom à ta routine.'); return null }
    const now = Date.now()
    const r: Routine = { id: id ?? uid(), name: name.trim(), exercises: list, createdAt: stored?.createdAt ?? now, updatedAt: now }
    await db.routines.put(r)
    return r
  }

  const remove = async () => {
    if (!id || !confirm('Supprimer cette routine ?')) return
    await db.routines.delete(id)
    nav('/', { replace: true })
  }

  if (!isNew && stored === null) return <PageHeader title="Routine introuvable" back />

  return (
    <>
      <PageHeader title={isNew ? 'Nouvelle routine' : 'Modifier la routine'} back right={
        <div className="flex items-center">
          {!isNew && <button onClick={remove} className="p-2 text-danger rounded-full hover:bg-surface" aria-label="Supprimer"><Trash2 size={18} /></button>}
          <Button className="py-1.5" onClick={async () => { if (await save()) nav('/', { replace: true }) }}>Enregistrer</Button>
        </div>
      } />
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <input
          value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom (ex. Push A, Jambes…)" autoFocus={isNew}
          className="w-full text-xl font-bold bg-transparent outline-none border-b border-line pb-2"
        />
        <p className="text-xs text-muted">Les charges et reps saisies ici servent d'objectifs pré-remplis au démarrage de la séance.</p>

        {list.map((we, i) => (
          <ExerciseCard
            key={we.id} we={we} exercise={exercises.get(we.exerciseId)} mode="template"
            isFirst={i === 0} isLast={i === list.length - 1}
            h={{
              onUpdateSet: (sid, p) => mapEx(we.id, (x) => ({ ...x, sets: x.sets.map((s) => (s.id === sid ? { ...s, ...p } : s)) })),
              onRemoveSet: (sid) => mapEx(we.id, (x) => ({ ...x, sets: x.sets.filter((s) => s.id !== sid) })),
              onAddSet: () => mapEx(we.id, (x) => ({ ...x, sets: [...x.sets, newSet(x.sets[x.sets.length - 1])] })),
              onUpdate: (p) => mapEx(we.id, (x) => ({ ...x, ...p })),
              onRemove: () => setList((l) => l.filter((x) => x.id !== we.id)),
              onMove: (d) => setList((l) => {
                const j = i + d
                if (j < 0 || j >= l.length) return l
                const c = [...l]; [c[i], c[j]] = [c[j], c[i]]; return c
              }),
            }}
          />
        ))}

        <Button variant="secondary" className="w-full" onClick={() => setPicker(true)}><Plus size={18} />Ajouter un exercice</Button>

        {list.length > 0 && (
          <Button className="w-full" onClick={async () => {
            if (useWorkout.getState().active) return alert("Une séance est déjà en cours.")
            const r = await save()
            if (!r) return
            useWorkout.getState().start(r)
            nav('/workout', { replace: true })
          }}>
            <Play size={16} />Enregistrer et démarrer
          </Button>
        )}
      </div>
      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={(ids) =>
        setList((l) => [...l, ...ids.map((exerciseId) => ({ id: uid(), exerciseId, restSec: defaultRest, sets: [newSet(), newSet(), newSet()] }))])
      } />
    </>
  )
}
