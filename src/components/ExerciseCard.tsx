import { ArrowDown, ArrowUp, Calculator, Check, Link2, Link2Off, MoreVertical, Plus, StickyNote, Timer, Trash2, Trophy, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Exercise, SetEntry, SetKind, WorkoutExercise } from '../db/types'
import { formatClock, formatNumber, parseNum, restOptionsWith } from '../lib/format'
import { getUnits, useUnits } from '../lib/units'
import type { SupersetInfo } from '../lib/superset'
import { useSettings } from '../store/settings'
import { PlateCalculator } from './PlateCalculator'

const KIND_ORDER: SetKind[] = ['normal', 'warmup', 'drop', 'failure']
const KIND_BADGE: Record<SetKind, { label: string; cls: string; title: string }> = {
  normal: { label: '', cls: 'text-fg', title: 'Normale' },
  warmup: { label: 'É', cls: 'text-warn', title: 'Échauffement' },
  drop: { label: 'D', cls: 'text-drop', title: 'Dégressive' },
  failure: { label: 'X', cls: 'text-danger', title: 'Échec' },
}

export function describeSet(s: SetEntry | undefined, type: Exercise['type']): string {
  if (!s) return '—'
  const u = getUnits()
  switch (type) {
    case 'weight_reps':
      return s.weight != null || s.reps != null ? `${u.fmtW(s.weight ?? 0)} × ${s.reps ?? 0}${s.rpe ? ` @${formatNumber(s.rpe, 1)}` : ''}` : '—'
    case 'bodyweight_reps':
      return s.reps != null ? `${s.weight ? `+${u.fmtW(s.weight)} × ` : ''}${s.reps} reps` : '—'
    case 'duration':
      return s.durationSec ? formatClock(s.durationSec) : '—'
    case 'distance_duration':
      return [s.distanceKm ? u.fmtD(s.distanceKm) : '', s.durationSec ? formatClock(s.durationSec) : '']
        .filter(Boolean).join(' · ') || '—'
  }
}

/** Champ numérique qui garde la saisie brute (virgule, champ vide) pendant l'édition. */
function NumInput({ value, onChange, placeholder, decimals = true, className = '' }: {
  value?: number; onChange: (v: number | undefined) => void; placeholder?: string; decimals?: boolean; className?: string
}) {
  const [raw, setRaw] = useState(value != null ? String(value).replace('.', ',') : '')
  useEffect(() => {
    if (parseNum(raw) !== value) setRaw(value != null ? String(value).replace('.', ',') : '')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  return (
    <input
      inputMode={decimals ? 'decimal' : 'numeric'}
      value={raw}
      placeholder={placeholder}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const v = e.target.value.replace(/[^0-9.,]/g, '')
        setRaw(v)
        onChange(parseNum(v))
      }}
      className={`w-full min-w-0 text-center bg-surface-2 rounded-lg py-1.5 outline-none focus:ring-2 ring-accent placeholder:text-muted/50 ${className}`}
    />
  )
}

/** Saisie d'une durée en « mm:ss », « h:mm:ss » ou en minutes. */
function DurationInput({ value, onChange, placeholder }: { value?: number; onChange: (v: number | undefined) => void; placeholder?: string }) {
  const [raw, setRaw] = useState(value ? formatClock(value) : '')
  useEffect(() => { setRaw(value ? formatClock(value) : '') }, [value])
  const commit = () => {
    const t = raw.trim()
    if (!t) return onChange(undefined)
    const parts = t.split(':').map((p) => Number(p.replace(',', '.')))
    if (parts.some((p) => !Number.isFinite(p))) return setRaw(value ? formatClock(value) : '')
    const sec = parts.length === 1 ? parts[0] * 60 : parts.reduce((acc, p) => acc * 60 + p, 0)
    onChange(Math.round(sec))
    setRaw(formatClock(sec))
  }
  return (
    <input
      inputMode="numeric" value={raw} placeholder={placeholder ?? 'mm:ss'}
      onFocus={(e) => e.target.select()} onChange={(e) => setRaw(e.target.value)} onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      className="w-full min-w-0 text-center bg-surface-2 rounded-lg py-1.5 outline-none focus:ring-2 ring-accent placeholder:text-muted/50"
    />
  )
}

export interface ExerciseCardHandlers {
  onUpdateSet: (setId: string, patch: Partial<SetEntry>) => void
  onRemoveSet: (setId: string) => void
  onAddSet: () => void
  onToggleSet?: (setId: string) => void
  onUpdate: (patch: Partial<WorkoutExercise>) => void
  onRemove: () => void
  onMove: (dir: -1 | 1) => void
  onLinkNext?: () => void
  onUnlink?: () => void
}

export function ExerciseCard({ we, exercise, previous, mode, isFirst, isLast, h, superset, recordIds }: {
  we: WorkoutExercise
  exercise?: Exercise
  previous?: SetEntry[]
  /** live = séance en cours ; template = routine ou modification d'une séance passée. */
  mode: 'live' | 'template'
  isFirst: boolean
  isLast: boolean
  h: ExerciseCardHandlers
  superset?: SupersetInfo
  /** Séries qui battent un record (affichées avec un trophée). */
  recordIds?: Set<string>
}) {
  const [menu, setMenu] = useState(false)
  const [plates, setPlates] = useState(false)
  const u = useUnits()
  const showRpe = useSettings((s) => s.showRpe) && (exercise?.type ?? 'weight_reps') !== 'distance_duration'
  const [showNotes, setShowNotes] = useState(!!we.notes)
  const type = exercise?.type ?? 'weight_reps'
  const live = mode === 'live'
  let workingIdx = 0

  const cols = {
    gridTemplateColumns: [
      '2rem', 'minmax(0,1fr)',
      ...(type === 'duration' ? ['5.5rem'] : ['3.75rem', '3.25rem']),
      ...(showRpe ? ['2.5rem'] : []),
      '2.25rem', '1.5rem',
    ].join(' '),
  }
  const lastWeight = [...we.sets].reverse().find((s) => s.weight)?.weight

  return (
    <div className={`bg-surface border border-line/60 overflow-visible ${superset ? `border-l-4 border-l-fg/70 ${superset.isFirst ? 'rounded-t-2xl' : 'rounded-t-md'} ${superset.isLast ? 'rounded-b-2xl' : 'rounded-b-md'}` : 'rounded-2xl'}`}>
      <div className="flex items-start gap-2 px-4 pt-3 pb-2">
        <div className="flex-1 min-w-0">
          {superset && <div className="text-[11px] uppercase tracking-wide text-muted font-semibold">Superset {superset.label}</div>}
          <Link to={`/exercises/${we.exerciseId}`} className="font-semibold text-fg truncate block">
            {exercise?.name ?? 'Exercice supprimé'}
          </Link>
          <label className="relative text-xs text-muted flex items-center gap-1 mt-0.5 w-fit cursor-pointer">
            <Timer size={12} /> Repos : {we.restSec ? formatClock(we.restSec) : 'désactivé'}
            {/* Sélecteur natif invisible par-dessus le libellé : la roue de sélection du téléphone s'ouvre au toucher. */}
            <select
              aria-label="Temps de repos" value={we.restSec}
              onChange={(e) => h.onUpdate({ restSec: Number(e.target.value) })}
              className="absolute inset-0 opacity-0 cursor-pointer"
            >
              {restOptionsWith(we.restSec).map((s) => <option key={s} value={s}>{s ? formatClock(s) : 'Désactivé'}</option>)}
            </select>
          </label>
        </div>
        <div className="relative">
          <button onClick={() => setMenu((m) => !m)} className="p-1.5 -mr-1.5 rounded-full hover:bg-surface-2" aria-label="Options">
            <MoreVertical size={18} />
          </button>
          {menu && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
              <div className="absolute right-0 top-9 z-40 w-60 bg-surface-2 border border-line rounded-xl shadow-xl py-1 text-sm">
                <MenuItem icon={<StickyNote size={16} />} onClick={() => { setShowNotes(true); setMenu(false) }}>Ajouter une note</MenuItem>
                {!isLast && h.onLinkNext && <MenuItem icon={<Link2 size={16} />} onClick={() => { h.onLinkNext?.(); setMenu(false) }}>Superset avec le suivant</MenuItem>}
                {superset && h.onUnlink && <MenuItem icon={<Link2Off size={16} />} onClick={() => { h.onUnlink?.(); setMenu(false) }}>Retirer du superset</MenuItem>}
                {type === 'weight_reps' && <MenuItem icon={<Calculator size={16} />} onClick={() => { setPlates(true); setMenu(false) }}>Calculateur de disques</MenuItem>}
                {!isFirst && <MenuItem icon={<ArrowUp size={16} />} onClick={() => { h.onMove(-1); setMenu(false) }}>Monter</MenuItem>}
                {!isLast && <MenuItem icon={<ArrowDown size={16} />} onClick={() => { h.onMove(1); setMenu(false) }}>Descendre</MenuItem>}
                <MenuItem icon={<Trash2 size={16} />} danger onClick={() => { setMenu(false); h.onRemove() }}>Retirer l'exercice</MenuItem>
              </div>
            </>
          )}
        </div>
      </div>

      {showNotes && (
        <div className="px-4 pb-2">
          <textarea
            value={we.notes ?? ''} onChange={(e) => h.onUpdate({ notes: e.target.value })}
            placeholder="Notes (réglage machine, sensations…)" rows={2}
            className="w-full text-sm bg-surface-2 rounded-lg px-3 py-2 outline-none resize-none"
          />
        </div>
      )}

      <div className="px-2 pb-2">
        <div style={cols} className="grid gap-1.5 items-center px-2 py-1 text-[11px] uppercase tracking-wide text-muted">
          <div className="text-center">Série</div>
          <div className="truncate">{live ? (showRpe ? 'Préc.' : 'Précédent') : ''}</div>
          {type === 'weight_reps' && <><div className="text-center">{u.weight}</div><div className="text-center">Reps</div></>}
          {type === 'bodyweight_reps' && <><div className="text-center">+{u.weight}</div><div className="text-center">Reps</div></>}
          {type === 'distance_duration' && <><div className="text-center">{u.distance}</div><div className="text-center">Durée</div></>}
          {type === 'duration' && <div className="text-center">Durée</div>}
          {showRpe && <div className="text-center">RPE</div>}
          <div className="text-center">{live ? <Check size={14} className="mx-auto" /> : ''}</div>
          <div />
        </div>
        {we.sets.map((s, i) => {
          const badge = KIND_BADGE[s.kind]
          const n = s.kind === 'warmup' ? null : ++workingIdx
          const prev = previous?.[i]
          const done = live && s.done
          return (
            <div key={s.id} style={cols} className={`grid gap-1.5 items-center px-2 py-1 rounded-lg ${done ? 'bg-success/15' : ''}`}>
              <button
                title={`${badge.title} (toucher pour changer)`}
                onClick={() => h.onUpdateSet(s.id, { kind: KIND_ORDER[(KIND_ORDER.indexOf(s.kind) + 1) % KIND_ORDER.length] })}
                className={`flex justify-center font-semibold text-sm ${recordIds?.has(s.id) ? 'text-warn' : badge.cls}`}
              >
                {recordIds?.has(s.id) ? <Trophy size={16} aria-label="Record" /> : badge.label || n}
              </button>
              <button
                disabled={!live || !prev}
                onClick={() => prev && h.onUpdateSet(s.id, {
                  weight: prev.weight, reps: prev.reps, durationSec: prev.durationSec, distanceKm: prev.distanceKm,
                })}
                className="text-left text-xs text-muted truncate"
              >
                {live ? describeSet(prev, type) : ''}
              </button>
              {(type === 'weight_reps' || type === 'bodyweight_reps') && (
                <>
                  <NumInput value={s.weight != null ? u.w(s.weight) : undefined} placeholder={prev?.weight != null ? formatNumber(u.w(prev.weight), 2) : '0'} onChange={(v) => h.onUpdateSet(s.id, { weight: v != null ? u.wIn(v) : v })} />
                  <NumInput value={s.reps} decimals={false} placeholder={prev?.reps != null ? String(prev.reps) : '0'} onChange={(v) => h.onUpdateSet(s.id, { reps: v != null ? Math.round(v) : v })} />
                </>
              )}
              {type === 'distance_duration' && (
                <>
                  <NumInput value={s.distanceKm != null ? u.d(s.distanceKm) : undefined} placeholder="0" onChange={(v) => h.onUpdateSet(s.id, { distanceKm: v != null ? u.dIn(v) : v })} />
                  <DurationInput value={s.durationSec} onChange={(v) => h.onUpdateSet(s.id, { durationSec: v })} />
                </>
              )}
              {type === 'duration' && <DurationInput value={s.durationSec} onChange={(v) => h.onUpdateSet(s.id, { durationSec: v })} />}
              {showRpe && (
                <NumInput value={s.rpe} placeholder="–" className="text-sm"
                  onChange={(v) => h.onUpdateSet(s.id, { rpe: v == null ? undefined : Math.min(10, Math.max(1, v)) })} />
              )}
              {live ? (
                <button
                  onClick={() => {
                    // Valider une série vide reprend les valeurs affichées en indice (séance précédente).
                    if (!s.done && prev && s.weight == null && s.reps == null && s.durationSec == null && s.distanceKm == null) {
                      h.onUpdateSet(s.id, { weight: prev.weight, reps: prev.reps, durationSec: prev.durationSec, distanceKm: prev.distanceKm })
                    }
                    h.onToggleSet?.(s.id)
                  }}
                  className={`h-8 rounded-lg flex items-center justify-center ${s.done ? 'bg-success text-on-accent' : 'bg-surface-2 text-muted'}`}
                  aria-label="Valider la série"
                >
                  <Check size={18} />
                </button>
              ) : <div />}
              <button onClick={() => h.onRemoveSet(s.id)} className="text-muted/60 hover:text-danger flex justify-center" aria-label="Supprimer la série">
                <X size={16} />
              </button>
            </div>
          )
        })}
        <PlateCalculator open={plates} onClose={() => setPlates(false)} initialWeight={lastWeight} exerciseId={we.exerciseId} />
        <button onClick={h.onAddSet} className="mt-1 w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-surface-2 text-sm font-medium hover:bg-line">
          <Plus size={16} /> Ajouter une série
        </button>
      </div>
    </div>
  )
}

function MenuItem({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-2.5 px-3 py-2 hover:bg-line ${danger ? 'text-danger' : ''}`}>
      {icon}{children}
    </button>
  )
}
