import { useLiveQuery } from 'dexie-react-hooks'
import { Copy, Play, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ExerciseListEditor } from '../components/ExerciseListEditor'
import { Button, PageHeader } from '../components/ui'
import { db } from '../db/db'
import type { Routine, WorkoutExercise } from '../db/types'
import { uid } from '../lib/format'
import { cloneExercises, useWorkout } from '../store/workout'

export default function RoutineEditor() {
  const { id } = useParams()
  const nav = useNavigate()
  const isNew = !id
  const stored = useLiveQuery(async () => (id ? (await db.routines.get(id)) ?? null : undefined), [id])
  const [name, setName] = useState('')
  const [list, setList] = useState<WorkoutExercise[]>([])
  // Id de la routine chargée dans le formulaire : recharge quand on navigue vers une autre (ex. après duplication).
  const [loadedId, setLoadedId] = useState<string | null>(null)

  useEffect(() => {
    if (stored && stored.id === id && stored.id !== loadedId) {
      setName(stored.name); setList(stored.exercises); setLoadedId(stored.id)
    }
  }, [stored, id, loadedId])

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

  const duplicate = async () => {
    const r = await save()
    if (!r) return
    const now = Date.now()
    const copy: Routine = { id: uid(), name: `${r.name} (copie)`, exercises: cloneExercises(r.exercises), createdAt: now, updatedAt: now }
    await db.routines.add(copy)
    nav(`/routines/${copy.id}`, { replace: true })
  }

  if (!isNew && stored === null) return <PageHeader title="Routine introuvable" back />

  return (
    <>
      <PageHeader title={isNew ? 'Nouvelle routine' : 'Modifier la routine'} back right={
        <div className="flex items-center">
          {!isNew && <button onClick={duplicate} className="p-2 rounded-full hover:bg-surface" aria-label="Dupliquer"><Copy size={18} /></button>}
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

        <ExerciseListEditor list={list} onChange={setList} initialSets={3} />

        {list.length > 0 && (
          <Button className="w-full" onClick={async () => {
            if (useWorkout.getState().active) return alert('Une séance est déjà en cours.')
            const r = await save()
            if (!r) return
            useWorkout.getState().start(r)
            nav('/workout', { replace: true })
          }}>
            <Play size={16} />Enregistrer et démarrer
          </Button>
        )}
      </div>
    </>
  )
}
