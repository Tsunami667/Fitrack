import { Dumbbell, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExerciseCard } from '../components/ExerciseCard'
import { ExercisePicker } from '../components/ExercisePicker'
import { Button, Empty, Stat } from '../components/ui'
import { formatClock, formatVolume } from '../lib/format'
import { useExerciseMap, useNow, usePreviousSets } from '../lib/hooks'
import { isWorkingSet, setVolume } from '../lib/stats'
import { useWorkout } from '../store/workout'

export default function WorkoutPage() {
  const nav = useNavigate()
  const s = useWorkout()
  const a = s.active
  const exercises = useExerciseMap()
  const previous = usePreviousSets(a?.exercises.map((we) => we.exerciseId) ?? [])
  const now = useNow()
  const [picker, setPicker] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => { if (!a && !saving) nav('/', { replace: true }) }, [a, saving, nav])
  if (!a) return null

  const doneSets = a.exercises.flatMap((we) => we.sets).filter((x) => x.done)
  const volume = doneSets.filter(isWorkingSet).reduce((acc, x) => acc + setVolume(x), 0)

  const finish = async () => {
    if (!doneSets.length) {
      if (confirm("Aucune série validée. Abandonner la séance ?")) s.discard()
      return
    }
    const pending = a.exercises.flatMap((we) => we.sets).filter((x) => !x.done).length
    if (pending && !confirm(`${pending} série${pending > 1 ? 's' : ''} non validée${pending > 1 ? 's' : ''} sera${pending > 1 ? 'ont' : ''} ignorée${pending > 1 ? 's' : ''}. Terminer ?`)) return
    setSaving(true)
    const w = await s.finish()
    if (w) nav(`/history/${w.id}`, { replace: true, state: { justFinished: true } })
  }

  return (
    <>
      <header className="sticky top-0 z-20 bg-bg/90 backdrop-blur pt-safe border-b border-line/50">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={() => nav('/')} className="text-sm text-muted">Réduire</button>
          <div className="flex-1 text-center font-semibold tabular-nums">{formatClock((now - a.startedAt) / 1000)}</div>
          <Button className="py-1.5 px-4 bg-success hover:bg-success/90" onClick={finish} disabled={saving}>Terminer</Button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <input
          value={a.name} onChange={(e) => s.rename(e.target.value)}
          className="w-full text-xl font-bold bg-transparent outline-none border-b border-transparent focus:border-line pb-1"
        />
        <div className="flex gap-6">
          <Stat label="Durée" value={formatClock((now - a.startedAt) / 1000)} />
          <Stat label="Volume" value={formatVolume(volume)} />
          <Stat label="Séries" value={doneSets.length} />
        </div>

        {a.exercises.length === 0 && (
          <Empty icon={<Dumbbell size={22} />} title="C'est parti">Ajoute ton premier exercice pour commencer.</Empty>
        )}

        {a.exercises.map((we, i) => (
          <ExerciseCard
            key={we.id} we={we} exercise={exercises.get(we.exerciseId)} previous={previous.get(we.exerciseId)}
            mode="live" isFirst={i === 0} isLast={i === a.exercises.length - 1}
            h={{
              onUpdateSet: (id, p) => s.updateSet(we.id, id, p),
              onRemoveSet: (id) => s.removeSet(we.id, id),
              onAddSet: () => s.addSet(we.id),
              onToggleSet: (id) => s.toggleSet(we.id, id),
              onUpdate: (p) => s.updateExercise(we.id, p),
              onRemove: () => confirm('Retirer cet exercice ?') && s.removeExercise(we.id),
              onMove: (d) => s.moveExercise(we.id, d),
            }}
          />
        ))}

        <Button variant="secondary" className="w-full" onClick={() => setPicker(true)}>
          <Plus size={18} /> Ajouter un exercice
        </Button>

        <textarea
          value={a.notes ?? ''} onChange={(e) => s.setNotes(e.target.value)} rows={2}
          placeholder="Notes sur la séance…" className="w-full bg-surface rounded-xl px-3 py-2 outline-none text-sm resize-none"
        />

        <Button variant="danger" className="w-full" onClick={() => confirm('Abandonner la séance ? Rien ne sera enregistré.') && s.discard()}>
          Abandonner la séance
        </Button>
      </div>

      <ExercisePicker open={picker} onClose={() => setPicker(false)} onPick={s.addExercises} />
    </>
  )
}
