import { Clock, Dumbbell, Trophy, Weight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Exercise, Workout } from '../db/types'
import { formatDuration, formatTime, formatVolume, relativeDay } from '../lib/format'
import { isWorkingSet, workoutVolume } from '../lib/stats'
import { describeSet } from './ExerciseCard'

export function WorkoutCard({ w, exercises, prCount }: { w: Workout; exercises: Map<string, Exercise>; prCount?: number }) {
  const vol = workoutVolume(w)
  return (
    <Link to={`/history/${w.id}`} className="block bg-surface rounded-2xl border border-line/60 p-4 hover:border-line">
      <div className="flex items-baseline justify-between gap-2">
        <div className="font-semibold truncate">{w.name}</div>
        <div className="text-xs text-muted shrink-0">{relativeDay(w.startedAt)} · {formatTime(w.startedAt)}</div>
      </div>
      <div className="flex gap-4 text-sm text-muted mt-1.5">
        <span className="flex items-center gap-1"><Clock size={14} />{formatDuration((w.endedAt - w.startedAt) / 1000)}</span>
        {vol > 0 && <span className="flex items-center gap-1"><Weight size={14} />{formatVolume(vol)}</span>}
        {!!prCount && <span className="flex items-center gap-1 text-warn"><Trophy size={14} />{prCount} record{prCount > 1 ? 's' : ''}</span>}
      </div>
      <ul className="mt-3 space-y-1 text-sm">
        {w.exercises.slice(0, 5).map((we) => {
          const ex = exercises.get(we.exerciseId)
          const sets = we.sets.filter(isWorkingSet)
          const best = sets.reduce((a, s) => ((s.weight ?? 0) * (s.reps ?? 1) > (a ? (a.weight ?? 0) * (a.reps ?? 1) : -1) ? s : a), sets[0])
          return (
            <li key={we.id} className="flex justify-between gap-2">
              <span className="truncate flex items-center gap-1.5"><Dumbbell size={13} className="text-muted shrink-0" />{we.sets.length} × {ex?.name ?? '?'}</span>
              <span className="text-muted shrink-0">{describeSet(best, ex?.type ?? 'weight_reps')}</span>
            </li>
          )
        })}
        {w.exercises.length > 5 && <li className="text-muted text-xs">+ {w.exercises.length - 5} autres exercices</li>}
      </ul>
    </Link>
  )
}
