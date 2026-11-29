export type MuscleGroup =
  | 'pectoraux' | 'dos' | 'epaules' | 'biceps' | 'triceps' | 'avant-bras'
  | 'quadriceps' | 'ischios' | 'fessiers' | 'mollets' | 'abdos' | 'lombaires'
  | 'trapezes' | 'corps-entier' | 'cardio'

export type Equipment =
  | 'barre' | 'halteres' | 'machine' | 'poulie' | 'poids-du-corps'
  | 'kettlebell' | 'elastique' | 'smith' | 'aucun' | 'autre'

/** Détermine quels champs une série enregistre. */
export type ExerciseType =
  | 'weight_reps'        // charge + répétitions (développé couché…)
  | 'bodyweight_reps'    // répétitions, lest optionnel (tractions…)
  | 'duration'           // durée (gainage…)
  | 'distance_duration'  // distance + durée (course, vélo…)

export interface Exercise {
  id: string
  name: string
  muscle: MuscleGroup
  secondary?: MuscleGroup[]
  equipment: Equipment
  type: ExerciseType
  custom: boolean
}

export type SetKind = 'normal' | 'warmup' | 'drop' | 'failure'

export interface SetEntry {
  id: string
  kind: SetKind
  weight?: number       // kg
  reps?: number
  durationSec?: number
  distanceKm?: number
  rpe?: number
  done: boolean
}

export interface WorkoutExercise {
  id: string
  exerciseId: string
  sets: SetEntry[]
  notes?: string
  restSec: number
  /** Exercices consécutifs partageant le même identifiant = superset. */
  supersetId?: string
}

export interface Workout {
  id: string
  name: string
  startedAt: number
  endedAt: number
  exercises: WorkoutExercise[]
  notes?: string
  routineId?: string
}

export interface Routine {
  id: string
  name: string
  exercises: WorkoutExercise[]
  createdAt: number
  updatedAt: number
}

export interface BodyMeasurement {
  id: string
  date: number
  weightKg?: number
  bodyFatPct?: number
  waistCm?: number
  chestCm?: number
  armCm?: number
  thighCm?: number
  hipsCm?: number
  neckCm?: number
  notes?: string
}
