import Dexie, { type Table } from 'dexie'
import type { Exercise, Routine, Workout } from './types'
import { SEED_EXERCISES } from './seed'

export class FitrackDB extends Dexie {
  exercises!: Table<Exercise, string>
  workouts!: Table<Workout, string>
  routines!: Table<Routine, string>

  constructor() {
    super('fitrack')
    this.version(1).stores({
      exercises: 'id, name, muscle',
      workouts: 'id, startedAt',
      routines: 'id, name, updatedAt',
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
}

export async function exportData(): Promise<BackupFile> {
  return {
    app: 'fitrack',
    version: 1,
    exportedAt: Date.now(),
    exercises: await db.exercises.filter((e) => e.custom).toArray(),
    workouts: await db.workouts.toArray(),
    routines: await db.routines.toArray(),
  }
}

export async function importData(data: BackupFile) {
  if (data?.app !== 'fitrack') throw new Error('Fichier de sauvegarde invalide')
  await db.transaction('rw', db.exercises, db.workouts, db.routines, async () => {
    await db.exercises.bulkPut(data.exercises ?? [])
    await db.workouts.bulkPut(data.workouts ?? [])
    await db.routines.bulkPut(data.routines ?? [])
  })
}
