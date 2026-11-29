import { useSettings } from '../store/settings'

/**
 * Les données sont toujours stockées en métrique (kg, km, cm).
 * Ce module convertit à l'affichage et à la saisie selon les unités choisies.
 */
export type WeightUnit = 'kg' | 'lb'
export type DistanceUnit = 'km' | 'mi'
export type LengthUnit = 'cm' | 'in'

export const LB_PER_KG = 2.2046226218
export const MI_PER_KM = 0.6213711922
export const IN_PER_CM = 1 / 2.54

const nf = (n: number, digits: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: digits })
const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits

export interface Units {
  weight: WeightUnit
  distance: DistanceUnit
  length: LengthUnit
  /** kg → unité affichée */
  w: (kg: number) => number
  /** unité affichée → kg */
  wIn: (v: number) => number
  /** "80 kg" / "176,4 lb" */
  fmtW: (kg: number, digits?: number) => string
  /** Volume (kg → "1 360 kg", "12,4 t", "3 000 lb", "30,0 k lb") */
  fmtVol: (kg: number) => string
  d: (km: number) => number
  dIn: (v: number) => number
  fmtD: (km: number, digits?: number) => string
  /** Allure en secondes par km → secondes par unité de distance */
  pace: (secPerKm: number) => number
  len: (cm: number) => number
  lenIn: (v: number) => number
}

export function makeUnits(weight: WeightUnit = 'kg', distance: DistanceUnit = 'km', length: LengthUnit = 'cm'): Units {
  const wf = weight === 'lb' ? LB_PER_KG : 1
  const df = distance === 'mi' ? MI_PER_KM : 1
  const lf = length === 'in' ? IN_PER_CM : 1
  const w = (kg: number) => round(kg * wf, 2)
  const d = (km: number) => round(km * df, 3)
  return {
    weight, distance, length,
    w,
    wIn: (v) => v / wf,
    fmtW: (kg, digits = 2) => `${nf(kg * wf, digits)} ${weight}`,
    fmtVol: (kg) => {
      const v = kg * wf
      if (weight === 'kg') return v >= 10000 ? `${nf(v / 1000, 1)} t` : `${nf(v, 0)} kg`
      return v >= 100000 ? `${nf(v / 1000, 0)} k lb` : `${nf(v, 0)} lb`
    },
    d,
    dIn: (v) => v / df,
    fmtD: (km, digits = 2) => `${nf(km * df, digits)} ${distance}`,
    pace: (secPerKm) => secPerKm / df,
    len: (cm) => round(cm * lf, 1),
    lenIn: (v) => v / lf,
  }
}

/** Unités courantes, hors React (formatage). */
export function getUnits(): Units {
  const s = useSettings.getState()
  return makeUnits(s.weightUnit, s.distanceUnit, s.lengthUnit)
}

/** Unités courantes, avec re-rendu quand l'utilisateur les change. */
export function useUnits(): Units {
  const weight = useSettings((s) => s.weightUnit)
  const distance = useSettings((s) => s.distanceUnit)
  const length = useSettings((s) => s.lengthUnit)
  return makeUnits(weight, distance, length)
}

export const PLATES: Record<WeightUnit, number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
}
export const BARS: Record<WeightUnit, number[]> = {
  kg: [20, 15, 10, 7, 0],
  lb: [45, 35, 25, 15, 0],
}
