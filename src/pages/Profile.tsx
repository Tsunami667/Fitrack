import { ChevronRight, ClipboardCopy, ClipboardPaste, Download, Ruler, Upload } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { useMemo, useRef, useState } from 'react'
import { Bars, Segmented } from '../components/Charts'
import { Card, PageHeader } from '../components/ui'
import { exportData, importData, type BackupFile } from '../db/db'
import { MUSCLE_LABELS, restOptionsWith, formatClock, formatDuration, formatNumber, formatShortDate, formatVolume } from '../lib/format'
import { useExerciseMap, useWorkouts } from '../lib/hooks'
import { setsPerMuscle, weekStreak, weeklyBuckets, workoutVolume } from '../lib/stats'
import { useSettings, type Theme } from '../store/settings'
import { getUnits } from '../lib/units'

type Chart = 'workouts' | 'volume' | 'duration'

export default function Profile() {
  const workouts = useWorkouts() ?? []
  const exercises = useExerciseMap()
  const settings = useSettings()
  const [chart, setChart] = useState<Chart>('workouts')
  const fileRef = useRef<HTMLInputElement>(null)
  const lastWeight = useLiveQuery(() => db.measurements.orderBy('date').reverse().filter((m) => m.weightKg != null).first(), [])

  const weeks = useMemo(() => weeklyBuckets(workouts, 12), [workouts])
  const muscles = useMemo(() => {
    const since = Date.now() - 30 * 86400000
    const m = setsPerMuscle(workouts.filter((w) => w.startedAt >= since), exercises)
    return Object.entries(m).sort((a, b) => b[1] - a[1])
  }, [workouts, exercises])
  const maxMuscle = Math.max(1, ...muscles.map(([, v]) => v))

  const totals = {
    count: workouts.length,
    volume: workouts.reduce((a, w) => a + workoutVolume(w), 0),
    time: workouts.reduce((a, w) => a + (w.endedAt - w.startedAt) / 1000, 0),
    streak: weekStreak(workouts),
  }

  const chartData = weeks.map((b) => ({
    x: formatShortDate(b.weekStart),
    y: chart === 'workouts' ? b.workouts : chart === 'volume' ? Math.round(b.volume) : Math.round(b.durationSec / 60),
  }))
  const chartFmt = chart === 'workouts' ? (v: number) => `${v}` : chart === 'volume' ? formatVolume : (v: number) => `${v} min`

  const doExport = async () => {
    const data = await exportData()
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `fitrack-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const copyBackup = async () => {
    const text = JSON.stringify(await exportData())
    try {
      await navigator.clipboard.writeText(text)
      alert('Sauvegarde copiée. Colle-la dans une note pour la garder en lieu sûr.')
    } catch {
      prompt('Copie ce texte et garde-le dans une note :', text)
    }
  }
  const pasteBackup = async () => {
    let text = ''
    try { text = await navigator.clipboard.readText() } catch { /* lecture refusée */ }
    if (!text.trim().startsWith('{')) text = prompt('Colle ici le texte de ta sauvegarde :') ?? ''
    if (text.trim()) await restore(text)
  }
  const restore = async (text: string) => {
    try {
      const data = JSON.parse(text) as BackupFile
      const withSettings = data.settings ? ', tes réglages (unités, barres…)' : ''
      if (!confirm(`Restaurer ${data.workouts?.length ?? 0} séances, ${data.routines?.length ?? 0} routines${withSettings} ? Les séances déjà présentes sont conservées.`)) return
      await importData(data)
      alert(`Restauration terminée : ${data.workouts?.length ?? 0} séances, ${data.routines?.length ?? 0} routines${data.settings ? ' et tes réglages' : ''}.`)
    } catch (e) {
      alert(`Restauration impossible : ${e instanceof SyntaxError ? 'texte de sauvegarde invalide' : (e as Error).message}`)
    }
  }
  const doImport = async (f: File) => restore(await f.text())
  return (
    <>
      <PageHeader title="Profil & stats" />
      <div className="max-w-2xl mx-auto p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {[
            ['Séances', totals.count],
            ['Volume total', formatVolume(totals.volume)],
            ["Temps d'entraînement", formatDuration(totals.time)],
            ['Série en cours', `${totals.streak} sem.`],
          ].map(([k, v]) => (
            <Card key={k} className="p-4">
              <div className="text-xs text-muted">{k}</div>
              <div className="text-xl font-bold mt-0.5">{v}</div>
            </Card>
          ))}
        </div>

        <Link to="/body" className="flex items-center gap-3 bg-surface rounded-2xl border border-line/60 p-4">
          <div className="w-10 h-10 rounded-full bg-surface-2 flex items-center justify-center"><Ruler size={18} /></div>
          <div className="flex-1">
            <div className="font-semibold">Mesures corporelles</div>
            <div className="text-xs text-muted">{lastWeight?.weightKg != null ? `Dernier poids : ${getUnits().fmtW(lastWeight.weightKg, 1)}` : 'Poids, masse grasse, mensurations'}</div>
          </div>
          <ChevronRight size={18} className="text-muted" />
        </Link>

        <Card className="p-4 space-y-3">
          <div className="font-semibold">12 dernières semaines</div>
          <Segmented value={chart} onChange={setChart} options={[
            { value: 'workouts', label: 'Séances' }, { value: 'volume', label: 'Volume' }, { value: 'duration', label: 'Durée' },
          ]} />
          <Bars data={chartData} format={chartFmt} name={chart === 'workouts' ? 'Séances' : chart === 'volume' ? 'Volume' : 'Durée'} />
        </Card>

        <Card className="p-4">
          <div className="font-semibold">Répartition musculaire</div>
          <div className="text-xs text-muted mb-3">Séries effectives sur 30 jours (muscles secondaires comptés pour ½)</div>
          {muscles.length === 0 ? <div className="text-sm text-muted">Pas encore de données.</div> : (
            <ul className="space-y-2">
              {muscles.map(([m, v]) => (
                <li key={m} className="grid grid-cols-[6.5rem_1fr_2.5rem] items-center gap-2 text-sm">
                  <span className="truncate">{MUSCLE_LABELS[m]}</span>
                  <div className="h-2 bg-surface-2 rounded-full overflow-hidden"><div className="h-full bg-accent rounded-full" style={{ width: `${(v / maxMuscle) * 100}%` }} /></div>
                  <span className="text-right text-muted tabular-nums">{formatNumber(v, 1)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4 space-y-4">
          <div className="font-semibold">Réglages</div>
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">Thème</span>
            <select
              value={settings.theme} onChange={(e) => settings.set({ theme: e.target.value as Theme })}
              className="bg-surface-2 rounded-lg px-3 py-1.5 outline-none"
            >
              <option value="dark">Sombre</option>
              <option value="light">Clair</option>
              <option value="system">Comme le téléphone</option>
            </select>
          </label>
          <UnitSelect label="Poids" value={settings.weightUnit} onChange={(v) => settings.set({ weightUnit: v })}
            options={[['kg', 'Kilogrammes (kg)'], ['lb', 'Livres (lb)']]} />
          <UnitSelect label="Distance" value={settings.distanceUnit} onChange={(v) => settings.set({ distanceUnit: v })}
            options={[['km', 'Kilomètres (km)'], ['mi', 'Miles (mi)']]} />
          <UnitSelect label="Mensurations" value={settings.lengthUnit} onChange={(v) => settings.set({ lengthUnit: v })}
            options={[['cm', 'Centimètres (cm)'], ['in', 'Pouces (in)']]} />
          <label className="flex items-center justify-between gap-3">
            <span className="text-sm">Repos par défaut</span>
            <select
              value={settings.defaultRestSec} onChange={(e) => settings.set({ defaultRestSec: Number(e.target.value) })}
              className="bg-surface-2 rounded-lg px-3 py-1.5 outline-none"
            >
              {restOptionsWith(settings.defaultRestSec).map((s) => <option key={s} value={s}>{s ? formatClock(s) : 'Désactivé'}</option>)}
            </select>
          </label>
          <Toggle label="Lancer le minuteur à chaque série validée" checked={settings.autoStartRest} onChange={(v) => settings.set({ autoStartRest: v })} />
          <Toggle label="Afficher la colonne RPE (effort perçu 1-10)" checked={settings.showRpe} onChange={(v) => settings.set({ showRpe: v })} />
          <Toggle label="Vibrer à la fin du repos" checked={settings.vibrate} onChange={(v) => settings.set({ vibrate: v })} />
        </Card>

        <Card className="p-4 space-y-3">
          <div className="font-semibold">Données</div>
          <p className="text-xs text-muted">Tout est stocké uniquement sur cet appareil. Fais régulièrement une sauvegarde : copie-la dans une note, ou exporte un fichier.</p>
          <div className="grid grid-cols-2 gap-3">
            <button onClick={copyBackup} className="flex items-center justify-center gap-2 bg-accent text-on-accent font-medium rounded-xl py-2.5 text-sm"><ClipboardCopy size={16} />Copier</button>
            <button onClick={pasteBackup} className="flex items-center justify-center gap-2 bg-surface-2 rounded-xl py-2.5 text-sm"><ClipboardPaste size={16} />Restaurer</button>
            <button onClick={doExport} className="flex items-center justify-center gap-2 bg-surface-2 rounded-xl py-2.5 text-sm"><Download size={16} />Exporter</button>
            <button onClick={() => fileRef.current?.click()} className="flex items-center justify-center gap-2 bg-surface-2 rounded-xl py-2.5 text-sm"><Upload size={16} />Importer</button>
          </div>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = '' }} />
        </Card>

        <div className="flex justify-center gap-4 text-xs text-muted pt-2">
          <a href="confidentialite.html" className="underline">Confidentialité</a>
          <a href="conditions.html" className="underline">Conditions d'utilisation</a>
          <span>v{__APP_VERSION__}</span>
        </div>
        <p className="text-center text-[11px] text-muted/70">Photos d'exercices : free-exercise-db (domaine public) et Wikimedia Commons (auteurs crédités sous chaque photo). Schémas musculaires : react-native-body-highlighter (MIT).</p>
      </div>
    </>
  )
}

function UnitSelect<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void
}) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="bg-surface-2 rounded-lg px-3 py-1.5 outline-none">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 cursor-pointer">
      <span className="text-sm">{label}</span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={`w-11 h-6 rounded-full relative transition shrink-0 ${checked ? 'bg-success' : 'bg-line'}`}>
        <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${checked ? 'left-5.5' : 'left-0.5'}`} />
      </button>
    </label>
  )
}
