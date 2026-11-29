import { useLiveQuery } from 'dexie-react-hooks'
import { Pencil, Trash2, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { RANGE_OPTIONS, Segmented, TrendLine, inRange, type Range } from '../components/Charts'
import { describeSet } from '../components/ExerciseCard'
import { ExerciseForm } from '../components/ExerciseForm'
import { MuscleMap } from '../components/MuscleMap'
import { ExercisePhoto } from '../components/ExercisePhoto'
import { Card, Empty, PageHeader } from '../components/ui'
import { db } from '../db/db'
import { EQUIPMENT_LABELS, MUSCLE_LABELS, formatClock, formatDuration, formatNumber, formatShortDate, formatVolume, relativeDay } from '../lib/format'
import { useWorkouts } from '../lib/hooks'
import { getUnits } from '../lib/units'
import { estimate1RM, exerciseHistory, isWorkingSet, type ExerciseSessionStats } from '../lib/stats'

type Metric = '1rm' | 'weight' | 'volume' | 'reps' | 'distance' | 'duration' | 'pace'

// Les valeurs des courbes sont converties dans l'unité choisie (get) puis formatées (fmt).
const metrics = (): Record<Metric, { label: string; get: (s: ExerciseSessionStats) => number; fmt: (v: number) => string }> => {
  const u = getUnits()
  return {
    '1rm': { label: '1RM estimé', get: (s) => u.w(s.best1RM), fmt: (v) => `${formatNumber(v, 0)}` },
    weight: { label: 'Charge max', get: (s) => u.w(s.maxWeight), fmt: (v) => `${formatNumber(v, 1)}` },
    volume: { label: 'Volume', get: (s) => s.volume, fmt: (v) => formatVolume(v) },
    reps: { label: 'Reps max', get: (s) => s.maxReps, fmt: (v) => `${v}` },
    distance: { label: 'Distance', get: (s) => u.d(s.distanceKm), fmt: (v) => `${formatNumber(v, 1)} ${u.distance}` },
    duration: { label: 'Durée', get: (s) => s.durationSec, fmt: (v) => formatClock(v) },
    pace: { label: 'Allure', get: (s) => (s.pace ? u.pace(s.pace) : 0), fmt: (v) => `${formatClock(v)}/${u.distance}` },
  }
}

export default function ExerciseDetail() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const ex = useLiveQuery(async () => (await db.exercises.get(id)) ?? null, [id])
  const workouts = useWorkouts()
  const [editing, setEditing] = useState(false)
  const type = ex?.type ?? 'weight_reps'
  const metricsFor: Metric[] =
    type === 'weight_reps' ? ['1rm', 'weight', 'volume']
      : type === 'bodyweight_reps' ? ['reps', 'weight']
        : type === 'duration' ? ['duration']
          : ['distance', 'duration', 'pace']
  const [metric, setMetric] = useState<Metric | null>(null)
  const [range, setRange] = useState<Range>('all')
  const m = metric && metricsFor.includes(metric) ? metric : metricsFor[0]

  const hist = useMemo(() => exerciseHistory(workouts ?? [], id), [workouts, id])
  const sessions = useMemo(() =>
    (workouts ?? []).flatMap((w) => w.exercises.filter((we) => we.exerciseId === id).map((we) => ({ w, we }))), [workouts, id])

  /** Meilleure charge réalisée pour chaque nombre de reps (1 à 12). */
  const repMax = useMemo(() => {
    const best = new Map<number, number>()
    for (const { we } of sessions) for (const s of we.sets) {
      if (!isWorkingSet(s) || !s.reps || !s.weight || s.reps > 12) continue
      best.set(s.reps, Math.max(best.get(s.reps) ?? 0, s.weight))
    }
    return [...best.entries()].sort((a, b) => a[0] - b[0])
  }, [sessions])

  const METRICS = metrics()
  const u = getUnits()
  if (ex === undefined) return <PageHeader title="" back />
  if (ex === null) return <PageHeader title="Exercice introuvable" back />

  const max = (f: (s: ExerciseSessionStats) => number) => Math.max(0, ...hist.map(f))
  const records: [string, string][] =
    type === 'weight_reps' ? [
      ['1RM estimé', u.fmtW(max((s) => s.best1RM), 1)],
      ['Charge max', u.fmtW(max((s) => s.maxWeight))],
      ['Meilleur volume', formatVolume(max((s) => s.volume))],
    ] : type === 'bodyweight_reps' ? [
      ['Reps max', `${max((s) => s.maxReps)}`],
      ['Lest max', u.fmtW(max((s) => s.maxWeight))],
      ['Total reps (séance)', `${max((s) => s.totalReps)}`],
    ] : type === 'duration' ? [
      ['Durée max', formatDuration(max((s) => s.durationSec))],
    ] : [
      ['Distance max', u.fmtD(max((s) => s.distanceKm))],
      ['Durée max', formatDuration(max((s) => s.durationSec))],
      ['Meilleure allure', (() => { const p = hist.map((s) => s.pace).filter((x): x is number => !!x); return p.length ? `${formatClock(u.pace(Math.min(...p)))}/${u.distance}` : '—' })()],
    ]

  const remove = async () => {
    if (!confirm(`Supprimer « ${ex.name} » ? L'historique des séances est conservé.`)) return
    await db.exercises.delete(ex.id)
    nav('/exercises', { replace: true })
  }

  return (
    <>
      <PageHeader title={ex.name} back right={ex.custom && (
        <div className="flex">
          <button onClick={() => setEditing(true)} className="p-2 rounded-full hover:bg-surface" aria-label="Modifier"><Pencil size={18} /></button>
          <button onClick={remove} className="p-2 text-danger rounded-full hover:bg-surface" aria-label="Supprimer"><Trash2 size={18} /></button>
        </div>
      )} />
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {/* key : repart d'un état neuf (image, pause) à chaque exercice. */}
        <ExercisePhoto key={ex.id} exerciseId={ex.id} name={ex.name} />
        <Card className="p-4">
          <MuscleMap exercise={ex} />
        </Card>
        <div className="text-sm text-muted">
          {MUSCLE_LABELS[ex.muscle]}{ex.secondary?.length ? ` (+ ${ex.secondary.map((s) => MUSCLE_LABELS[s]).join(', ')})` : ''} · {EQUIPMENT_LABELS[ex.equipment]}
        </div>

        {hist.length === 0 ? (
          <Card><Empty icon={<Trophy size={22} />} title="Pas encore de données">Fais cet exercice dans une séance pour voir ta progression.</Empty></Card>
        ) : (
          <>
            <Card className="p-4 space-y-3">
              {metricsFor.length > 1 && (
                <Segmented value={m} onChange={setMetric} options={metricsFor.map((k) => ({ value: k, label: METRICS[k].label }))} />
              )}
              <Segmented value={range} onChange={setRange} options={RANGE_OPTIONS} />
              <TrendLine
                name={METRICS[m].label} format={METRICS[m].fmt}
                data={hist.filter((s) => inRange(s.date, range)).map((s) => ({ x: formatShortDate(s.date), y: Math.round(METRICS[m].get(s) * 10) / 10 }))}
              />
            </Card>

            <Card className="p-4">
              <div className="font-semibold flex items-center gap-2 mb-3"><Trophy size={18} className="text-warn" />Records</div>
              <div className="grid grid-cols-3 gap-2">
                {records.map(([k, v]) => (
                  <div key={k} className="bg-surface-2 rounded-xl p-3">
                    <div className="text-[11px] text-muted">{k}</div>
                    <div className="font-semibold">{v}</div>
                  </div>
                ))}
              </div>
              {repMax.length > 0 && (
                <>
                  <div className="text-sm font-medium mt-4 mb-2">Meilleure charge par nombre de reps</div>
                  <div className="grid grid-cols-3 gap-x-4 gap-y-1 text-sm">
                    <div className="text-muted text-xs">Reps</div><div className="text-muted text-xs">Charge</div><div className="text-muted text-xs">1RM estimé</div>
                    {repMax.map(([r, w]) => (
                      <div key={r} className="contents">
                        <div>{r}</div><div>{u.fmtW(w)}</div><div className="text-muted">{u.fmtW(estimate1RM(w, r), 1)}</div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Card>

            <section>
              <h2 className="font-semibold mb-2">Historique</h2>
              <div className="space-y-3">
                {sessions.map(({ w, we }) => (
                  <Link key={we.id} to={`/history/${w.id}`} className="block bg-surface rounded-2xl border border-line/60 p-4">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium truncate">{w.name}</span>
                      <span className="text-muted shrink-0">{relativeDay(w.startedAt)}</span>
                    </div>
                    <ul className="mt-2 text-sm text-muted space-y-0.5">
                      {we.sets.map((s, i) => <li key={s.id}>{s.kind === 'warmup' ? 'É' : i + 1}. {describeSet(s, type)}</li>)}
                    </ul>
                  </Link>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
      <ExerciseForm open={editing} onClose={() => setEditing(false)} exercise={ex} />
    </>
  )
}
