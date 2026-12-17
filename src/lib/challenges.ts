/**
 * Daily challenges, three short games next to the daily set: make a target from number tiles, put numbers written
 * different ways in order, and guess a chance before watching it play out. Like the set, each is made from a random
 * stream seeded with the UTC date, so every player gets the same games and new ones start at 00:00 UTC.
 *
 * They are scored in stars, from 0 to 3, and don't move a rating. A finished one counts as training for the streak.
 */
import { seeded } from './rng'
import type { ChallengeId, Skill } from './store'

export const CHALLENGES: { id: ChallengeId; name: string; blurb: string; skill: Skill }[] = [
  { id: 'target', name: 'Hit the target', blurb: 'Combine number tiles with + − × ÷ until one of them is the target.', skill: 'math' },
  { id: 'order', name: 'Smallest to largest', blurb: 'Five numbers written five different ways. Put them in order.', skill: 'math' },
  { id: 'chance', name: 'Guess the chance', blurb: 'Slide to your guess, then watch a hundred tries play out.', skill: 'prob' },
]

export const challengeOf = (id: string) => CHALLENGES.find((c) => c.id === id)

type Rnd = () => number
const pick = <T>(r: Rnd, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]
const int = (r: Rnd, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
function shuffle<T>(r: Rnd, xs: T[]): T[] {
  const out = [...xs]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)

/* ------------------------------- hit the target ------------------------------- */

export type Op = '+' | '−' | '×' | '÷'
export const OPS: Op[] = ['+', '−', '×', '÷']

/** a number on the board with how it was made, `top` is the last operation used, unset for a starting tile */
export interface Made {
  v: number
  e: string
  top?: Op
}

/** why two tiles can't be combined that way, or null when they can */
export function cantCombine(a: number, b: number, op: Op): string | null {
  if (op === '−' && a <= b) return 'Take the smaller number from the larger one, so the answer stays above zero.'
  if (op === '÷' && (b === 0 || a % b !== 0)) return `${a} ÷ ${b} isn't a whole number. Only exact divisions work here.`
  return null
}

/** whether a side of an operation needs brackets to keep its meaning when written out */
function needsBrackets(m: Made, op: Op, right: boolean) {
  if (!m.top || op === '+') return false
  const low = m.top === '+' || m.top === '−'
  if (op === '−') return right && low
  if (op === '×') return low
  return right || low
}

/** two tiles combined, or null when the operation isn't allowed */
export function combine(a: Made, b: Made, op: Op): Made | null {
  if (cantCombine(a.v, b.v, op)) return null
  const v = op === '+' ? a.v + b.v : op === '−' ? a.v - b.v : op === '×' ? a.v * b.v : a.v / b.v
  const side = (m: Made, right: boolean) => (needsBrackets(m, op, right) ? `(${m.e})` : m.e)
  return { v, e: `${side(a, false)} ${op} ${side(b, true)}`, top: op }
}

export interface TargetGame {
  tiles: number[]
  target: number
  /** one way to make the target, written out */
  route: string
}

/**
 * The day's tiles and target. Four small numbers, one middling and one large, and a target from 101 to 999 built by
 * combining four or five of them at random, so there is always at least one way to make it.
 */
export function targetGame(day: string): TargetGame {
  const r = seeded(`${day}/target`)
  for (let tries = 0; tries < 500; tries++) {
    const small = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 4)
    const tiles = [...small, pick(r, [12, 15, 20, 25]), pick(r, [50, 75, 100])].sort((a, b) => a - b)
    let pool: Made[] = shuffle(r, tiles)
      .slice(0, r() < 0.5 ? 4 : 5)
      .map((v) => ({ v, e: String(v) }))
    while (pool.length > 1) {
      const i = Math.floor(r() * pool.length)
      const j = (i + 1 + Math.floor(r() * (pool.length - 1))) % pool.length
      // + always works, so a pair that keeps failing is added
      const op = pick(r, OPS)
      const made = combine(pool[i], pool[j], op === '×' && (pool[i].v === 1 || pool[j].v === 1) ? '+' : op) ?? combine(pool[i], pool[j], '+')!
      pool = [...pool.filter((_, k) => k !== i && k !== j), made]
    }
    const target = pool[0].v
    if (target >= 101 && target <= 999 && !tiles.includes(target)) return { tiles, target, route: `${pool[0].e} = ${target}` }
  }
  // never reached in practice, kept so a bad seed still gives a game
  return { tiles: [2, 3, 5, 7, 25, 100], target: 135, route: '100 + 25 + 7 + 3 = 135' }
}

/** stars for the closest number made: exact for three, within 5 for two, within 10 for one */
export function targetStars(made: number, target: number) {
  const off = Math.abs(made - target)
  return off === 0 ? 3 : off <= 5 ? 2 : off <= 10 ? 1 : 0
}

/* ------------------------------- smallest to largest ------------------------------- */

export interface OrderCard {
  /** the number as it is shown */
  text: string
  value: number
}

/** the ways a number can be written, each drawing one at random */
const FORMS: ((r: Rnd) => OrderCard)[] = [
  // a fraction in its lowest terms
  (r) => {
    const d = pick(r, [3, 6, 7, 8, 9, 11, 12])
    const n = shuffle(
      r,
      Array.from({ length: d - 1 }, (_, i) => i + 1).filter((n) => gcd(n, d) === 1),
    )[0]
    return { text: `${n}/${d}`, value: n / d }
  },
  // a percentage
  (r) => {
    const p = int(r, 12, 95)
    return { text: `${p}%`, value: p / 100 }
  },
  // a decimal
  (r) => {
    const x = int(r, 11, 95)
    return { text: String(x / 100), value: x / 100 }
  },
  // a fraction of a number
  (r) => {
    const [n, d] = pick(r, [
      [1, 2],
      [1, 4],
      [3, 4],
      [2, 5],
      [3, 5],
      [2, 3],
    ] as const)
    const of = pick(r, [0.6, 0.9, 1.2, 1.5])
    return { text: `${n}/${d} of ${of}`, value: (n / d) * of }
  },
  // a square
  (r) => {
    const x = int(r, 3, 9)
    return { text: `0.${x}²`, value: (x / 10) ** 2 }
  },
  // one take away a fraction
  (r) => {
    const d = pick(r, [5, 7, 8, 9])
    const n = int(r, 1, d - 1)
    return { text: `1 − ${n}/${d}`, value: 1 - n / d }
  },
]

/** a value written to three decimal places at most, for the reveal */
export const decimal = (v: number) => String(Number(v.toFixed(3)))

/**
 * The day's five cards, in the order they are dealt. Five of the six ways of writing a number, each between 0.1 and
 * 0.97, no two closer than 0.015 so the order is never a matter of rounding. The deal is never already in order.
 */
export function orderGame(day: string): OrderCard[] {
  const r = seeded(`${day}/order`)
  const cards: OrderCard[] = []
  for (const form of shuffle(r, FORMS).slice(0, 5)) {
    for (let tries = 0; tries < 100; tries++) {
      const c = form(r)
      if (c.value >= 0.1 && c.value <= 0.97 && cards.every((o) => Math.abs(o.value - c.value) >= 0.015)) {
        cards.push(c)
        break
      }
    }
  }
  const dealt = shuffle(r, cards)
  if (inPlace(dealt) === dealt.length) [dealt[0], dealt[1]] = [dealt[1], dealt[0]]
  return dealt
}

/** how many cards sit where they belong, smallest first */
export function inPlace(cards: OrderCard[]) {
  const sorted = [...cards].sort((a, b) => a.value - b.value)
  return cards.filter((c, i) => c === sorted[i]).length
}

/** stars for the cards in place: all five for three, three or more for two, any for one */
export const orderStars = (placed: number, of = 5) => (placed === of ? 3 : placed >= 3 ? 2 : placed >= 1 ? 1 : 0)

/* ------------------------------- guess the chance ------------------------------- */

export interface ChanceRound {
  text: string
  /** the exact chance, from 0 to 1 */
  p: number
  /** how the exact chance is worked out */
  how: string
  /** one try of the event, true when it happens */
  trial: (r: Rnd) => boolean
}

const die = (r: Rnd) => 1 + Math.floor(r() * 6)
const choose = (n: number, k: number): number => (k === 0 ? 1 : (choose(n - 1, k - 1) * n) / k)
const pct = (p: number) => `${Number((p * 100).toFixed(1))}%`

/** kinds of question, each drawing its numbers at random */
const ROUNDS: ((r: Rnd) => ChanceRound)[] = [
  // two dice, a total at least n
  (r) => {
    const n = int(r, 7, 11)
    let ways = 0
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b >= n) ways++
    return {
      text: `Roll two dice. What is the chance the total is ${n} or more?`,
      p: ways / 36,
      how: `${ways} of the 36 ways two dice can land add up to ${n} or more, so ${ways}/36 = ${pct(ways / 36)}.`,
      trial: (x) => die(x) + die(x) >= n,
    }
  },
  // a die rolled n times, at least one six
  (r) => {
    const n = int(r, 2, 6)
    const p = 1 - (5 / 6) ** n
    return {
      text: `Roll a die ${n} times. What is the chance of at least one six?`,
      p,
      how: `The chance of no six at all is (5/6)^${n}. Take that from 1: 1 − (5/6)^${n} = ${pct(p)}.`,
      trial: (x) => Array.from({ length: n }, () => die(x)).includes(6),
    }
  },
  // k coins, at least m heads
  (r) => {
    const k = int(r, 3, 6)
    const m = int(r, 2, k - 1)
    let ways = 0
    for (let i = m; i <= k; i++) ways += choose(k, i)
    const all = 2 ** k
    return {
      text: `Flip ${k} coins. What is the chance of at least ${m} heads?`,
      p: ways / all,
      how: `${ways} of the ${all} ways ${k} coins can land have ${m} or more heads, so ${ways}/${all} = ${pct(ways / all)}.`,
      trial: (x) => Array.from({ length: k }, () => x() < 0.5).filter(Boolean).length >= m,
    }
  },
  // two balls from a bag without putting the first back
  (r) => {
    const red = int(r, 2, 6)
    const blue = int(r, 2, 6)
    const all = red + blue
    const p = (red / all) * ((red - 1) / (all - 1))
    return {
      text: `A bag holds ${red} red and ${blue} blue balls. Take out two without looking. What is the chance both are red?`,
      p,
      how: `The first is red ${red}/${all} of the time, then ${red - 1} of the ${all - 1} left are red: ${red}/${all} × ${red - 1}/${all - 1} = ${pct(p)}.`,
      trial: (x) => {
        const first = x() * all < red
        return first && x() * (all - 1) < red - 1
      },
    }
  },
  // a number from 1 to 100 divisible by a or b
  (r) => {
    const [a, b] = pick(r, [
      [2, 3],
      [2, 5],
      [3, 4],
      [3, 5],
      [4, 5],
      [3, 7],
      [4, 6],
      [5, 6],
    ] as const)
    const lcm = (a * b) / gcd(a, b)
    const ways = Math.floor(100 / a) + Math.floor(100 / b) - Math.floor(100 / lcm)
    return {
      text: `Pick a whole number from 1 to 100 at random. What is the chance it divides by ${a} or by ${b}?`,
      p: ways / 100,
      how: `${Math.floor(100 / a)} divide by ${a} and ${Math.floor(100 / b)} by ${b}, but ${Math.floor(100 / lcm)} divide by both and were counted twice: ${ways} in all.`,
      trial: (x) => {
        const n = 1 + Math.floor(x() * 100)
        return n % a === 0 || n % b === 0
      },
    }
  },
  // n people pick from 1 to 10, two the same
  (r) => {
    const n = int(r, 2, 5)
    let none = 1
    for (let i = 0; i < n; i++) none *= (10 - i) / 10
    return {
      text: `${n} people each pick a number from 1 to 10 at random. What is the chance at least two pick the same one?`,
      p: 1 - none,
      how: `All different happens ${Array.from({ length: n }, (_, i) => `${10 - i}/10`).join(' × ')} of the time, so a match is 1 minus that: ${pct(1 - none)}.`,
      trial: (x) => {
        const seen = new Set<number>()
        for (let i = 0; i < n; i++) seen.add(Math.floor(x() * 10))
        return seen.size < n
      },
    }
  },
]

/** the day's three questions, each a different kind */
export function chanceGame(day: string): ChanceRound[] {
  const r = seeded(`${day}/chance`)
  return shuffle(r, ROUNDS)
    .slice(0, 3)
    .map((make) => make(r))
}

/** points for one guess, in percentage points away from the answer: within 3 for three, 8 for two, 15 for one */
export function chancePoints(guess: number, p: number) {
  const off = Math.abs(guess - p * 100)
  return off <= 3 ? 3 : off <= 8 ? 2 : off <= 15 ? 1 : 0
}

/** stars for the whole game, the average of the rounds' points */
export const chanceStars = (points: number[]) => Math.round(points.reduce((a, b) => a + b, 0) / Math.max(1, points.length))

/** the exact chance as a percentage with one decimal place at most */
export const chancePct = pct
