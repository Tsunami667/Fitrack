import { useLayoutEffect, useRef, useState } from 'react'
import type { Exercise, MuscleGroup } from '../db/types'
import { BACK, BACK_OUTLINE, BACK_VIEWBOX, FRONT, FRONT_OUTLINE, FRONT_VIEWBOX } from './bodyData'

/** Correspondance entre nos groupes musculaires et les zones anatomiques du tracé. */
const SLUGS: Record<MuscleGroup, string[]> = {
  pectoraux: ['chest'],
  dos: ['upper-back'],
  epaules: ['deltoids'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  'avant-bras': ['forearm'],
  quadriceps: ['quadriceps'],
  ischios: ['hamstring'],
  fessiers: ['gluteal'],
  mollets: ['calves'],
  abdos: ['abs', 'obliques'],
  lombaires: ['lower-back'],
  trapezes: ['trapezius'],
  'corps-entier': [],
  cardio: [],
}
const SKIN = new Set(['head', 'hair', 'neck', 'hands', 'feet', 'ankles', 'knees'])
const BACK_MUSCLES: MuscleGroup[] = ['dos', 'triceps', 'lombaires', 'fessiers', 'ischios', 'trapezes', 'mollets']

/** Corps entier et cardio sont répartis sur les grands groupes. */
function expand(m: MuscleGroup): MuscleGroup[] {
  if (m === 'corps-entier') return ['quadriceps', 'fessiers', 'ischios', 'dos', 'epaules', 'abdos', 'pectoraux']
  if (m === 'cardio') return ['quadriceps', 'ischios', 'mollets', 'fessiers']
  return [m]
}

export function musclesOf(ex: Pick<Exercise, 'muscle' | 'secondary'>) {
  // Cardio n'est pas un muscle : si l'exercice précise ses muscles (natation, rameur…), ce sont eux qui travaillent.
  if (ex.muscle === 'cardio' && ex.secondary?.length) {
    return { primary: new Set(ex.secondary.flatMap((m) => SLUGS[m])), secondary: new Set<string>() }
  }
  const primary = new Set(expand(ex.muscle).flatMap((m) => SLUGS[m]))
  const secondary = new Set((ex.secondary ?? []).flatMap(expand).flatMap((m) => SLUGS[m]).filter((s) => !primary.has(s)))
  return { primary, secondary }
}

type Side = 'front' | 'back'

function Body({ side, primary, secondary, viewBox, className, label, gRef }: {
  side: Side; primary: Set<string>; secondary: Set<string>; viewBox?: string; className?: string; label?: string
  gRef?: React.Ref<SVGGElement>
}) {
  const data = side === 'front' ? FRONT : BACK
  const fill = (slug: string) =>
    SKIN.has(slug) ? 'var(--muscle-skin)'
      : primary.has(slug) ? 'var(--muscle-primary)'
        : secondary.has(slug) ? 'var(--muscle-secondary)'
          : 'var(--muscle-base)'
  return (
    <svg viewBox={viewBox ?? (side === 'front' ? FRONT_VIEWBOX : BACK_VIEWBOX)} role="img" aria-label={label} className={className}>
      <path d={side === 'front' ? FRONT_OUTLINE : BACK_OUTLINE} fill="var(--muscle-skin)" stroke="var(--muscle-outline)" strokeWidth={2} />
      {Object.entries(data).map(([slug, paths]) => (
        <g key={slug} fill={fill(slug)} stroke="var(--muscle-outline)" strokeWidth={1.5} strokeLinejoin="round">
          {paths.map((d, i) => <path key={i} d={d} />)}
        </g>
      ))}
      {/* Zones travaillées, utilisées pour cadrer les miniatures. */}
      <g ref={gRef} fill="none" stroke="none" pointerEvents="none">
        {[...primary].flatMap((slug) => (data[slug] ?? []).map((d, i) => <path key={`${slug}${i}`} d={d} />))}
      </g>
    </svg>
  )
}

/** Vue complète (face + dos) avec légende. */
export function MuscleMap({ exercise }: { exercise: Pick<Exercise, 'muscle' | 'secondary'> }) {
  const { primary, secondary } = musclesOf(exercise)
  return (
    <div>
      <div className="flex justify-center gap-2 h-72">
        <Body side="front" primary={primary} secondary={secondary} className="h-full w-auto" label="Vue de face" />
        <Body side="back" primary={primary} secondary={secondary} className="h-full w-auto" label="Vue de dos" />
      </div>
      <div className="flex justify-center gap-4 mt-3 text-xs text-muted">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: 'var(--muscle-primary)' }} />Principal</span>
        {secondary.size > 0 && <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-sm" style={{ background: 'var(--muscle-secondary)' }} />Secondaire</span>}
      </div>
    </div>
  )
}

/** Miniature cadrée automatiquement sur les muscles travaillés (vue de face ou de dos). */
export function MuscleThumb({ exercise, className = '' }: { exercise: Pick<Exercise, 'muscle' | 'secondary'>; className?: string }) {
  const { primary, secondary } = musclesOf(exercise)
  const main = exercise.muscle === 'cardio' && exercise.secondary?.length ? exercise.secondary[0] : exercise.muscle
  const side: Side = BACK_MUSCLES.includes(main) ? 'back' : 'front'
  const ref = useRef<SVGGElement>(null)
  const [viewBox, setViewBox] = useState<string>()
  const key = [...primary].join(',') + side

  useLayoutEffect(() => {
    const g = ref.current
    if (!g) return
    let b: DOMRect | SVGRect
    try { b = g.getBBox() } catch { return }
    if (!b.width || !b.height) return
    // Carré centré sur la zone, avec une marge, et une taille minimale pour garder du contexte.
    const size = Math.max(b.width, b.height, 300) * 1.35
    const cx = b.x + b.width / 2
    const cy = b.y + b.height / 2
    setViewBox(`${cx - size / 2} ${cy - size / 2} ${size} ${size}`)
  }, [key])

  return (
    <div className={`rounded-xl bg-surface-2 overflow-hidden shrink-0 ${className}`}>
      <Body side={side} primary={primary} secondary={secondary} viewBox={viewBox} gRef={ref}
        className={`w-full h-full transition-opacity ${viewBox ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}
