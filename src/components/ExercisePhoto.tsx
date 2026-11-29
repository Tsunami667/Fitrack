import { useEffect, useState } from 'react'
import { EXERCISE_PHOTOS } from '../db/photos'

export const hasPhoto = (exerciseId: string) => EXERCISE_PHOTOS.has(exerciseId)

/** Photos départ / arrivée en alternance pour montrer le mouvement. Toucher met en pause. */
export function ExercisePhoto({ exerciseId, name }: { exerciseId: string; name: string }) {
  const [frame, setFrame] = useState(0)
  const [paused, setPaused] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (paused) return
    const t = setInterval(() => setFrame((f) => 1 - f), 1300)
    return () => clearInterval(t)
  }, [paused])
  if (!hasPhoto(exerciseId) || failed) return null
  const src = (i: number) => `exercises/${exerciseId.replace(/^ex-/, '')}-${i}.webp`

  return (
    <button
      type="button"
      onClick={() => setPaused((p) => !p)}
      className="relative block w-full aspect-[4/3] rounded-2xl overflow-hidden bg-surface-2"
      aria-label={paused ? 'Relancer le mouvement' : 'Mettre le mouvement en pause'}
    >
      {[0, 1].map((i) => (
        <img
          key={i} src={src(i)} alt={`${name} – position ${i === 0 ? 'de départ' : "d'arrivée"}`}
          loading="lazy" decoding="async" onError={() => setFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${frame === i ? 'opacity-100' : 'opacity-0'}`}
        />
      ))}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/40 rounded-full px-2 py-1">
        {[0, 1].map((i) => <span key={i} className={`w-1.5 h-1.5 rounded-full ${frame === i ? 'bg-white' : 'bg-white/40'}`} />)}
      </div>
      {paused && <div className="absolute top-2 right-2 text-[11px] bg-black/50 text-white rounded-full px-2 py-0.5">Pause</div>}
    </button>
  )
}
