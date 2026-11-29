import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { useSettings } from '../store/settings'
import { db } from '../db/db'
import type { Exercise, SetEntry, Workout } from '../db/types'
import { personalBestsByExercise, type PersonalBests } from './stats'

export function useExercises(): Exercise[] | undefined {
  return useLiveQuery(() => db.exercises.orderBy('name').toArray(), [])
}

export function useExerciseMap(): Map<string, Exercise> {
  const list = useExercises()
  return useMemo(() => new Map((list ?? []).map((e) => [e.id, e])), [list])
}

/** Séances terminées, plus récentes d'abord. */
export function useWorkouts(): Workout[] | undefined {
  return useLiveQuery(() => db.workouts.orderBy('startedAt').reverse().toArray(), [])
}

/** Séries de la dernière séance contenant chaque exercice (pour la colonne « Précédent »). */
export function usePreviousSets(exerciseIds: string[]): Map<string, SetEntry[]> {
  const key = [...new Set(exerciseIds)].sort().join('|')
  const result = useLiveQuery(async () => {
    const ids = new Set(key.split('|').filter(Boolean))
    const map = new Map<string, SetEntry[]>()
    if (!ids.size) return map
    await db.workouts.orderBy('startedAt').reverse().until(() => map.size === ids.size).each((w) => {
      for (const we of w.exercises) {
        if (ids.has(we.exerciseId) && !map.has(we.exerciseId)) map.set(we.exerciseId, we.sets)
      }
    })
    return map
  }, [key])
  return result ?? new Map()
}

/** Re-render toutes les `ms` millisecondes. */
export function useNow(ms = 1000): number {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(t)
  }, [ms])
  return now
}

/** Couleurs du thème courant (pour les graphiques SVG qui n'acceptent pas les variables CSS). */
export function useThemeColors() {
  const theme = useSettings((s) => s.theme)
  const [dark, setDark] = useState(() => matchMedia('(prefers-color-scheme: light)').matches)
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: light)')
    const on = () => setDark(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return useMemo(() => {
    const cs = getComputedStyle(document.documentElement)
    const v = (n: string) => cs.getPropertyValue(n).trim()
    return { accent: v('--accent'), muted: v('--muted'), line: v('--line'), card: v('--field'), fg: v('--fg') }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, dark])
}

/** Records par exercice sur toutes les séances enregistrées. */
export function usePersonalBests(): Map<string, PersonalBests> {
  const workouts = useWorkouts()
  return useMemo(() => personalBestsByExercise(workouts ?? []), [workouts])
}
