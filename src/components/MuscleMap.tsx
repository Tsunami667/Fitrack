import type { Exercise, MuscleGroup } from '../db/types'

/**
 * Carte musculaire originale (face / dos), dessinée en SVG.
 * Seule la moitié gauche est décrite : la moitié droite est obtenue par symétrie.
 */
type Shape = { m?: MuscleGroup; d: string }

const W = 120
const mirror = `matrix(-1 0 0 1 ${W} 0)`

// Parties communes non musculaires (tête, mains, genoux, pieds).
const SKIN: string[] = [
  'M60 4 C52 4 48 11 48 19 C48 28 53 34 60 34 Z', // tête (moitié)
  'M55 33 L60 33 L60 42 L54 42 Z', // cou
  'M28.5 124 C25 126 24 133 27 137 C30 139 33 135 33 130 L32 124 Z', // main
  'M48 182 C46 186 47 191 50 192 L55 192 C57 189 57 185 56 182 Z', // genou
  'M46 238 C43 241 43 246 48 247 L56 247 L56 238 Z', // pied
]

const FRONT: Shape[] = [
  { m: 'trapezes', d: 'M54 40 L60 42 L60 44 L46 46 C49 43 51 41 54 40 Z' },
  { m: 'epaules', d: 'M45 46 C38 45 32 49 30 56 C29 61 31 65 34 66 C37 60 41 55 46 52 Z' },
  { m: 'pectoraux', d: 'M59 47 L47 49 C42 53 39 60 41 66 C45 72 53 73 59 70 Z' },
  { m: 'biceps', d: 'M34 68 C30 72 28 80 29 88 C30 92 33 93 36 90 C38 83 39 75 38 68 Z' },
  { m: 'avant-bras', d: 'M29 94 C26 102 25 112 27 122 L32 122 C34 113 36 103 36 95 C34 93 31 92 29 94 Z' },
  { m: 'abdos', d: 'M52 75 L59 75 L59 84 L52 84 Z' },
  { m: 'abdos', d: 'M52 86 L59 86 L59 96 L52 96 Z' },
  { m: 'abdos', d: 'M52 98 L59 98 L59 110 L53 110 Z' },
  { m: 'abdos', d: 'M50 74 C45 84 45 100 49 112 L50.5 112 L50.5 74 Z' }, // obliques
  { d: 'M48 114 L60 114 L60 124 L51 124 Z' }, // bassin
  { m: 'quadriceps', d: 'M50 126 C44 138 42 156 45 172 C47 179 52 181 56 178 C59 165 60 145 59 127 Z' },
  { m: 'mollets', d: 'M47 194 C44 205 44 220 47 234 L54 234 C56 220 57 205 55 194 Z' },
]

const BACK: Shape[] = [
  { m: 'trapezes', d: 'M60 36 L54 40 L44 47 L52 52 L60 76 Z' },
  { m: 'epaules', d: 'M44 47 C38 46 32 50 30 56 C29 61 31 65 34 66 C37 61 41 57 46 54 Z' },
  { m: 'dos', d: 'M58 58 L52 54 L46 56 C42 64 43 76 47 86 C51 92 55 95 58 96 Z' },
  { m: 'triceps', d: 'M34 68 C30 72 28 80 29 88 C30 92 33 93 36 90 C38 83 39 75 38 68 Z' },
  { m: 'avant-bras', d: 'M29 94 C26 102 25 112 27 122 L32 122 C34 113 36 103 36 95 C34 93 31 92 29 94 Z' },
  { m: 'lombaires', d: 'M53 97 L59.2 99 L59.2 114 L51 114 C51 108 52 102 53 97 Z' },
  { m: 'fessiers', d: 'M59.5 116 L50 116 C45 120 44 130 48 136 C52 139 57 138 59.5 134 Z' },
  { m: 'ischios', d: 'M49 139 C44 150 43 164 46 178 L56 178 C58 165 59 151 58 140 C55 141 52 141 49 139 Z' },
  { m: 'mollets', d: 'M46 194 C41 204 41 216 45 226 C47 230 50 232 52 232 C55 225 57 210 56 196 C53 193 49 192 46 194 Z' },
]

const BACK_MUSCLES: MuscleGroup[] = ['dos', 'triceps', 'lombaires', 'fessiers', 'ischios', 'trapezes', 'mollets']

/** Muscles mis en valeur : cardio et corps entier sont répartis sur les grands groupes. */
function expand(m: MuscleGroup): MuscleGroup[] {
  if (m === 'corps-entier') return ['quadriceps', 'fessiers', 'ischios', 'dos', 'epaules', 'abdos', 'pectoraux']
  if (m === 'cardio') return ['quadriceps', 'ischios', 'mollets', 'fessiers']
  return [m]
}

export function musclesOf(ex: Pick<Exercise, 'muscle' | 'secondary'>) {
  const primary = new Set(expand(ex.muscle))
  const secondary = new Set((ex.secondary ?? []).flatMap(expand).filter((m) => !primary.has(m)))
  return { primary, secondary }
}

function Figure({ shapes, primary, secondary, label, viewBox = `0 0 ${W} 250`, className = 'h-full w-auto' }: {
  shapes: Shape[]; primary: Set<MuscleGroup>; secondary: Set<MuscleGroup>; label?: string; viewBox?: string; className?: string
}) {
  const fill = (m?: MuscleGroup) =>
    !m ? 'var(--muscle-skin)'
      : primary.has(m) ? 'var(--muscle-primary)'
        : secondary.has(m) ? 'var(--muscle-secondary)'
          : 'var(--muscle-base)'
  const half = (
    <>
      {SKIN.map((d, i) => <path key={`s${i}`} d={d} fill="var(--muscle-skin)" />)}
      {shapes.map((s, i) => <path key={i} d={s.d} fill={fill(s.m)} />)}
    </>
  )
  return (
    <svg viewBox={viewBox} role="img" aria-label={label} className={className}>
      <g>{half}</g>
      <g transform={mirror}>{half}</g>
    </svg>
  )
}

/** Vue complète (face + dos) avec légende. */
export function MuscleMap({ exercise }: { exercise: Pick<Exercise, 'muscle' | 'secondary'> }) {
  const { primary, secondary } = musclesOf(exercise)
  return (
    <div>
      <div className="flex justify-center gap-6 h-56">
        <Figure shapes={FRONT} primary={primary} secondary={secondary} label="Vue de face" />
        <Figure shapes={BACK} primary={primary} secondary={secondary} label="Vue de dos" />
      </div>
      <div className="flex justify-center gap-4 mt-3 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: 'var(--muscle-primary)' }} />Principal</span>
        {secondary.size > 0 && <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: 'var(--muscle-secondary)' }} />Secondaire</span>}
      </div>
    </div>
  )
}

/** Cadrage de la miniature selon la zone du muscle principal. */
function thumbViewBox(m: MuscleGroup): string {
  if (m === 'cardio') return '10 108 100 136'
  if (m === 'corps-entier') return '20 30 80 170'
  if (m === 'mollets') return '16 158 88 88'
  if (m === 'quadriceps' || m === 'ischios' || m === 'fessiers') return '16 108 88 88'
  return '16 34 88 88'
}

/** Miniature zoomée sur la zone travaillée (vue de face ou de dos selon le muscle principal). */
export function MuscleThumb({ exercise, className = '' }: { exercise: Pick<Exercise, 'muscle' | 'secondary'>; className?: string }) {
  const { primary, secondary } = musclesOf(exercise)
  const back = BACK_MUSCLES.includes(exercise.muscle)
  return (
    <div className={`rounded-xl bg-surface-2 overflow-hidden shrink-0 ${className}`}>
      <Figure shapes={back ? BACK : FRONT} primary={primary} secondary={secondary}
        viewBox={thumbViewBox(exercise.muscle)} className="w-full h-full" />
    </div>
  )
}
