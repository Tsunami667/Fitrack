import { useLiveQuery } from 'dexie-react-hooks'
import { Copy, PartyPopper, Pencil, Play, Save, Trash2, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { describeSet } from '../components/ExerciseCard'
import { Button, Card, PageHeader, Stat } from '../components/ui'
import { db } from '../db/db'
import { formatDate, formatDuration, formatTime, formatVolume, uid } from '../lib/format'
import { useExerciseMap, useWorkouts } from '../lib/hooks'
import { detectPRs, estimate1RM, workoutSetCount, workoutVolume, type PersonalRecord } from '../lib/stats'
import { cloneExercises, useWorkout } from '../store/workout'
import { getUnits } from '../lib/units'
import { supersetInfo } from '../lib/superset'

const PR_LABEL: Record<PersonalRecord['kind'], string> = {
  '1RM': '1RM estimé', charge: 'Charge max', reps: 'Reps max', volume: 'Volume', distance: 'Distance', 'durée': 'Durée',
}
const prValue = (p: PersonalRecord) => {
  const u = getUnits()
  return p.kind === 'reps' ? `${p.value} reps`
    : p.kind === 'distance' ? u.fmtD(p.value)
      : p.kind === 'durée' ? formatDuration(p.value)
        : p.kind === 'volume' ? formatVolume(p.value) : u.fmtW(p.value, 1)
}

export default function WorkoutDetail() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const justFinished = (useLocation().state as { justFinished?: boolean } | null)?.justFinished
  const w = useLiveQuery(async () => (await db.workouts.get(id)) ?? null, [id])
  const all = useWorkouts() ?? []
  const exercises = useExerciseMap()
  const active = useWorkout((s) => s.active)
  const prs = useMemo(() => (w ? detectPRs(w, all, exercises) : []), [w, all, exercises])

  if (w === undefined) return <PageHeader title="" back />
  if (w === null) return <><PageHeader title="Séance introuvable" back /></>

  const workoutNumber = all.filter((x) => x.startedAt <= w.startedAt).length

  const remove = async () => {
    if (!confirm('Supprimer définitivement cette séance ?')) return
    await db.workouts.delete(w.id)
    nav('/history', { replace: true })
  }
  const saveAsRoutine = async () => {
    const name = prompt('Nom de la routine', w.name)
    if (!name) return
    const now = Date.now()
    const rid = uid()
    await db.routines.add({ id: rid, name, exercises: cloneExercises(w.exercises), createdAt: now, updatedAt: now })
    nav(`/routines/${rid}`)
  }
  const repeat = () => {
    if (active) return alert("Termine ou abandonne d'abord la séance en cours.")
    useWorkout.getState().start({ id: '', name: w.name, exercises: w.exercises, createdAt: 0, updatedAt: 0 })
    nav('/workout')
  }

  return (
    <>
      <PageHeader title={w.name} back right={
        <div className="flex">
        <button onClick={() => nav(`/history/${w.id}/edit`)} className="p-2 rounded-full hover:bg-surface" aria-label="Modifier"><Pencil size={18} /></button>
        <button onClick={remove} className="p-2 text-danger rounded-full hover:bg-surface" aria-label="Supprimer"><Trash2 size={18} /></button>
        </div>
      } />
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {justFinished && (
          <Card className="p-4 text-center border-accent/40 bg-accent/10">
            <PartyPopper className="mx-auto text-accent mb-1" />
            <div className="font-semibold">Bien joué ! Séance n°{workoutNumber} terminée.</div>
            {prs.length > 0 && <div className="text-sm text-warn mt-1">{prs.length} nouveau{prs.length > 1 ? 'x' : ''} record{prs.length > 1 ? 's' : ''} 🎉</div>}
          </Card>
        )}

        <div>
          <div className="text-sm text-muted">{formatDate(w.startedAt)} · {formatTime(w.startedAt)} – {formatTime(w.endedAt)}</div>
          <div className="flex gap-6 mt-3">
            <Stat label="Durée" value={formatDuration((w.endedAt - w.startedAt) / 1000)} />
            <Stat label="Volume" value={formatVolume(workoutVolume(w))} />
            <Stat label="Séries" value={workoutSetCount(w)} />
          </div>
          {w.notes && <p className="mt-3 text-sm bg-surface rounded-xl p-3 whitespace-pre-wrap">{w.notes}</p>}
        </div>

        {prs.length > 0 && (
          <Card className="p-4">
            <div className="font-semibold flex items-center gap-2 mb-2"><Trophy size={18} className="text-warn" />Records personnels</div>
            <ul className="space-y-1.5 text-sm">
              {prs.map((p, i) => (
                <li key={i} className="flex justify-between gap-2">
                  <span className="truncate">{exercises.get(p.exerciseId)?.name} · <span className="text-muted">{PR_LABEL[p.kind]}</span></span>
                  <span className="font-medium text-warn shrink-0">{prValue(p)}</span>
                </li>
              ))}
            </ul>
          </Card>
        )}

        {w.exercises.map((we) => {
          const ss = supersetInfo(w.exercises).get(we.id)
          const ex = exercises.get(we.exerciseId)
          const type = ex?.type ?? 'weight_reps'
          let n = 0
          return (
            <Card key={we.id} className={`p-4 ${ss ? 'border-l-4 border-l-fg/70' : ''} ${ss && !ss.isLast ? '!mb-1' : ''}`}>
              {ss && <div className="text-[11px] uppercase tracking-wide text-muted font-semibold">Superset {ss.label}</div>}
              <Link to={`/exercises/${we.exerciseId}`} className="font-semibold text-fg">{ex?.name ?? 'Exercice supprimé'}</Link>
              {we.notes && <p className="text-sm text-muted mt-1 whitespace-pre-wrap">{we.notes}</p>}
              <ul className="mt-2 space-y-1">
                {we.sets.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 text-sm">
                    <span className={`w-6 text-center font-semibold ${s.kind === 'warmup' ? 'text-warn' : s.kind === 'drop' ? 'text-drop' : s.kind === 'failure' ? 'text-danger' : 'text-muted'}`}>
                      {s.kind === 'warmup' ? 'É' : s.kind === 'drop' ? 'D' : s.kind === 'failure' ? 'X' : ++n}
                    </span>
                    <span className="flex-1">{describeSet(s, type)}</span>
                    {type === 'weight_reps' && s.weight && s.reps && s.kind !== 'warmup' ? (
                      <span className="text-xs text-muted">1RM ≈ {getUnits().fmtW(estimate1RM(s.weight, s.reps), 1)}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Card>
          )
        })}

        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={repeat}><Play size={16} />Refaire</Button>
          <Button variant="secondary" onClick={saveAsRoutine}><Save size={16} />En routine</Button>
        </div>
        <Button variant="ghost" className="w-full" onClick={() => {
          const lines = [`${w.name} — ${formatDate(w.startedAt)}`, `${formatDuration((w.endedAt - w.startedAt) / 1000)} · ${formatVolume(workoutVolume(w))}`, '']
          for (const we of w.exercises) {
            const ex = exercises.get(we.exerciseId)
            lines.push(ex?.name ?? '?', ...we.sets.map((s, i) => `  ${i + 1}. ${describeSet(s, ex?.type ?? 'weight_reps')}`))
          }
          navigator.clipboard?.writeText(lines.join('\n')).then(() => alert('Résumé copié !'))
        }}>
          <Copy size={16} />Copier le résumé
        </Button>
      </div>
    </>
  )
}
