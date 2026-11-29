import { Check, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { MuscleGroup } from '../db/types'
import { EQUIPMENT_LABELS, MUSCLE_LABELS } from '../lib/format'
import { useExercises } from '../lib/hooks'
import { ExerciseForm } from './ExerciseForm'
import { MuscleThumb } from './MuscleMap'
import { Button, Sheet } from './ui'

export const normalize = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export function MuscleChips({ value, onChange }: { value: MuscleGroup | 'all'; onChange: (m: MuscleGroup | 'all') => void }) {
  const items: (MuscleGroup | 'all')[] = ['all', ...(Object.keys(MUSCLE_LABELS) as MuscleGroup[])]
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar px-4 pb-2">
      {items.map((m) => (
        <button
          key={m}
          onClick={() => onChange(m)}
          className={`shrink-0 px-3 py-1.5 rounded-full text-sm border ${value === m ? 'bg-accent border-accent text-on-accent' : 'border-line text-muted'}`}
        >
          {m === 'all' ? 'Tous' : MUSCLE_LABELS[m]}
        </button>
      ))}
    </div>
  )
}

export function useFilteredExercises(query: string, muscle: MuscleGroup | 'all') {
  const all = useExercises()
  return useMemo(() => {
    const q = normalize(query.trim())
    return (all ?? []).filter((e) =>
      (muscle === 'all' || e.muscle === muscle || e.secondary?.includes(muscle)) &&
      (!q || normalize(e.name).includes(q)))
  }, [all, query, muscle])
}

export function ExercisePicker({ open, onClose, onPick, multi = true }: {
  open: boolean; onClose: () => void; onPick: (ids: string[]) => void; multi?: boolean
}) {
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<MuscleGroup | 'all'>('all')
  const [selected, setSelected] = useState<string[]>([])
  const [creating, setCreating] = useState(false)
  const list = useFilteredExercises(query, muscle)

  const close = () => { setSelected([]); setQuery(''); onClose() }
  const confirm = (ids: string[]) => { if (ids.length) onPick(ids); close() }
  const toggle = (id: string) => {
    if (!multi) return confirm([id])
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  }

  return (
    <Sheet open={open} onClose={close} title="Ajouter des exercices" full>
      <div className="sticky top-0 bg-surface z-10 pt-3">
        <div className="px-4 pb-3 flex gap-2">
          <div className="flex-1 flex items-center gap-2 bg-surface-2 rounded-xl px-3">
            <Search size={18} className="text-muted" />
            <input
              autoFocus value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un exercice" className="bg-transparent py-2.5 outline-none flex-1"
            />
          </div>
          <button onClick={() => setCreating(true)} className="px-3 rounded-xl bg-surface-2 text-accent" aria-label="Créer un exercice">
            <Plus size={20} />
          </button>
        </div>
        <MuscleChips value={muscle} onChange={setMuscle} />
      </div>
      <ul className="divide-y divide-line/60">
        {list.map((e) => {
          const on = selected.includes(e.id)
          return (
            <li key={e.id}>
              <button onClick={() => toggle(e.id)} className={`w-full flex items-center gap-3 px-4 py-3 text-left ${on ? 'bg-accent/10' : ''}`}>
                {on
                  ? <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-accent text-on-accent"><Check size={20} /></div>
                  : <MuscleThumb exercise={e} className="w-12 h-12" />}
                <div className="min-w-0">
                  <div className="truncate">{e.name}</div>
                  <div className="text-xs text-muted">{MUSCLE_LABELS[e.muscle]} · {EQUIPMENT_LABELS[e.equipment]}{e.custom ? ' · perso' : ''}</div>
                </div>
              </button>
            </li>
          )
        })}
        {!list.length && <li className="p-6 text-center text-muted text-sm">Aucun exercice trouvé.</li>}
      </ul>
      {multi && selected.length > 0 && (
        <div className="sticky bottom-0 p-4 bg-surface border-t border-line">
          <Button className="w-full" onClick={() => confirm(selected)}>
            Ajouter {selected.length} exercice{selected.length > 1 ? 's' : ''}
          </Button>
        </div>
      )}
      <ExerciseForm
        open={creating}
        onClose={() => setCreating(false)}
        initialName={query}
        onSaved={(id) => { setCreating(false); toggle(id) }}
      />
    </Sheet>
  )
}
