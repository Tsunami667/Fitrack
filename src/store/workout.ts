import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { db } from '../db/db'
import type { Routine, SetEntry, Workout, WorkoutExercise } from '../db/types'
import { defaultWorkoutName, uid } from '../lib/format'
import { useSettings } from './settings'
import { linkWithNext, normalizeSupersets, supersetInfo, unlink } from '../lib/superset'

export interface ActiveWorkout {
  id: string
  name: string
  startedAt: number
  routineId?: string
  notes?: string
  exercises: WorkoutExercise[]
}

interface RestTimer { endsAt: number; total: number }

interface WorkoutState {
  active: ActiveWorkout | null
  rest: RestTimer | null
  start: (routine?: Routine) => void
  rename: (name: string) => void
  setNotes: (notes: string) => void
  addExercises: (exerciseIds: string[]) => void
  removeExercise: (weId: string) => void
  moveExercise: (weId: string, dir: -1 | 1) => void
  linkSuperset: (weId: string) => void
  unlinkSuperset: (weId: string) => void
  updateExercise: (weId: string, patch: Partial<WorkoutExercise>) => void
  addSet: (weId: string) => void
  updateSet: (weId: string, setId: string, patch: Partial<SetEntry>) => void
  removeSet: (weId: string, setId: string) => void
  toggleSet: (weId: string, setId: string) => void
  startRest: (sec: number) => void
  adjustRest: (deltaSec: number) => void
  stopRest: () => void
  finish: () => Promise<Workout | null>
  discard: () => void
}

export const newSet = (from?: Partial<SetEntry>): SetEntry => ({
  id: uid(),
  kind: from?.kind ?? 'normal',
  weight: from?.weight,
  reps: from?.reps,
  durationSec: from?.durationSec,
  distanceKm: from?.distanceKm,
  done: false,
})

export const cloneExercises = (list: WorkoutExercise[]): WorkoutExercise[] =>
  list.map((we) => ({ ...we, id: uid(), sets: we.sets.map((s) => newSet(s)) }))

const mapEx = (a: ActiveWorkout, weId: string, fn: (we: WorkoutExercise) => WorkoutExercise): ActiveWorkout => ({
  ...a,
  exercises: a.exercises.map((we) => (we.id === weId ? fn(we) : we)),
})

export const useWorkout = create<WorkoutState>()(
  persist(
    (set, get) => {
      const patch = (fn: (a: ActiveWorkout) => ActiveWorkout) => {
        const a = get().active
        if (a) set({ active: fn(a) })
      }
      return {
        active: null,
        rest: null,

        start: (routine) => {
          if (get().active) return
          set({
            rest: null,
            active: {
              id: uid(),
              name: routine?.name ?? defaultWorkoutName(),
              startedAt: Date.now(),
              routineId: routine?.id,
              exercises: routine ? cloneExercises(routine.exercises) : [],
            },
          })
        },

        rename: (name) => patch((a) => ({ ...a, name })),
        setNotes: (notes) => patch((a) => ({ ...a, notes })),

        addExercises: (ids) => patch((a) => ({
          ...a,
          exercises: [
            ...a.exercises,
            ...ids.map((exerciseId) => ({
              id: uid(), exerciseId, restSec: useSettings.getState().defaultRestSec, sets: [newSet()],
            })),
          ],
        })),

        removeExercise: (weId) => patch((a) => ({ ...a, exercises: normalizeSupersets(a.exercises.filter((we) => we.id !== weId)) })),
        linkSuperset: (weId) => patch((a) => ({ ...a, exercises: linkWithNext(a.exercises, weId) })),
        unlinkSuperset: (weId) => patch((a) => ({ ...a, exercises: unlink(a.exercises, weId) })),

        moveExercise: (weId, dir) => patch((a) => {
          const i = a.exercises.findIndex((we) => we.id === weId)
          const j = i + dir
          if (i < 0 || j < 0 || j >= a.exercises.length) return a
          const list = [...a.exercises]
          ;[list[i], list[j]] = [list[j], list[i]]
          return { ...a, exercises: normalizeSupersets(list) }
        }),

        updateExercise: (weId, p) => patch((a) => mapEx(a, weId, (we) => ({ ...we, ...p }))),

        addSet: (weId) => patch((a) => mapEx(a, weId, (we) => {
          const last = we.sets[we.sets.length - 1]
          return { ...we, sets: [...we.sets, newSet(last ? { ...last, kind: last.kind === 'warmup' ? 'normal' : last.kind } : undefined)] }
        })),

        updateSet: (weId, setId, p) => patch((a) => mapEx(a, weId, (we) => ({
          ...we, sets: we.sets.map((s) => (s.id === setId ? { ...s, ...p } : s)),
        }))),

        removeSet: (weId, setId) => patch((a) => mapEx(a, weId, (we) => ({
          ...we, sets: we.sets.filter((s) => s.id !== setId),
        }))),

        toggleSet: (weId, setId) => {
          const a = get().active
          if (!a) return
          const we = a.exercises.find((x) => x.id === weId)
          const s = we?.sets.find((x) => x.id === setId)
          if (!we || !s) return
          const done = !s.done
          get().updateSet(weId, setId, { done })
          // Dans un superset, le repos ne démarre qu'après le dernier exercice du groupe.
          const ss = supersetInfo(a.exercises).get(weId)
          if (done && useSettings.getState().autoStartRest && we.restSec > 0 && (!ss || ss.isLast)) get().startRest(we.restSec)
        },

        startRest: (sec) => set({ rest: { endsAt: Date.now() + sec * 1000, total: sec } }),
        adjustRest: (d) => {
          const r = get().rest
          if (!r) return
          const endsAt = r.endsAt + d * 1000
          if (endsAt <= Date.now()) set({ rest: null })
          else set({ rest: { endsAt, total: Math.max(1, r.total + d) } })
        },
        stopRest: () => set({ rest: null }),

        finish: async () => {
          const a = get().active
          if (!a) return null
          // On ne garde que les séries validées, et les exercices qui en ont au moins une.
          const exercises = a.exercises
            .map((we) => ({ ...we, sets: we.sets.filter((s) => s.done) }))
            .filter((we) => we.sets.length > 0)
          const workout: Workout = {
            id: a.id, name: a.name.trim() || defaultWorkoutName(a.startedAt),
            startedAt: a.startedAt, endedAt: Date.now(), exercises,
            notes: a.notes, routineId: a.routineId,
          }
          await db.workouts.put(workout)
          set({ active: null, rest: null })
          return workout
        },

        discard: () => set({ active: null, rest: null }),
      }
    },
    { name: 'fitrack-active-workout' },
  ),
)
