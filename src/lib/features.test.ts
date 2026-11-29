import { describe, expect, it } from 'vitest'
import type { WorkoutExercise } from '../db/types'
import { platesPerSide } from './plates'
import { linkWithNext, normalizeSupersets, supersetInfo, unlink } from './superset'

const we = (id: string, supersetId?: string): WorkoutExercise => ({ id, exerciseId: id, restSec: 90, sets: [], supersetId })
const groups = (l: WorkoutExercise[]) => l.map((x) => x.supersetId ?? '-')

describe('supersets', () => {
  it('lie un exercice au suivant et étend un groupe existant', () => {
    let l = [we('a'), we('b'), we('c'), we('d')]
    l = linkWithNext(l, 'a')
    expect(l[0].supersetId).toBeDefined()
    expect(l[0].supersetId).toBe(l[1].supersetId)
    l = linkWithNext(l, 'b')
    expect(new Set(groups(l).slice(0, 3)).size).toBe(1)
    expect(l[3].supersetId).toBeUndefined()
    const info = supersetInfo(l)
    expect(info.get('a')).toMatchObject({ label: 'A', isFirst: true, isLast: false })
    expect(info.get('c')).toMatchObject({ label: 'A', isLast: true })
    expect(info.has('d')).toBe(false)
  })

  it('dissout un groupe réduit à un seul exercice', () => {
    const l = unlink([we('a', 'g'), we('b', 'g'), we('c')], 'a')
    expect(groups(l)).toEqual(['-', '-', '-'])
  })

  it('garde le groupe si au moins deux exercices restent liés', () => {
    const l = unlink([we('a', 'g'), we('b', 'g'), we('c', 'g')], 'a')
    expect(groups(l)).toEqual(['-', 'g', 'g'])
  })

  it('nettoie les groupes cassés par un déplacement', () => {
    const l = normalizeSupersets([we('a', 'g'), we('x'), we('b', 'g'), we('c', 'h'), we('d', 'h')])
    expect(groups(l)).toEqual(['-', '-', '-', 'h', 'h'])
  })

  it('numérote plusieurs supersets A, B', () => {
    const info = supersetInfo([we('a', 'g'), we('b', 'g'), we('c'), we('d', 'h'), we('e', 'h')])
    expect(info.get('d')?.label).toBe('B')
  })
})

describe('platesPerSide', () => {
  it('calcule les disques par côté', () => {
    expect(platesPerSide(100, 20)).toMatchObject({ perSide: [25, 15], achieved: 100, remainder: 0 })
    expect(platesPerSide(62.5, 20).perSide).toEqual([20, 1.25])
  })
  it('signale une charge impossible à atteindre exactement', () => {
    expect(platesPerSide(21, 20)).toMatchObject({ perSide: [], achieved: 20, remainder: 1 })
  })
  it('gère une charge inférieure à la barre', () => {
    expect(platesPerSide(10, 20)).toMatchObject({ perSide: [], achieved: 20 })
  })
})

import { makeUnits } from './units'
describe('unités', () => {
  it('convertit kg ↔ lb sans perte à l\'aller-retour', () => {
    const u = makeUnits('lb')
    expect(u.w(100)).toBeCloseTo(220.46, 2)
    expect(u.w(u.wIn(225))).toBe(225)
    expect(u.fmtVol(1000)).toBe('2 205 lb')
  })
  it('garde le métrique par défaut', () => {
    const u = makeUnits()
    expect(u.fmtW(80)).toBe('80 kg')
    expect(u.fmtVol(12400)).toBe('12,4 t')
    expect(u.fmtD(10)).toBe('10 km')
  })
  it('convertit distance, allure et longueurs', () => {
    const u = makeUnits('kg', 'mi', 'in')
    expect(u.d(10)).toBeCloseTo(6.214, 3)
    expect(u.pace(300)).toBeCloseTo(482.8, 1) // 5:00/km ≈ 8:03/mi
    expect(u.len(2.54)).toBe(1)
  })
})
