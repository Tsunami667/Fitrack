import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'system' | 'light' | 'dark'

interface SettingsState {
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

/** Applique le thème choisi sur <html data-theme> et la barre de statut. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.setAttribute('data-theme', theme)
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
}
