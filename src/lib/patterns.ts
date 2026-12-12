export interface Sequence {
  terms: number[]
  answer: number
  options: number[]
  /** one-line rule, shown when the player misses it */
  rule: string
}

const ri = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a

type Maker = () => { terms: number[]; rule: string }

/** Each maker returns six terms; the sixth is the answer. */
const MAKERS: Maker[][] = [
  // tier 0 — one visible rule
  [
    () => {
      const a = ri(1, 20)
      const d = ri(2, 9)
      return { terms: Array.from({ length: 6 }, (_, i) => a + d * i), rule: `Add ${d} each time.` }
    },
    () => {
      const d = ri(2, 8)
      const a = ri(50, 90)
      return { terms: Array.from({ length: 6 }, (_, i) => a - d * i), rule: `Subtract ${d} each time.` }
    },
    () => {
      const a = ri(1, 3)
      return { terms: Array.from({ length: 6 }, (_, i) => a * 2 ** i), rule: 'Double each time.' }
    },
  ],
  // tier 1 — the gap changes
  [
    () => {
      const a = ri(1, 9)
      const d = ri(1, 4)
      const t = [a]
      for (let i = 1; i < 6; i++) t.push(t[i - 1] + d + i)
      return { terms: t, rule: `The gap grows by 1 each time: +${d + 1}, +${d + 2}, +${d + 3}…` }
    },
    () => {
      const s = ri(1, 5)
      return { terms: Array.from({ length: 6 }, (_, i) => (s + i) ** 2), rule: `Square numbers: ${s}², ${s + 1}², ${s + 2}²…` }
    },
    () => {
      const a = ri(1, 4)
      const b = ri(2, 6)
      const t = [a, b]
      for (let i = 2; i < 6; i++) t.push(t[i - 1] + t[i - 2])
      return { terms: t, rule: 'Each term is the sum of the two before it.' }
    },
    () => {
      const a = ri(2, 12)
      const p = ri(2, 5)
      const q = ri(6, 9)
      const t = [a]
      for (let i = 1; i < 6; i++) t.push(t[i - 1] + (i % 2 ? p : q))
      return { terms: t, rule: `The gaps alternate: +${p}, +${q}, +${p}, +${q}…` }
    },
  ],
  // tier 2 — two operations or two threads
  [
    () => {
      const a = ri(1, 4)
      const k = ri(1, 3)
      const t = [a]
      for (let i = 1; i < 6; i++) t.push(t[i - 1] * 2 + k)
      return { terms: t, rule: `Double, then add ${k}.` }
    },
    () => {
      const a = ri(1, 9)
      const b = ri(20, 40)
      const d = ri(2, 5)
      const e = ri(2, 5)
      const t: number[] = []
      for (let i = 0; i < 3; i++) t.push(a + d * i, b - e * i)
      return { terms: t, rule: `Two sequences woven together: one adds ${d}, the other subtracts ${e}.` }
    },
    () => {
      const s = ri(1, 4)
      return { terms: Array.from({ length: 6 }, (_, i) => (s + i) * (s + i + 1)), rule: 'Each term is n × (n + 1).' }
    },
    () => {
      const a = ri(1, 5)
      const t = [a]
      for (let i = 1; i < 6; i++) t.push(t[i - 1] + 2 ** i)
      return { terms: t, rule: 'The gap doubles each time: +2, +4, +8, +16…' }
    },
  ],
]

function shuffle<T>(xs: T[]) {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = ri(0, i)
    ;[xs[i], xs[j]] = [xs[j], xs[i]]
  }
  return xs
}

/** `solved` is how many the player has got right so far; difficulty rises with it. */
export function nextSequence(solved: number, prev?: Sequence): Sequence {
  const tier = Math.min(2, Math.floor(solved / 4))
  const pool = MAKERS[tier]
  let made = pool[ri(0, pool.length - 1)]()
  // Never show the same row twice in a row, and avoid the same rule back to back when we can.
  for (let i = 0; i < 8 && prev && (made.rule === prev.rule || made.terms.slice(0, 5).join() === prev.terms.join()); i++)
    made = pool[ri(0, pool.length - 1)]()
  const { terms, rule } = made
  const answer = terms[5]
  const lastGap = Math.abs(terms[5] - terms[4]) || 1

  // Plausible wrong answers: near misses and "kept the previous gap".
  const wrong = new Set<number>()
  const candidates = [
    terms[4] + (terms[4] - terms[3]),
    answer + 1,
    answer - 1,
    answer + 2,
    answer - 2,
    answer + lastGap,
    answer - Math.ceil(lastGap / 2),
    answer + 10,
  ]
  for (const c of shuffle(candidates)) {
    if (c !== answer && c >= 0 && wrong.size < 3) wrong.add(c)
  }
  for (let k = 3; wrong.size < 3; k++) if (answer + k !== answer) wrong.add(answer + k)

  return { terms: terms.slice(0, 5), answer, options: shuffle([answer, ...wrong]), rule }
}
