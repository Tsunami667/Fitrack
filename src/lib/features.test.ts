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
