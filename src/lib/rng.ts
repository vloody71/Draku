/**
 * Where the question generators get their randomness. It is Math.random everywhere, except inside `withRandom`,
 * which the daily set uses to make every player's questions from the same seeded stream.
 */
let source: (() => number) | null = null

/** a number in [0, 1) from the stream `withRandom` has put in place, otherwise from Math.random, looked up at each call */
export const random = () => (source ? source() : Math.random())

/** runs `f` with every generator drawing from `rng`, then puts back what was there before, even if `f` throws */
export function withRandom<T>(rng: () => number, f: () => T): T {
  const prev = source
  source = rng
  try {
    return f()
  } finally {
    source = prev
  }
}

/**
 * A fixed stream of numbers in [0, 1) for a text seed. The same seed gives the same stream on every device and
 * browser. The seed is hashed with FNV-1a and the stream is mulberry32, both using only 32-bit integer steps.
 */
export function seeded(seed: string): () => number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  let a = h >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * A shuffled copy, every order equally likely (Fisher-Yates). `sort(() => random() - 0.5)` favours some orders
 * and differs between browsers, which would give players different daily sets.
 */
export function shuffled<T>(list: readonly T[]): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
