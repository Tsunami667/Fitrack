import Dexie, { type Table } from 'dexie'
import type { BodyMeasurement, Exercise, Routine, Workout } from './types'
import { SEED_EXERCISES } from './seed'
import { settingsForBackup, settingsFromBackup, useSettings, type BackupSettings } from '../store/settings'

export class FitrackDB extends Dexie {
  exercises!: Table<Exercise, string>
  workouts!: Table<Workout, string>
  routines!: Table<Routine, string>
  measurements!: Table<BodyMeasurement, string>

  constructor() {
    super('fitrack')
    this.version(1).stores({
      exercises: 'id, name, muscle',
      workouts: 'id, startedAt',
      routines: 'id, name, updatedAt',
    })
    this.version(2).stores({
      measurements: 'id, date',
    })
    // Les exercices de base sont (ré)insérés sans écraser les perso.
    this.on('ready', async () => {
      const existing = new Set(await this.exercises.toCollection().primaryKeys())
      const missing = SEED_EXERCISES.filter((e) => !existing.has(e.id))
      if (missing.length) await this.exercises.bulkAdd(missing)
    })
  }
}

export const db = new FitrackDB()

export interface BackupFile {
  app: 'fitrack'
  version: 1
  exportedAt: number
  exercises: Exercise[]
  workouts: Workout[]
  routines: Routine[]
  measurements?: BodyMeasurement[]
  /** Réglages (unités, barres par exercice…). Absent des sauvegardes plus anciennes. */
  settings?: BackupSettings
}

export async function exportData(): Promise<BackupFile> {
  return {
    app: 'fitrack',
    version: 1,
    exportedAt: Date.now(),
    exercises: await db.exercises.filter((e) => e.custom).toArray(),
    workouts: await db.workouts.toArray(),
    routines: await db.routines.toArray(),
    measurements: await db.measurements.toArray(),
    settings: settingsForBackup(useSettings.getState()),
  }
}

export async function importData(data: BackupFile) {
  if (data?.app !== 'fitrack') throw new Error('Fichier de sauvegarde invalide')
  await db.transaction('rw', [db.exercises, db.workouts, db.routines, db.measurements], async () => {
    await db.exercises.bulkPut(data.exercises ?? [])
    await db.workouts.bulkPut(data.workouts ?? [])
    await db.routines.bulkPut(data.routines ?? [])
    await db.measurements.bulkPut(data.measurements ?? [])
  })
  if (data.settings) useSettings.getState().set(settingsFromBackup(useSettings.getState(), data.settings))
}
