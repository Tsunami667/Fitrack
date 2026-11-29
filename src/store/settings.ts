import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface SettingsState {
  defaultRestSec: number
  autoStartRest: boolean
  vibrate: boolean
  set: (p: Partial<Omit<SettingsState, 'set'>>) => void
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      defaultRestSec: 90,
      autoStartRest: true,
      vibrate: true,
      set: (p) => set(p),
    }),
    { name: 'fitrack-settings' },
  ),
)
