import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'system' | 'light' | 'dark'

export interface SettingsState {
  theme: Theme
  defaultRestSec: number
  autoStartRest: boolean
  vibrate: boolean
  showRpe: boolean
  /** Barre choisie par exercice, mémorisée séparément en kg et en lb. */
  barByExercise: Record<string, { kg?: number; lb?: number }>
  weightUnit: 'kg' | 'lb'
  distanceUnit: 'km' | 'mi'
  lengthUnit: 'cm' | 'in'
  set: (p: Partial<Omit<SettingsState, 'set'>>) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'dark',
      defaultRestSec: 90,
      autoStartRest: true,
      vibrate: true,
      showRpe: false,
      barByExercise: {},
      weightUnit: 'kg',
      distanceUnit: 'km',
      lengthUnit: 'cm',
      set: (p) => set(p),
    }),
    { name: 'fitrack-settings' },
  ),
)

export type BackupSettings = Partial<Omit<SettingsState, 'set'>>

/** Réglages inclus dans une sauvegarde. */
export function settingsForBackup(st: SettingsState): BackupSettings {
  const { set: _set, ...rest } = st
  void _set
  return rest
}

const oneOf = <T,>(v: unknown, allowed: readonly T[]): T | undefined => (allowed.includes(v as T) ? (v as T) : undefined)
const num = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined)
const bool = (v: unknown) => (typeof v === 'boolean' ? v : undefined)

/**
 * Réglages à appliquer depuis une sauvegarde (valeurs invalides ignorées).
 * Les barres par exercice sont fusionnées : celles de la sauvegarde complètent celles déjà présentes.
 */
export function settingsFromBackup(current: SettingsState, b: unknown): BackupSettings {
  if (!b || typeof b !== 'object') return {}
  const x = b as Record<string, unknown>
  const out: BackupSettings = {
    theme: oneOf(x.theme, ['system', 'light', 'dark'] as const),
    defaultRestSec: num(x.defaultRestSec, 0, 3600),
    autoStartRest: bool(x.autoStartRest),
    vibrate: bool(x.vibrate),
    showRpe: bool(x.showRpe),
    weightUnit: oneOf(x.weightUnit, ['kg', 'lb'] as const),
    distanceUnit: oneOf(x.distanceUnit, ['km', 'mi'] as const),
    lengthUnit: oneOf(x.lengthUnit, ['cm', 'in'] as const),
  }
  if (x.barByExercise && typeof x.barByExercise === 'object') {
    const bars = { ...current.barByExercise }
    for (const [id, v] of Object.entries(x.barByExercise as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue
      const kg = num((v as Record<string, unknown>).kg, 0, 100)
      const lb = num((v as Record<string, unknown>).lb, 0, 200)
      if (kg == null && lb == null) continue
      bars[id] = { ...bars[id], ...(kg != null && { kg }), ...(lb != null && { lb }) }
    }
    out.barByExercise = bars
  }
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined)) as BackupSettings
}

/** Applique le thème choisi sur <html data-theme> et la barre de statut. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
}
