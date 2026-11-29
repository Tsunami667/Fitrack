import { useEffect, useState } from 'react'
import { db } from '../db/db'
import type { Equipment, Exercise, ExerciseType, MuscleGroup } from '../db/types'
import { EQUIPMENT_LABELS, MUSCLE_LABELS, TYPE_LABELS, uid } from '../lib/format'
import { Button, Sheet } from './ui'

const field = 'w-full bg-surface-2 rounded-xl px-3 py-2.5 outline-none focus:ring-2 ring-accent'

export function ExerciseForm({ open, onClose, onSaved, initialName = '', exercise }: {
  open: boolean; onClose: () => void; onSaved?: (id: string) => void; initialName?: string; exercise?: Exercise
}) {
  const [name, setName] = useState('')
  const [muscle, setMuscle] = useState<MuscleGroup>('pectoraux')
  const [equipment, setEquipment] = useState<Equipment>('halteres')
  const [type, setType] = useState<ExerciseType>('weight_reps')

  useEffect(() => {
    if (!open) return
    setName(exercise?.name ?? initialName)
    setMuscle(exercise?.muscle ?? 'pectoraux')
    setEquipment(exercise?.equipment ?? 'halteres')
    setType(exercise?.type ?? 'weight_reps')
  }, [open, exercise, initialName])

  const save = async () => {
    const id = exercise?.id ?? `custom-${uid()}`
    await db.exercises.put({ ...exercise, id, name: name.trim(), muscle, equipment, type, custom: true })
    onSaved?.(id)
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={exercise ? "Modifier l'exercice" : 'Nouvel exercice'}>
      <div className="p-4 space-y-4">
        <label className="block">
          <span className="text-sm text-muted">Nom</span>
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Curl araignée" autoFocus />
        </label>
        <label className="block">
          <span className="text-sm text-muted">Muscle principal</span>
          <select className={field} value={muscle} onChange={(e) => setMuscle(e.target.value as MuscleGroup)}>
            {Object.entries(MUSCLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="text-sm text-muted">Équipement</span>
          <select className={field} value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment)}>
            {Object.entries(EQUIPMENT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="text-sm text-muted">Type de suivi</span>
          <select className={field} value={type} onChange={(e) => setType(e.target.value as ExerciseType)}>
            {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <Button className="w-full" disabled={!name.trim()} onClick={save}>Enregistrer</Button>
      </div>
    </Sheet>
  )
}
