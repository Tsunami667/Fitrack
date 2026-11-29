import { describe, expect, it } from 'vitest'
import { settingsForBackup, settingsFromBackup, useSettings, type SettingsState } from './settings'

const base = (): SettingsState => ({ ...useSettings.getState(), barByExercise: { squat: { kg: 20 } } })

describe('réglages dans la sauvegarde', () => {
  it("exporte les réglages sans la fonction set", () => {
    const b = settingsForBackup(base())
    expect(b).not.toHaveProperty('set')
    expect(b.barByExercise).toEqual({ squat: { kg: 20 } })
    expect(JSON.parse(JSON.stringify(b))).toEqual(b)
  })

  it('fusionne les barres et applique les unités', () => {
    const r = settingsFromBackup(base(), { weightUnit: 'lb', barByExercise: { curl: { kg: 7 }, squat: { lb: 45 } } })
    expect(r.weightUnit).toBe('lb')
    expect(r.barByExercise).toEqual({ squat: { kg: 20, lb: 45 }, curl: { kg: 7 } })
  })

  it('ignore les valeurs invalides', () => {
    const r = settingsFromBackup(base(), { weightUnit: 'stone', defaultRestSec: -5, vibrate: 'oui', barByExercise: { x: { kg: 'lourd' } } })
    expect(r).toEqual({ barByExercise: { squat: { kg: 20 } } })
    expect(settingsFromBackup(base(), null)).toEqual({})
  })
})
