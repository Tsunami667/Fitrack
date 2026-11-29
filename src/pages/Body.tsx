import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Ruler, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { RANGE_OPTIONS, Segmented, TrendLine, inRange, type Range } from '../components/Charts'
import { Button, Card, Empty, PageHeader, Sheet } from '../components/ui'
import { db } from '../db/db'
import type { BodyMeasurement } from '../db/types'
import { formatDate, formatNumber, formatShortDate, parseNum, uid } from '../lib/format'
import { useUnits, type Units } from '../lib/units'

type Key = Exclude<keyof BodyMeasurement, 'id' | 'date' | 'notes'>

const METRICS: { key: Key; label: string }[] = [
  { key: 'weightKg', label: 'Poids' },
  { key: 'bodyFatPct', label: 'Masse grasse' },
  { key: 'waistCm', label: 'Tour de taille' },
  { key: 'chestCm', label: 'Poitrine' },
  { key: 'armCm', label: 'Bras' },
  { key: 'thighCm', label: 'Cuisse' },
  { key: 'hipsCm', label: 'Hanches' },
  { key: 'neckCm', label: 'Cou' },
]

/** Unité affichée et conversions (stockage en kg / cm / %). */
const unitOf = (k: Key, u: Units) => (k === 'weightKg' ? u.weight : k === 'bodyFatPct' ? '%' : u.length)
const toDisplay = (k: Key, v: number, u: Units) => (k === 'weightKg' ? u.w(v) : k === 'bodyFatPct' ? v : u.len(v))
const fromDisplay = (k: Key, v: number, u: Units) => (k === 'weightKg' ? u.wIn(v) : k === 'bodyFatPct' ? v : u.lenIn(v))

const toDateInput = (ts: number) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function BodyPage() {
  const u = useUnits()
  const entries = useLiveQuery(() => db.measurements.orderBy('date').toArray(), []) ?? []
  const [editing, setEditing] = useState<BodyMeasurement | 'new' | null>(null)
  const [range, setRange] = useState<Range>('3m')
  const available = METRICS.filter((m) => entries.some((e) => e[m.key] != null))
  const [metric, setMetric] = useState<Key>('weightKg')
  const current = available.find((m) => m.key === metric) ?? available[0]

  const points = useMemo(() => current
    ? entries.filter((e) => e[current.key] != null && inRange(e.date, range))
      .map((e) => ({ x: formatShortDate(e.date), y: toDisplay(current.key, e[current.key] as number, u) }))
    : [], [entries, current, range, u])

  const latest = (k: Key) => [...entries].reverse().find((e) => e[k] != null)
  const weight = latest('weightKg')
  const monthAgo = [...entries].reverse().find((e) => e.weightKg != null && e.date <= Date.now() - 30 * 86400000)
  const delta = weight?.weightKg != null && monthAgo?.weightKg != null ? weight.weightKg - monthAgo.weightKg : null

  return (
    <>
      <PageHeader title="Mesures corporelles" back right={
        <button onClick={() => setEditing('new')} className="p-2 rounded-full hover:bg-surface" aria-label="Ajouter"><Plus size={22} /></button>
      } />
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        {entries.length === 0 ? (
          <Card><Empty icon={<Ruler size={22} />} title="Aucune mesure">
            Suis ton poids et tes mensurations pour voir l'évolution de ton physique.
            <Button className="mt-4 mx-auto" onClick={() => setEditing('new')}><Plus size={16} />Ajouter une mesure</Button>
          </Empty></Card>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Card className="p-4">
                <div className="text-xs text-muted">Poids actuel</div>
                <div className="text-2xl font-bold">{weight?.weightKg != null ? u.fmtW(weight.weightKg, 1) : '—'}</div>
                {delta != null && <div className="text-xs text-muted mt-0.5">{delta > 0 ? '+' : ''}{u.fmtW(delta, 1)} sur 30 j</div>}
              </Card>
              <Card className="p-4">
                <div className="text-xs text-muted">Masse grasse</div>
                <div className="text-2xl font-bold">{latest('bodyFatPct')?.bodyFatPct != null ? `${formatNumber(latest('bodyFatPct')!.bodyFatPct!, 1)} %` : '—'}</div>
              </Card>
            </div>

            {current && (
              <Card className="p-4 space-y-3">
                <select value={current.key} onChange={(e) => setMetric(e.target.value as Key)}
                  className="bg-surface-2 rounded-lg px-3 py-1.5 outline-none font-semibold">
                  {available.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
                </select>
                <Segmented value={range} onChange={setRange} options={RANGE_OPTIONS} />
                {points.length ? (
                  <TrendLine data={points} name={current.label} format={(v) => `${formatNumber(v, 1)}`} />
                ) : <div className="text-sm text-muted text-center py-8">Pas de mesure sur cette période.</div>}
              </Card>
            )}

            <section>
              <h2 className="font-semibold mb-2">Historique</h2>
              <div className="space-y-2">
                {[...entries].reverse().map((e) => (
                  <button key={e.id} onClick={() => setEditing(e)} className="w-full text-left bg-surface rounded-2xl border border-line/60 p-4">
                    <div className="text-sm font-medium">{formatDate(e.date)}</div>
                    <div className="text-sm text-muted mt-1 flex flex-wrap gap-x-3">
                      {METRICS.filter((m) => e[m.key] != null).map((m) => (
                        <span key={m.key}>{m.label} : {formatNumber(toDisplay(m.key, e[m.key] as number, u), 1)} {unitOf(m.key, u)}</span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}
      </div>
      <MeasurementForm entry={editing} onClose={() => setEditing(null)} />
    </>
  )
}

function MeasurementForm({ entry, onClose }: { entry: BodyMeasurement | 'new' | null; onClose: () => void }) {
  const u = useUnits()
  const [date, setDate] = useState('')
  const [values, setValues] = useState<Record<string, string>>({})
  const [notes, setNotes] = useState('')
  const existing = entry && entry !== 'new' ? entry : null

  useEffect(() => {
    if (!entry) return
    setDate(toDateInput(existing?.date ?? Date.now()))
    setValues(Object.fromEntries(METRICS.map((m) => [m.key, existing?.[m.key] != null ? String(toDisplay(m.key, existing[m.key] as number, u)).replace('.', ',') : ''])))
    setNotes(existing?.notes ?? '')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry, existing])

  const save = async () => {
    const [y, mo, d] = date.split('-').map(Number)
    if (!y) return alert('Date invalide.')
    const parsed = Object.fromEntries(METRICS.map((m) => {
      const v = parseNum(values[m.key] ?? '')
      return [m.key, v == null ? undefined : fromDisplay(m.key, v, u)]
    }))
    if (Object.values(parsed).every((v) => v == null)) return alert('Renseigne au moins une mesure.')
    await db.measurements.put({
      id: existing?.id ?? uid(), date: new Date(y, mo - 1, d, 12).getTime(), ...parsed, notes: notes.trim() || undefined,
    } as BodyMeasurement)
    onClose()
  }
  const remove = async () => {
    if (!existing || !confirm('Supprimer cette mesure ?')) return
    await db.measurements.delete(existing.id)
    onClose()
  }

  const field = 'w-full bg-surface-2 rounded-xl px-3 py-2 outline-none focus:ring-2 ring-accent'
  return (
    <Sheet open={!!entry} onClose={onClose} title={existing ? 'Modifier la mesure' : 'Nouvelle mesure'}>
      <div className="p-4 space-y-3">
        <label className="block"><span className="text-xs text-muted">Date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} /></label>
        <div className="grid grid-cols-2 gap-3">
          {METRICS.map((m) => (
            <label key={m.key} className="block"><span className="text-xs text-muted">{m.label} ({unitOf(m.key, u)})</span>
              <input inputMode="decimal" value={values[m.key] ?? ''} placeholder="—"
                onChange={(e) => setValues((v) => ({ ...v, [m.key]: e.target.value.replace(/[^0-9.,]/g, '') }))} className={field} />
            </label>
          ))}
        </div>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Notes" className={`${field} resize-none text-sm`} />
        <Button className="w-full" onClick={save}>Enregistrer</Button>
        {existing && <Button variant="danger" className="w-full" onClick={remove}><Trash2 size={16} />Supprimer</Button>}
      </div>
    </Sheet>
  )
}
