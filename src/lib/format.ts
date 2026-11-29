import { getUnits } from './units'

export const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

export function formatDuration(sec: number): string {
  sec = Math.max(0, Math.round(sec))
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h) return `${h}h${String(m).padStart(2, '0')}`
  if (m) return `${m}min${s ? ` ${String(s).padStart(2, '0')}s` : ''}`
  return `${s}s`
}

export function formatClock(sec: number): string {
  sec = Math.max(0, Math.round(sec))
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${m}:${ss}`
}

export function formatNumber(n: number, digits = 1): string {
  return n.toLocaleString('fr-FR', { maximumFractionDigits: digits })
}

/** Volume dans l'unité de poids choisie. */
export function formatVolume(kg: number): string {
  return getUnits().fmtVol(kg)
}

const dateFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
const shortFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' })
const timeFmt = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })

export const formatDate = (ts: number) => {
  const s = dateFmt.format(ts)
  return s.charAt(0).toUpperCase() + s.slice(1)
}
export const formatShortDate = (ts: number) => shortFmt.format(ts)
export const formatTime = (ts: number) => timeFmt.format(ts)

export function relativeDay(ts: number, now = Date.now()): string {
  const day = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000)
  const diff = day(now) - day(ts)
  if (diff === 0) return "Aujourd'hui"
  if (diff === 1) return 'Hier'
  if (diff < 7) return `Il y a ${diff} jours`
  return formatShortDate(ts)
}

export function defaultWorkoutName(ts = Date.now()): string {
  const h = new Date(ts).getHours()
  if (h < 11) return 'Séance du matin'
  if (h < 14) return 'Séance du midi'
  if (h < 18) return "Séance de l'après-midi"
  return 'Séance du soir'
}

/** Parse un nombre saisi avec virgule ou point ; undefined si vide. */
export function parseNum(v: string): number | undefined {
  if (v.trim() === '') return undefined
  const n = Number(v.replace(',', '.'))
  return Number.isFinite(n) ? n : undefined
}

export const MUSCLE_LABELS: Record<string, string> = {
  pectoraux: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps',
  'avant-bras': 'Avant-bras', quadriceps: 'Quadriceps', ischios: 'Ischios', fessiers: 'Fessiers',
  mollets: 'Mollets', abdos: 'Abdos', lombaires: 'Lombaires', trapezes: 'Trapèzes',
  'corps-entier': 'Corps entier', cardio: 'Cardio',
}

export const EQUIPMENT_LABELS: Record<string, string> = {
  barre: 'Barre', halteres: 'Haltères', machine: 'Machine', poulie: 'Poulie',
  'poids-du-corps': 'Poids du corps', kettlebell: 'Kettlebell', elastique: 'Élastique',
  smith: 'Smith machine', aucun: 'Aucun', autre: 'Autre',
}

export const TYPE_LABELS: Record<string, string> = {
  weight_reps: 'Charge × reps',
  bodyweight_reps: 'Poids du corps (reps)',
  duration: 'Durée',
  distance_duration: 'Distance + durée',
}

/** Temps de repos proposés : désactivé, puis toutes les 15 s jusqu'à 5:00. */
export const REST_OPTIONS = [0, ...Array.from({ length: 20 }, (_, i) => (i + 1) * 15)]

/** Options de repos, en gardant une valeur hors palier déjà enregistrée. */
export const restOptionsWith = (current: number) =>
  REST_OPTIONS.includes(current) ? REST_OPTIONS : [...REST_OPTIONS, current].sort((a, b) => a - b)
