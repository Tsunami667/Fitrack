import { useEffect, useState } from 'react'
import { DEFAULT_PLATES, platesPerSide } from '../lib/plates'
import { formatNumber, parseNum } from '../lib/format'
import { useSettings } from '../store/settings'
import { Sheet } from './ui'

const PLATE_HEIGHT: Record<number, number> = { 25: 100, 20: 92, 15: 82, 10: 70, 5: 56, 2.5: 44, 1.25: 36 }

export function PlateCalculator({ open, onClose, initialWeight }: { open: boolean; onClose: () => void; initialWeight?: number }) {
  const bar = useSettings((s) => s.barWeight)
  const setSettings = useSettings((s) => s.set)
  const [raw, setRaw] = useState('')
  useEffect(() => { if (open) setRaw(initialWeight ? String(initialWeight).replace('.', ',') : '') }, [open, initialWeight])
  const target = parseNum(raw) ?? 0
  const r = platesPerSide(target, bar)

  return (
    <Sheet open={open} onClose={onClose} title="Calculateur de disques">
      <div className="p-4 space-y-5">
        <div className="flex gap-3">
          <label className="flex-1">
            <span className="text-xs text-muted">Charge totale (kg)</span>
            <input
              inputMode="decimal" value={raw} autoFocus onFocus={(e) => e.target.select()}
              onChange={(e) => setRaw(e.target.value.replace(/[^0-9.,]/g, ''))}
              className="w-full text-2xl font-bold bg-surface-2 rounded-xl px-3 py-2 outline-none"
            />
          </label>
          <label>
            <span className="text-xs text-muted">Barre</span>
            <select value={bar} onChange={(e) => setSettings({ barWeight: Number(e.target.value) })}
              className="block text-2xl font-bold bg-surface-2 rounded-xl px-3 py-2 outline-none">
              {[20, 15, 10, 7, 0].map((b) => <option key={b} value={b}>{b} kg</option>)}
            </select>
          </label>
        </div>

        <div className="flex items-center justify-center gap-1 h-28 bg-surface-2 rounded-xl px-3 overflow-hidden">
          <div className="h-3 w-10 bg-muted/60 rounded-l" />
          {r.perSide.length === 0 && <div className="text-sm text-muted px-3">Barre seule</div>}
          {r.perSide.map((p, i) => (
            <div key={i} className="w-6 rounded bg-fg text-bg flex items-center justify-center text-[10px] font-bold [writing-mode:vertical-rl]"
              style={{ height: PLATE_HEIGHT[p] ?? 40 }}>
              {formatNumber(p, 2)}
            </div>
          ))}
          <div className="h-3 flex-1 bg-muted/60 rounded-r" />
        </div>

        <div className="text-center">
          <div className="text-sm text-muted">De chaque côté</div>
          <div className="text-lg font-semibold">
            {r.perSide.length ? r.perSide.map((p) => formatNumber(p, 2)).join(' + ') + ' kg' : '—'}
          </div>
          {r.remainder > 0 && (
            <div className="text-sm text-warn mt-1">Charge la plus proche : {formatNumber(r.achieved, 2)} kg (il manque {formatNumber(r.remainder, 2)} kg)</div>
          )}
        </div>
        <p className="text-xs text-muted text-center">Disques disponibles : {DEFAULT_PLATES.map((p) => formatNumber(p, 2)).join(', ')} kg</p>
      </div>
    </Sheet>
  )
}
