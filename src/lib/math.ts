export type Difficulty = 'easy' | 'medium' | 'hard'
export type Topic = 'mixed' | 'add' | 'sub' | 'mul' | 'div' | 'pct' | 'sq'

export interface Problem {
  text: string
  answer: number
}

const ri = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a
const pick = <T,>(xs: readonly T[]): T => xs[ri(0, xs.length - 1)]

const RANGES = {
  add: { easy: [2, 20], medium: [12, 99], hard: [101, 899] },
  mulA: { easy: [2, 9], medium: [3, 12], hard: [11, 39] },
  mulB: { easy: [2, 9], medium: [6, 19], hard: [3, 9] },
  sq: { easy: [2, 10], medium: [11, 20], hard: [21, 35] },
} as const

const PCTS = {
  easy: [10, 25, 50],
  medium: [5, 20, 75],
  hard: [15, 35, 45, 65],
} as const

function make(topic: Exclude<Topic, 'mixed'>, d: Difficulty): Problem {
  switch (topic) {
    case 'add': {
      const [lo, hi] = RANGES.add[d]
      const a = ri(lo, hi)
      const b = ri(lo, hi)
      return { text: `${a} + ${b}`, answer: a + b }
    }
    case 'sub': {
      const [lo, hi] = RANGES.add[d]
      const a = ri(lo, hi)
      const b = ri(lo, hi)
      return { text: `${a + b} − ${b}`, answer: a }
    }
    case 'mul': {
      const a = ri(...(RANGES.mulA[d] as [number, number]))
      const b = ri(...(RANGES.mulB[d] as [number, number]))
      return { text: `${a} × ${b}`, answer: a * b }
    }
    case 'div': {
      const a = ri(...(RANGES.mulA[d] as [number, number]))
      const b = ri(...(RANGES.mulB[d] as [number, number]))
      return { text: `${a * b} ÷ ${b}`, answer: a }
    }
    case 'pct': {
      const p = pick(PCTS[d])
      const n = 20 * ri(1, d === 'easy' ? 10 : 25)
      return { text: `${p}% of ${n}`, answer: (p * n) / 100 }
    }
    case 'sq': {
      const a = ri(...(RANGES.sq[d] as [number, number]))
      return { text: `${a}²`, answer: a * a }
    }
  }
}

const MIX: Record<Difficulty, Exclude<Topic, 'mixed'>[]> = {
  easy: ['add', 'sub', 'mul'],
  medium: ['add', 'sub', 'mul', 'div'],
  hard: ['add', 'sub', 'mul', 'div', 'pct', 'sq'],
}

export function nextProblem(d: Difficulty, topic: Topic = 'mixed', prev?: Problem): Problem {
  for (let i = 0; i < 6; i++) {
    const p = make(topic === 'mixed' ? pick(MIX[d]) : topic, d)
    if (!prev || p.text !== prev.text) return p
  }
  return make(topic === 'mixed' ? pick(MIX[d]) : topic, d)
}

export const TOPIC_LABEL: Record<Topic, string> = {
  mixed: 'Mixed',
  add: 'Addition',
  sub: 'Subtraction',
  mul: 'Multiplication',
  div: 'Division',
  pct: 'Percentages',
  sq: 'Squares',
}

export const DIFF_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
}
