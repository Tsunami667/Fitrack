import { Dumbbell, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ExerciseCard } from '../components/ExerciseCard'
import { ExercisePicker } from '../components/ExercisePicker'
import { Button, Empty, Stat } from '../components/ui'
import { formatClock, formatVolume } from '../lib/format'
import { useExerciseMap, useNow, usePersonalBests, usePreviousSets } from '../lib/hooks'
import { isWorkingSet, liveRecordSetIds, setVolume } from '../lib/stats'
import { supersetInfo } from '../lib/superset'
import { Trophy } from 'lucide-react'
import { useWorkout } from '../store/workout'

export default function WorkoutPage() {
  const nav = useNavigate()
  const s = useWorkout()
  const a = s.active
  const exercises = useExerciseMap()
  const previous = usePreviousSets(a?.exercises.map((we) => we.exerciseId) ?? [])
  const now = useNow()
  const bests = usePersonalBests()
  const [picker, setPicker] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => { if (!a && !saving) nav('/', { replace: true }) }, [a, saving, nav])
  if (!a) return null

  const doneSets = a.exercises.flatMap((we) => we.sets).filter((x) => x.done)
  const ss = supersetInfo(a.exercises)
  const records = new Map(a.exercises.map((we) => [
    we.id,
    liveRecordSetIds(we.sets, exercises.get(we.exerciseId)?.type ?? 'weight_reps', bests.get(we.exerciseId)),
  ]))
  const recordCount = [...records.values()].reduce((n, r) => n + r.size, 0)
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
          {recordCount > 0 && <Stat label="Records" value={<span className="text-warn flex items-center gap-1"><Trophy size={16} />{recordCount}</span>} />}
        </div>

        {a.exercises.length === 0 && (
          <Empty icon={<Dumbbell size={22} />} title="C'est parti">Ajoute ton premier exercice pour commencer.</Empty>
        )}

        {a.exercises.map((we, i) => (
          <div key={we.id} className={ss.get(we.id) && !ss.get(we.id)!.isLast ? '!mb-1' : ''}>
          <ExerciseCard
            we={we} exercise={exercises.get(we.exerciseId)} previous={previous.get(we.exerciseId)}
            mode="live" isFirst={i === 0} isLast={i === a.exercises.length - 1}
            superset={ss.get(we.id)} recordIds={records.get(we.id)}
            h={{
              onLinkNext: () => s.linkSuperset(we.id),
              onUnlink: () => s.unlinkSuperset(we.id),
              onUpdateSet: (id, p) => s.updateSet(we.id, id, p),
              onRemoveSet: (id) => s.removeSet(we.id, id),
              onAddSet: () => s.addSet(we.id),
              onToggleSet: (id) => s.toggleSet(we.id, id),
              onUpdate: (p) => s.updateExercise(we.id, p),
              onRemove: () => confirm('Retirer cet exercice ?') && s.removeExercise(we.id),
              onMove: (d) => s.moveExercise(we.id, d),
            }}
          />
          </div>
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
