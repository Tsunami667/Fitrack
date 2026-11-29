import type { Exercise, SetEntry, Workout, WorkoutExercise } from '../db/types'

/** 1RM estimé (Epley). Au-delà de 12 reps l'estimation devient peu fiable mais reste indicative. */
export function estimate1RM(weight: number, reps: number): number {
  if (!weight || !reps) return 0
  if (reps === 1) return weight
  return weight * (1 + reps / 30)
}

export const isWorkingSet = (s: SetEntry) => s.done && s.kind !== 'warmup'

export function setVolume(s: SetEntry): number {
  return (s.weight ?? 0) * (s.reps ?? 0)
}

export function workoutVolume(w: Workout): number {
  let v = 0
  for (const ex of w.exercises) for (const s of ex.sets) if (isWorkingSet(s)) v += setVolume(s)
  return v
}

export function workoutSetCount(w: Workout): number {
  return w.exercises.reduce((n, ex) => n + ex.sets.filter((s) => s.done).length, 0)
}

export interface ExerciseSessionStats {
  workoutId: string
  date: number
  best1RM: number
  maxWeight: number
  maxReps: number
  volume: number
  totalReps: number
  bestSet?: SetEntry
  distanceKm: number
  durationSec: number
  /** Allure moyenne en sec/km (cardio). */
  pace?: number
}

export function sessionStats(w: Workout, we: WorkoutExercise): ExerciseSessionStats {
  const st: ExerciseSessionStats = {
    workoutId: w.id, date: w.startedAt, best1RM: 0, maxWeight: 0, maxReps: 0,
    volume: 0, totalReps: 0, distanceKm: 0, durationSec: 0,
  }
  for (const s of we.sets) {
    if (!isWorkingSet(s)) continue
    const w1 = estimate1RM(s.weight ?? 0, s.reps ?? 0)
    if (w1 > st.best1RM) { st.best1RM = w1; st.bestSet = s }
    st.maxWeight = Math.max(st.maxWeight, s.weight ?? 0)
    st.maxReps = Math.max(st.maxReps, s.reps ?? 0)
    st.volume += setVolume(s)
    st.totalReps += s.reps ?? 0
    st.distanceKm += s.distanceKm ?? 0
    st.durationSec += s.durationSec ?? 0
  }
  if (st.distanceKm > 0 && st.durationSec > 0) st.pace = st.durationSec / st.distanceKm
  return st
}

/** Historique chronologique (plus ancien d'abord) d'un exercice. */
export function exerciseHistory(workouts: Workout[], exerciseId: string): ExerciseSessionStats[] {
  const out: ExerciseSessionStats[] = []
  const sorted = [...workouts].sort((a, b) => a.startedAt - b.startedAt)
  for (const w of sorted) {
    for (const we of w.exercises) {
      if (we.exerciseId !== exerciseId) continue
      if (!we.sets.some(isWorkingSet)) continue
      out.push(sessionStats(w, we))
    }
  }
  return out
}

export type PRKind = '1RM' | 'charge' | 'reps' | 'volume' | 'distance' | 'durée'

export interface PersonalRecord {
  exerciseId: string
  kind: PRKind
  value: number
  previous: number
}

/**
 * Records battus par `workout` par rapport à toutes les séances antérieures.
 * Un premier passage sur un exercice n'est pas compté comme record (pas de référence).
 */
export function detectPRs(workout: Workout, allWorkouts: Workout[], exercises: Map<string, Exercise>): PersonalRecord[] {
  const prior = allWorkouts.filter((w) => w.id !== workout.id && w.startedAt < workout.startedAt)
  const prs: PersonalRecord[] = []
  const seen = new Set<string>()
  for (const we of workout.exercises) {
    if (seen.has(we.exerciseId)) continue
    seen.add(we.exerciseId)
    const ex = exercises.get(we.exerciseId)
    const hist = exerciseHistory(prior, we.exerciseId)
    if (!hist.length) continue
    const cur = sessionStats(workout, {
      ...we,
      sets: workout.exercises.filter((x) => x.exerciseId === we.exerciseId).flatMap((x) => x.sets),
    })
    const best = (f: (s: ExerciseSessionStats) => number) => Math.max(0, ...hist.map(f))
    const check = (kind: PRKind, value: number, previous: number) => {
      if (value > 0 && value > previous + 1e-9) prs.push({ exerciseId: we.exerciseId, kind, value, previous })
    }
    const type = ex?.type ?? 'weight_reps'
    if (type === 'weight_reps') {
      check('1RM', cur.best1RM, best((s) => s.best1RM))
      check('charge', cur.maxWeight, best((s) => s.maxWeight))
      check('volume', cur.volume, best((s) => s.volume))
    } else if (type === 'bodyweight_reps') {
      check('reps', cur.maxReps, best((s) => s.maxReps))
      if (cur.maxWeight) check('charge', cur.maxWeight, best((s) => s.maxWeight))
    } else if (type === 'duration') {
      check('durée', cur.durationSec, best((s) => s.durationSec))
    } else {
      check('distance', cur.distanceKm, best((s) => s.distanceKm))
    }
  }
  return prs
}

/** Lundi 00:00 (heure locale) de la semaine contenant ts. */
export function startOfWeek(ts: number): number {
  const d = new Date(ts)
  d.setHours(0, 0, 0, 0)
  const day = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - day)
  return d.getTime()
}

export interface WeekBucket { weekStart: number; workouts: number; volume: number; durationSec: number }

export function weeklyBuckets(workouts: Workout[], weeks: number, now = Date.now()): WeekBucket[] {
  const current = startOfWeek(now)
  const buckets: WeekBucket[] = []
  for (let i = weeks - 1; i >= 0; i--) {
    const d = new Date(current)
    d.setDate(d.getDate() - i * 7)
    buckets.push({ weekStart: d.getTime(), workouts: 0, volume: 0, durationSec: 0 })
  }
  const idx = new Map(buckets.map((b, i) => [b.weekStart, i]))
  for (const w of workouts) {
    const i = idx.get(startOfWeek(w.startedAt))
    if (i === undefined) continue
    buckets[i].workouts++
    buckets[i].volume += workoutVolume(w)
    buckets[i].durationSec += (w.endedAt - w.startedAt) / 1000
  }
  return buckets
}

/** Nombre de semaines consécutives (jusqu'à la semaine en cours incluse) avec au moins une séance. */
export function weekStreak(workouts: Workout[], now = Date.now()): number {
  const weeks = new Set(workouts.map((w) => startOfWeek(w.startedAt)))
  let cursor = startOfWeek(now)
  // La semaine en cours ne casse pas la série si elle est encore vide.
  if (!weeks.has(cursor)) {
    const d = new Date(cursor); d.setDate(d.getDate() - 7); cursor = d.getTime()
  }
  let streak = 0
  while (weeks.has(cursor)) {
    streak++
    const d = new Date(cursor); d.setDate(d.getDate() - 7); cursor = d.getTime()
  }
  return streak
}

/** Séries effectives par groupe musculaire (principal = 1, secondaire = 0,5). */
export function setsPerMuscle(workouts: Workout[], exercises: Map<string, Exercise>): Record<string, number> {
  const out: Record<string, number> = {}
  for (const w of workouts) for (const we of w.exercises) {
    const ex = exercises.get(we.exerciseId)
    if (!ex) continue
    const n = we.sets.filter(isWorkingSet).length
    if (!n) continue
    out[ex.muscle] = (out[ex.muscle] ?? 0) + n
    for (const m of ex.secondary ?? []) out[m] = (out[m] ?? 0) + n * 0.5
  }
  return out
}

export interface PersonalBests {
  best1RM: number
  maxWeight: number
  maxReps: number
  maxDuration: number
  maxDistance: number
}

const emptyBests = (): PersonalBests => ({ best1RM: 0, maxWeight: 0, maxReps: 0, maxDuration: 0, maxDistance: 0 })

/** Meilleures performances par série, toutes séances confondues. Absent = exercice jamais fait. */
export function personalBestsByExercise(workouts: Workout[]): Map<string, PersonalBests> {
  const map = new Map<string, PersonalBests>()
  for (const w of workouts) for (const we of w.exercises) {
    for (const s of we.sets) {
      if (!isWorkingSet(s)) continue
      const b = map.get(we.exerciseId) ?? emptyBests()
      absorbSet(b, s)
      map.set(we.exerciseId, b)
    }
  }
  return map
}

export function absorbSet(b: PersonalBests, s: SetEntry) {
  b.best1RM = Math.max(b.best1RM, estimate1RM(s.weight ?? 0, s.reps ?? 0))
  b.maxWeight = Math.max(b.maxWeight, s.weight ?? 0)
  b.maxReps = Math.max(b.maxReps, s.reps ?? 0)
  b.maxDuration = Math.max(b.maxDuration, s.durationSec ?? 0)
  b.maxDistance = Math.max(b.maxDistance, s.distanceKm ?? 0)
}

/** La série bat-elle un record ? (comparaison stricte avec les meilleures valeurs connues) */
export function isRecordSet(s: SetEntry, type: Exercise['type'], b: PersonalBests): boolean {
  if (!isWorkingSet(s)) return false
  const gt = (v: number | undefined, ref: number) => (v ?? 0) > ref + 1e-9 && (v ?? 0) > 0
  switch (type) {
    case 'weight_reps': return gt(estimate1RM(s.weight ?? 0, s.reps ?? 0), b.best1RM) || gt(s.weight, b.maxWeight)
    case 'bodyweight_reps': return gt(s.reps, b.maxReps) || (!!s.weight && gt(s.weight, b.maxWeight))
    case 'duration': return gt(s.durationSec, b.maxDuration)
    case 'distance_duration': return gt(s.distanceKm, b.maxDistance)
  }
}

/** Ids des séries qui battent un record, en tenant compte des séries précédentes de la même séance. */
export function liveRecordSetIds(sets: SetEntry[], type: Exercise['type'], prior: PersonalBests | undefined): Set<string> {
  const out = new Set<string>()
  if (!prior) return out
  const running = { ...prior }
  for (const s of sets) {
    if (!isWorkingSet(s)) continue
    if (isRecordSet(s, type, running)) out.add(s.id)
    absorbSet(running, s)
  }
  return out
}
