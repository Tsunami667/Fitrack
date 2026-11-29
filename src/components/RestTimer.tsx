import { useEffect, useRef } from 'react'
import { formatClock } from '../lib/format'
import { useNow } from '../lib/hooks'
import { useSettings } from '../store/settings'
import { useWorkout } from '../store/workout'

function beep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    ;[0, 0.25, 0.5].forEach((t) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.2, ctx.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + t)
      o.stop(ctx.currentTime + t + 0.2)
    })
  } catch { /* audio indisponible */ }
}

export function RestTimer() {
  const rest = useWorkout((s) => s.rest)
  const adjust = useWorkout((s) => s.adjustRest)
  const stop = useWorkout((s) => s.stopRest)
  const vibrate = useSettings((s) => s.vibrate)
  const now = useNow(250)
  const fired = useRef<number | null>(null)

  const remaining = rest ? Math.min(rest.total, Math.ceil((rest.endsAt - now) / 1000)) : 0

  useEffect(() => {
    if (!rest || remaining > 0 || fired.current === rest.endsAt) return
    fired.current = rest.endsAt
    beep()
    if (vibrate) navigator.vibrate?.([200, 100, 200])
    stop()
  }, [rest, remaining, stop, vibrate])

  if (!rest || remaining <= 0) return null
  const pct = Math.min(100, Math.max(0, (remaining / rest.total) * 100))

  return (
    <div className="fixed left-0 right-0 bottom-0 z-40 pb-safe bg-surface-2 border-t border-line">
      <div className="h-1 bg-line"><div className="h-full bg-accent transition-[width] duration-200" style={{ width: `${pct}%` }} /></div>
      <div className="max-w-2xl mx-auto flex items-center gap-2 px-4 py-3">
        <button onClick={() => adjust(-15)} className="px-3 py-2 rounded-lg bg-surface text-sm">−15</button>
        <div className="flex-1 text-center">
          <div className="text-xs text-muted">Repos</div>
          <div className="text-2xl font-bold tabular-nums">{formatClock(remaining)}</div>
        </div>
        <button onClick={() => adjust(15)} className="px-3 py-2 rounded-lg bg-surface text-sm">+15</button>
        <button onClick={stop} className="px-3 py-2 rounded-lg bg-accent text-on-accent text-sm font-semibold">Passer</button>
      </div>
    </div>
  )
}
