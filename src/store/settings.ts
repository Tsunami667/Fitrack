import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Theme = 'system' | 'light' | 'dark'

interface SettingsState {
  theme: Theme
  defaultRestSec: number
  autoStartRest: boolean
  vibrate: boolean
  showRpe: boolean
  barWeight: number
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
      barWeight: 20,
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
