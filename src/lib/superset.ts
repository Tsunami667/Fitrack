import type { WorkoutExercise } from '../db/types'
import { uid } from './format'

/** Lie l'exercice à son suivant dans un superset (en rejoignant un groupe existant si besoin). */
export function linkWithNext(list: WorkoutExercise[], weId: string): WorkoutExercise[] {
  const i = list.findIndex((we) => we.id === weId)
  if (i < 0 || i >= list.length - 1) return list
  const a = list[i]
  const b = list[i + 1]
  const id = a.supersetId ?? b.supersetId ?? uid()
  const old = b.supersetId && b.supersetId !== id ? b.supersetId : undefined
  return list.map((we, j) =>
    j === i || j === i + 1 || (old && we.supersetId === old) ? { ...we, supersetId: id } : we)
}

/** Sort l'exercice de son superset ; un groupe réduit à un seul exercice est dissous. */
export function unlink(list: WorkoutExercise[], weId: string): WorkoutExercise[] {
  return normalizeSupersets(list.map((we) => (we.id === weId ? { ...we, supersetId: undefined } : we)))
}

/** Supprime les groupes qui ne sont plus contigus ou n'ont plus qu'un membre (après un déplacement/suppression). */
export function normalizeSupersets(list: WorkoutExercise[]): WorkoutExercise[] {
  const out = list.map((we) => ({ ...we }))
  for (let i = 0; i < out.length; i++) {
    const id = out[i].supersetId
    if (!id) continue
    const prev = out[i - 1]?.supersetId === id
    const next = out[i + 1]?.supersetId === id
    if (!prev && !next) out[i].supersetId = undefined
  }
  // Un même identifiant ne doit former qu'un seul bloc contigu.
  const seen = new Set<string>()
  for (let i = 0; i < out.length; i++) {
    const id = out[i].supersetId
    if (!id) continue
    if (out[i - 1]?.supersetId !== id) {
      if (seen.has(id)) {
        const fresh = uid()
        for (let j = i; j < out.length && out[j].supersetId === id; j++) out[j].supersetId = fresh
      } else seen.add(id)
    }
  }
  return out
}

export interface SupersetInfo { label: string; isLast: boolean; isFirst: boolean }

/** Lettre (A, B…) et position de chaque exercice appartenant à un superset. */
export function supersetInfo(list: WorkoutExercise[]): Map<string, SupersetInfo> {
  const map = new Map<string, SupersetInfo>()
  let letter = 0
  for (let i = 0; i < list.length; i++) {
    const id = list[i].supersetId
    if (!id) continue
    const isFirst = list[i - 1]?.supersetId !== id
    if (isFirst) letter++
    map.set(list[i].id, {
      label: String.fromCharCode(64 + letter),
      isFirst,
      isLast: list[i + 1]?.supersetId !== id,
    })
  }
  return map
}
