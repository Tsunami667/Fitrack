export const DEFAULT_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25]

export interface PlateResult {
  perSide: number[]
  /** Charge réellement obtenue. */
  achieved: number
  /** Reste impossible à charger avec les disques disponibles. */
  remainder: number
}

/** Disques à placer de chaque côté de la barre (glouton, disques en quantité illimitée). */
export function platesPerSide(target: number, bar: number, plates = DEFAULT_PLATES): PlateResult {
  const sorted = [...plates].sort((a, b) => b - a)
  let side = Math.max(0, (target - bar) / 2)
  const perSide: number[] = []
  for (const p of sorted) {
    while (side + 1e-9 >= p) {
      perSide.push(p)
      side -= p
    }
  }
  const achieved = target <= bar ? bar : bar + 2 * perSide.reduce((a, b) => a + b, 0)
  return { perSide, achieved, remainder: Math.max(0, Math.round((target - achieved) * 100) / 100) }
}
