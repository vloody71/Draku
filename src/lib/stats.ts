import type { Difficulty } from './math'

// Abramowitz–Stegun approximation of the error function.
function erf(x: number) {
  const s = x < 0 ? -1 : 1
  const a = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * a)
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-a * a)
  return s * y
}

export const normCdf = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2))
export const normPdf = (z: number) => Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI)

/**
 * MODELLED score distribution (answers per 60 s). There are no real players yet,
 * so these are our assumptions; replace with the live distribution once it exists.
 */
const MODEL: Record<Difficulty, { mean: number; sd: number }> = {
  easy: { mean: 28, sd: 9 },
  medium: { mean: 18, sd: 6 },
  hard: { mean: 11, sd: 4 },
}

export function sprintZ(score: number, d: Difficulty, seconds: number) {
  const k = seconds / 60
  const { mean, sd } = MODEL[d]
  return (score - mean * k) / (sd * Math.sqrt(k))
}

export function percentile(z: number) {
  return Math.min(99, Math.max(1, Math.round(normCdf(z) * 100)))
}

/** Where a rating sits among all players, assuming ratings ~ N(1000, 250). */
export const eloZ = (elo: number) => (elo - 1000) / 250
