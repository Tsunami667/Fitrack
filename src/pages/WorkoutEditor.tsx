import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ExerciseListEditor } from '../components/ExerciseListEditor'
import { Button, PageHeader } from '../components/ui'
import { db } from '../db/db'
import type { WorkoutExercise } from '../db/types'
import { parseNum } from '../lib/format'

const toLocalInput = (ts: number) => {
  const d = new Date(ts)
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().slice(0, 16)
}

export default function WorkoutEditor() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const w = useLiveQuery(async () => (await db.workouts.get(id)) ?? null, [id])
  const [name, setName] = useState('')
  const [start, setStart] = useState('')
  const [minutes, setMinutes] = useState('')
  const [notes, setNotes] = useState('')
  const [list, setList] = useState<WorkoutExercise[]>([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    if (!w || loaded) return
    setName(w.name)
    setStart(toLocalInput(w.startedAt))
    setMinutes(String(Math.max(1, Math.round((w.endedAt - w.startedAt) / 60000))))
    setNotes(w.notes ?? '')
    setList(w.exercises)
    setLoaded(true)
  }, [w, loaded])

  if (w === null) return <PageHeader title="Séance introuvable" back />
  if (!w || !loaded) return <PageHeader title="" back />

  const save = async () => {
    const startedAt = new Date(start).getTime()
    const dur = parseNum(minutes)
    if (!Number.isFinite(startedAt)) return alert('Date invalide.')
    if (!dur || dur <= 0) return alert('Durée invalide.')
    const exercises = list
      .map((we) => ({ ...we, sets: we.sets.map((s) => ({ ...s, done: true })) }))
      .filter((we) => we.sets.length > 0)
    if (!exercises.length) return alert('La séance doit contenir au moins une série.')
    await db.workouts.put({
      ...w, name: name.trim() || w.name, startedAt, endedAt: startedAt + dur * 60000, notes: notes.trim() || undefined, exercises,
    })
    nav(-1)
  }

  const field = 'w-full bg-surface rounded-xl px-3 py-2.5 outline-none focus:ring-2 ring-accent'
  return (
    <>
      <PageHeader title="Modifier la séance" back right={<Button className="py-1.5" onClick={save}>Enregistrer</Button>} />
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <input value={name} onChange={(e) => setName(e.target.value)}
          className="w-full text-xl font-bold bg-transparent outline-none border-b border-line pb-2" />
        <div className="grid grid-cols-[1fr_7rem] gap-3">
          <label><span className="text-xs text-muted">Début</span>
            <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className={field} /></label>
          <label><span className="text-xs text-muted">Durée (min)</span>
            <input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/[^0-9]/g, ''))} className={field} /></label>
        </div>
        <ExerciseListEditor list={list} onChange={setList} />
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Notes sur la séance…"
          className="w-full bg-surface rounded-xl px-3 py-2 outline-none text-sm resize-none" />
      </div>
    </>
  )
}
