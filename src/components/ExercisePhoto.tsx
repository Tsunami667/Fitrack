import { useEffect, useState } from 'react'
import { PHOTO_CREDITS, PHOTO_FRAMES } from '../db/photos'

export const hasPhoto = (exerciseId: string) => (PHOTO_FRAMES[exerciseId] ?? 0) > 0

/**
 * Photo(s) de l'exercice. Avec deux images (départ / arrivée), elles alternent pour montrer
 * le mouvement ; toucher met en pause. Le crédit est affiché quand la licence l'exige.
 */
export function ExercisePhoto({ exerciseId, name }: { exerciseId: string; name: string }) {
  const frames = PHOTO_FRAMES[exerciseId] ?? 0
  const animated = frames > 1
  const [frame, setFrame] = useState(0)
  const [paused, setPaused] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (paused || !animated) return
    const t = setInterval(() => setFrame((f) => (f + 1) % frames), 1300)
    return () => clearInterval(t)
  }, [paused, animated, frames])
  if (!frames || failed) return null
  const shown = frame % frames
  const src = (i: number) => `exercises/${exerciseId.replace(/^ex-/, '')}-${i}.webp`
  const credit = PHOTO_CREDITS[exerciseId]

  return (
    <figure>
      <button
        type="button"
        disabled={!animated}
        onClick={() => setPaused((p) => !p)}
        className="relative block w-full aspect-[4/3] rounded-2xl overflow-hidden bg-surface-2"
        aria-label={animated ? (paused ? 'Relancer le mouvement' : 'Mettre le mouvement en pause') : name}
      >
        {Array.from({ length: frames }, (_, i) => (
          <img
            key={i} src={src(i)}
            alt={animated ? `${name} – position ${i === 0 ? 'de départ' : "d'arrivée"}` : name}
            loading="lazy" decoding="async" onError={() => setFailed(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${shown === i ? 'opacity-100' : 'opacity-0'}`}
          />
        ))}
        {animated && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/40 rounded-full px-2 py-1">
            {Array.from({ length: frames }, (_, i) => <span key={i} className={`w-1.5 h-1.5 rounded-full ${shown === i ? 'bg-white' : 'bg-white/40'}`} />)}
          </div>
        )}
        {animated && paused && <div className="absolute top-2 right-2 text-[11px] bg-black/50 text-white rounded-full px-2 py-0.5">Pause</div>}
      </button>
      {credit && <figcaption className="text-[11px] text-muted mt-1.5 text-right">{credit}</figcaption>}
    </figure>
  )
}
