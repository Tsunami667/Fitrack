import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, ClipboardList, Flame, Play, Plus } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { WorkoutCard } from '../components/WorkoutCard'
import { Button, Card, Empty, PageHeader } from '../components/ui'
import { db } from '../db/db'
import type { Routine } from '../db/types'
import { formatDuration, formatVolume } from '../lib/format'
import { useExerciseMap, useWorkouts } from '../lib/hooks'
import { startOfWeek, weekStreak, workoutVolume } from '../lib/stats'
import { useWorkout } from '../store/workout'

export default function HomePage() {
  const nav = useNavigate()
  const active = useWorkout((s) => s.active)
  const start = useWorkout((s) => s.start)
  const workouts = useWorkouts() ?? []
  const exercises = useExerciseMap()
  const routines = useLiveQuery(() => db.routines.orderBy('updatedAt').reverse().toArray(), []) ?? []

  const weekStart = startOfWeek(Date.now())
  const thisWeek = workouts.filter((w) => w.startedAt >= weekStart)
  const streak = weekStreak(workouts)

  const begin = (r?: Routine) => {
    if (active && !confirm('Une séance est déjà en cours. La reprendre ?')) return
    if (!active) start(r)
    nav('/workout')
  }

  return (
    <>
      <PageHeader title="Fitrack" />
      <div className="max-w-2xl mx-auto p-4 space-y-6">
        <Card className="p-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><div className="text-2xl font-bold">{thisWeek.length}</div><div className="text-xs text-muted">séances cette sem.</div></div>
            <div><div className="text-2xl font-bold">{formatVolume(thisWeek.reduce((a, w) => a + workoutVolume(w), 0))}</div><div className="text-xs text-muted">volume</div></div>
            <div><div className="text-2xl font-bold flex items-center justify-center gap-1"><Flame size={20} className="text-warn" />{streak}</div><div className="text-xs text-muted">sem. d'affilée</div></div>
          </div>
          <div className="text-xs text-muted text-center mt-3">
            Temps d'entraînement cette semaine : {formatDuration(thisWeek.reduce((a, w) => a + (w.endedAt - w.startedAt) / 1000, 0))}
          </div>
        </Card>

        <Button className="w-full py-3.5 text-base" onClick={() => begin()}>
          <Play size={18} /> {active ? 'Reprendre la séance' : 'Démarrer une séance vide'}
        </Button>

        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold">Mes routines</h2>
            <Link to="/routines/new" className="text-accent text-sm flex items-center gap-1"><Plus size={16} />Nouvelle</Link>
          </div>
          {routines.length === 0 ? (
            <Card><Empty icon={<ClipboardList size={22} />} title="Aucune routine">
              Crée tes programmes (Push, Pull, Legs…) pour démarrer une séance en un geste.
            </Empty></Card>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {routines.map((r) => (
                <Card key={r.id} className="p-4">
                  <Link to={`/routines/${r.id}`} className="flex items-center justify-between gap-2">
                    <div className="font-semibold truncate">{r.name}</div>
                    <ChevronRight size={18} className="text-muted shrink-0" />
                  </Link>
                  <div className="text-sm text-muted line-clamp-2 mt-1 min-h-[2.5rem]">
                    {r.exercises.map((we) => exercises.get(we.exerciseId)?.name).filter(Boolean).join(', ') || 'Aucun exercice'}
                  </div>
                  <Button variant="secondary" className="w-full mt-3" onClick={() => begin(r)}>
                    <Play size={16} /> Démarrer
                  </Button>
                </Card>
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-semibold">Dernières séances</h2>
            {workouts.length > 0 && <Link to="/history" className="text-accent text-sm">Tout voir</Link>}
          </div>
          {workouts.length === 0 ? (
            <Card><Empty icon={<Play size={22} />} title="Pas encore de séance">Ta première séance apparaîtra ici.</Empty></Card>
          ) : (
            <div className="space-y-3">
              {workouts.slice(0, 3).map((w) => <WorkoutCard key={w.id} w={w} exercises={exercises} />)}
            </div>
          )}
        </section>
      </div>
    </>
  )
}
