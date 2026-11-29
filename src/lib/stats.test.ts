import { describe, expect, it } from 'vitest'
import type { Exercise, SetEntry, Workout } from '../db/types'
import { detectPRs, liveRecordSetIds, personalBestsByExercise, estimate1RM, exerciseHistory, startOfWeek, weekStreak, weeklyBuckets, workoutVolume } from './stats'

const bench: Exercise = { id: 'bench', name: 'Bench', muscle: 'pectoraux', equipment: 'barre', type: 'weight_reps', custom: false }
const pullup: Exercise = { id: 'pullup', name: 'Pull-up', muscle: 'dos', equipment: 'poids-du-corps', type: 'bodyweight_reps', custom: false }
const exMap = new Map([bench, pullup].map((e) => [e.id, e]))

let n = 0
const set = (weight: number | undefined, reps: number, extra: Partial<SetEntry> = {}): SetEntry =>
  ({ id: `s${n++}`, kind: 'normal', weight, reps, done: true, ...extra })

const workout = (id: string, day: number, exs: [string, SetEntry[]][]): Workout => ({
  id, name: id, startedAt: Date.UTC(2026, 0, day, 10), endedAt: Date.UTC(2026, 0, day, 11),
  exercises: exs.map(([exerciseId, sets], i) => ({ id: `${id}-${i}`, exerciseId, sets, restSec: 90 })),
})

describe('estimate1RM', () => {
  it('renvoie la charge pour 1 rep et applique Epley sinon', () => {
    expect(estimate1RM(100, 1)).toBe(100)
    expect(estimate1RM(100, 10)).toBeCloseTo(133.33, 1)
    expect(estimate1RM(0, 5)).toBe(0)
  })
})

describe('workoutVolume', () => {
  it("ignore l'échauffement et les séries non validées", () => {
    const w = workout('a', 1, [['bench', [set(40, 10, { kind: 'warmup' }), set(80, 5), set(80, 5, { done: false })]]])
    expect(workoutVolume(w)).toBe(400)
  })
})

describe('detectPRs', () => {
  const w1 = workout('w1', 1, [['bench', [set(80, 5), set(80, 5)]], ['pullup', [set(undefined, 8)]]])
  const w2 = workout('w2', 3, [['bench', [set(85, 3)]], ['pullup', [set(undefined, 10)]]])

  it("ne compte pas la première séance d'un exercice comme record", () => {
    expect(detectPRs(w1, [w1, w2], exMap)).toEqual([])
  })

  it('détecte charge max, 1RM et reps', () => {
    const prs = detectPRs(w2, [w1, w2], exMap)
    const kinds = prs.map((p) => `${p.exerciseId}:${p.kind}`).sort()
    // 85×3 ≈ 93.5 > 80×5 ≈ 93.3 → 1RM ; 85 > 80 → charge ; volume 255 < 800 → pas de record
    expect(kinds).toEqual(['bench:1RM', 'bench:charge', 'pullup:reps'])
  })

  it('ne compare qu’aux séances antérieures', () => {
    const later = workout('w3', 5, [['bench', [set(70, 5)]]])
    expect(detectPRs(later, [w1, w2, later], exMap)).toEqual([])
  })
})

describe('exerciseHistory', () => {
  it('renvoie les séances dans l’ordre chronologique', () => {
    const w1 = workout('w1', 5, [['bench', [set(80, 5)]]])
    const w2 = workout('w2', 2, [['bench', [set(70, 5)]]])
    expect(exerciseHistory([w1, w2], 'bench').map((h) => h.workoutId)).toEqual(['w2', 'w1'])
  })
})

describe('semaines', () => {
  it('startOfWeek renvoie un lundi', () => {
    expect(new Date(startOfWeek(Date.UTC(2026, 0, 8, 12))).getDay()).toBe(1)
  })

  it('weekStreak compte les semaines consécutives et tolère la semaine en cours vide', () => {
    const now = new Date(2026, 0, 21, 12).getTime() // mercredi
    const day = (d: number) => ({ ...workout(`d${d}`, 1, []), startedAt: new Date(2026, 0, d, 10).getTime() })
    expect(weekStreak([day(14), day(7)], now)).toBe(2)         // semaine en cours vide
    expect(weekStreak([day(20), day(14), day(7)], now)).toBe(3)
    expect(weekStreak([day(20), day(7)], now)).toBe(1)         // trou la semaine du 12
  })

  it('weeklyBuckets agrège séances et volume', () => {
    const now = new Date(2026, 0, 21, 12).getTime()
    const w = { ...workout('x', 1, [['bench', [set(100, 5)]]]), startedAt: new Date(2026, 0, 20, 10).getTime() }
    const b = weeklyBuckets([w], 4, now)
    expect(b).toHaveLength(4)
    expect(b[3]).toMatchObject({ workouts: 1, volume: 500 })
  })
})

describe('records en direct', () => {
  it('ne signale que la série qui bat le record, pas les suivantes identiques', () => {
    const past = workout('p', 1, [['bench', [set(80, 5)]]])
    const bests = personalBestsByExercise([past]).get('bench')
    const sets = [set(80, 5), set(85, 5), set(85, 5), set(60, 12, { kind: 'warmup' })]
    expect([...liveRecordSetIds(sets, 'weight_reps', bests)]).toEqual([sets[1].id])
  })
  it("ne signale rien pour un exercice jamais fait", () => {
    expect(liveRecordSetIds([set(100, 5)], 'weight_reps', undefined).size).toBe(0)
  })
})
