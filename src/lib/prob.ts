/**
 * Probability course, from single events up to the brainteasers asked in quant interviews.
 * Every builder is a pure function of its parameters, so tests can check known values.
 * `make` calls it with random ones.
 */
import { made, zones, type Course, type Item, type Method } from './course'
import { random, shuffled } from './rng'

const ri = (a: number, b: number) => Math.floor(random() * (b - a + 1)) + a
const pick = <T>(xs: readonly T[]): T => xs[ri(0, xs.length - 1)]
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const tidy = (x: number, dp = 2) => Number(x.toFixed(dp))
const choose = (n: number, k: number) => {
  let c = 1
  for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i
  return Math.round(c)
}

/** "5/36" in lowest terms, or a whole number when it divides */
export function frac(n: number, d: number) {
  const g = gcd(Math.abs(n), Math.abs(d)) || 1
  return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`
}

/** "6/36 = 1/6 ≈ 0.167", without repeating a fraction that is already in lowest terms */
const eq = (n: number, d: number, shown: string) => (frac(n, d) === `${n}/${d}` ? shown : `${n}/${d} = ${shown}`)

/** a fraction answer, typed as a fraction or as a decimal close enough to it */
function ratio(text: string, n: number, d: number, steps: (show: string) => string[], dp = 3, traps?: Item['traps']): Item {
  const whole = n % d === 0
  const show = whole ? String(n / d) : `${frac(n, d)} ≈ ${tidy(n / d, dp)}`
  return { text, answer: n / d, show, tol: whole ? 1e-6 : dp === 3 ? 0.005 : 0.01, steps: steps(show), ...(traps && { traps }) }
}

/* ------------------------------- easy ------------------------------- */

const single = (r: number, b: number) =>
  ratio(`A bag holds ${r} red and ${b} blue balls. You draw one. P(red)?`, r, r + b, (a) => [
    `Outcomes you want: ${r} red`,
    `All outcomes: ${r + b} balls, each equally likely`,
    `P = ${eq(r, r + b, a)}`,
  ])

/** fifty-fifty trials told four ways, each with the one outcome that means "none at all" */
const AT_LEAST = [
  { ask: (n: number) => `You flip a fair coin ${n} ${n === 1 ? 'time' : 'times'}. P(at least one head)?`, fail: 'all tails' },
  { ask: (n: number) => `You flip a fair coin ${n} ${n === 1 ? 'time' : 'times'}. P(at least one tail)?`, fail: 'all heads' },
  { ask: (n: number) => `You guess every answer on a ${n}-question true-or-false quiz. P(at least one right)?`, fail: 'every answer wrong' },
  { ask: (n: number) => `${n} friends each flip a fair coin. P(at least one of them gets heads)?`, fail: 'everyone getting tails' },
] as const

const anyHead = (n: number, frame = 0) => {
  const { ask, fail } = AT_LEAST[frame]
  return ratio(ask(n), 2 ** n - 1, 2 ** n, (a) => [
    `"At least one" is easier backwards: the only way to fail is ${fail}`,
    `P(${fail}) = 1/${2 ** n}`,
    `1 − 1/${2 ** n} = ${a}`,
  ])
}

const bothRolls = (k: number) => {
  const m = 7 - k
  return ratio(`You roll a fair die twice. P(both rolls are ${k} or higher)?`, m * m, 36, (a) => [
    `One roll: ${m} of the 6 faces work, so ${frac(m, 6)}`,
    `The rolls do not affect each other, so multiply: ${frac(m, 6)} × ${frac(m, 6)}`,
    `= ${a}`,
  ])
}

/** things one roll of a die can be asked to do, with how many of the six faces do it */
export const DIE_EVENTS = [
  { say: 'even', faces: 3 },
  { say: 'odd', faces: 3 },
  { say: 'a six', faces: 1 },
  { say: 'a one', faces: 1 },
  { say: '3 or higher', faces: 4 },
  { say: '4 or higher', faces: 3 },
  { say: '5 or higher', faces: 2 },
  { say: '2 or lower', faces: 2 },
  { say: '3 or lower', faces: 3 },
  { say: '4 or lower', faces: 4 },
] as const
type DieEvent = (typeof DIE_EVENTS)[number]

const firstSecond = (x: DieEvent, y: DieEvent) =>
  ratio(`You roll a fair die twice. P(the first roll is ${x.say} and the second is ${y.say})?`, x.faces * y.faces, 36, (a) => [
    `First roll: ${x.faces} of the 6 faces work, so ${frac(x.faces, 6)}`,
    `Second roll: ${y.faces} of the 6 faces work, so ${frac(y.faces, 6)}`,
    `The rolls do not affect each other, so multiply: ${frac(x.faces, 6)} × ${frac(y.faces, 6)} = ${a}`,
  ])

const eitherFace = (faces: number[]) => {
  const list = `${faces.slice(0, -1).join(', ')} or ${faces[faces.length - 1]}`
  return ratio(`You roll a fair die. P(it shows ${list})?`, faces.length, 6, (a) => [
    `These results cannot happen together, so their probabilities add`,
    `${faces.length} faces out of 6`,
    `${eq(faces.length, 6, a)}`,
  ])
}

const sumWays = (s: number) => {
  const pairs: string[] = []
  for (let x = 1; x <= 6; x++) if (s - x >= 1 && s - x <= 6) pairs.push(`${x}+${s - x}`)
  return pairs
}
const diceSum = (s: number) =>
  ratio(`You roll two fair dice. P(the total is ${s})?`, sumWays(s).length, 36, (a) => [
    `Two dice have 36 equally likely outcomes`,
    `Ways to make ${s}: ${sumWays(s).join(', ')}`,
    `${eq(sumWays(s).length, 36, a)}`,
  ])

/** a total of at least `s` (up) or at most `s`, counted total by total */
const diceRange = (s: number, up: boolean) => {
  const totals = up ? Array.from({ length: 13 - s }, (_, i) => s + i) : Array.from({ length: s - 1 }, (_, i) => 2 + i)
  const ways = totals.map((t) => sumWays(t).length)
  const n = ways.reduce((x, y) => x + y, 0)
  return ratio(`You roll two fair dice. P(the total is ${s} or ${up ? 'more' : 'less'})?`, n, 36, (a) => [
    `Two dice have 36 equally likely outcomes`,
    `Ways for each total: ${totals.map((t, i) => `${t} has ${ways[i]}`).join(', ')}`,
    `${ways.join(' + ')} = ${n}, so ${eq(n, 36, a)}`,
  ])
}

const diceGap = (d: number) => {
  const pairs: string[] = []
  for (let x = d + 1; x <= 6; x++) pairs.push(`(${x}, ${x - d})`)
  const n = 2 * pairs.length
  return ratio(`You roll two fair dice. P(they differ by exactly ${d})?`, n, 36, (a) => [
    `Two dice have 36 equally likely outcomes`,
    `With the first die higher: ${pairs.join(', ')}. That is ${pairs.length}, and as many again with the second die higher`,
    `${n} ways, so ${eq(n, 36, a)}`,
  ])
}

const spinner = (a: number, b: number, pn: number, pd: number): Item => {
  const answer = (a * pn + b * (pd - pn)) / pd
  return {
    text: `A spinner pays £${a} with probability ${pn}/${pd} and £${b} otherwise. Expected payout, in £?`,
    answer,
    tol: 0.01,
    steps: [
      `Weight each payout by how often it happens`,
      `${a} × ${pn}/${pd} + ${b} × ${pd - pn}/${pd}`,
      `= ${tidy((a * pn) / pd)} + ${tidy((b * (pd - pn)) / pd)} = ${tidy(answer)}`,
    ],
  }
}

/* ------------------------------- medium ------------------------------- */

const noReplace = (r: number, b: number) => {
  const n = r + b
  return ratio(
    `A bag holds ${r} red and ${b} blue balls. You draw two and do not put the first back. P(both red)?`,
    r * (r - 1),
    n * (n - 1),
    (a) => [`First draw red: ${r}/${n}`, `One red is gone, so the second is ${r - 1}/${n - 1}`, `Multiply: ${r}/${n} × ${r - 1}/${n - 1} = ${a}`],
    3,
    [
      { value: (r / n) ** 2, say: `The second draw was treated like the first. One red ball is already out, so both the reds and the total have changed.` },
      { value: r / n, say: `This is the chance for the first draw alone. The second draw still has to be red as well.` },
      { value: (r - 1) / (n - 1), say: `This is the chance for the second draw alone. The first draw has to be red as well.` },
    ],
  )
}

export const OVERLAPS = [
  { q: 'You draw one card from a deck of 52. P(a heart or a king)?', a: 13, b: 4, both: 1, total: 52 },
  { q: 'You draw one card from a deck of 52. P(a red card or an ace)?', a: 26, b: 4, both: 2, total: 52 },
  { q: 'You draw one card from a deck of 52. P(a spade or a face card: J, Q, K)?', a: 13, b: 12, both: 3, total: 52 },
  { q: 'You draw one card from a deck of 52. P(a face card: J, Q, K, or a red card)?', a: 12, b: 26, both: 6, total: 52 },
  { q: 'You roll a fair die. P(even, or greater than 4)?', a: 3, b: 2, both: 1, total: 6 },
  { q: 'You roll a fair die. P(odd, or less than 3)?', a: 3, b: 2, both: 1, total: 6 },
  { q: 'You roll a fair die. P(even, or greater than 2)?', a: 3, b: 4, both: 2, total: 6 },
] as const

interface Overlap {
  q: string
  a: number
  b: number
  both: number
  total: number
}

interface Card {
  suit: string
  rank: number
}
const DECK: Card[] = ['heart', 'diamond', 'club', 'spade'].flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ suit, rank: i + 1 })))
const isRed = (c: Card) => c.suit === 'heart' || c.suit === 'diamond'
const RANK_WORD: Record<number, string> = { 1: 'an ace', 11: 'a jack', 12: 'a queen', 13: 'a king', 10: 'a 10', 7: 'a 7' }
type CardGroup = { say: string; has: (c: Card) => boolean }
const SUITS: CardGroup[] = ['heart', 'diamond', 'club', 'spade'].map((s) => ({ say: `a ${s}`, has: (c) => c.suit === s }))
const COLOURS: CardGroup[] = [
  { say: 'a red card', has: isRed },
  { say: 'a black card', has: (c) => !isRed(c) },
]
const RANKS: CardGroup[] = Object.entries(RANK_WORD).map(([r, say]) => ({ say, has: (c) => c.rank === Number(r) }))
const FACE: CardGroup = { say: 'a face card (J, Q, K)', has: (c) => c.rank > 10 }

/** two overlapping groups of a deck, neither inside the other: a suit or colour against a rank or the face cards */
function cardOverlap(): Overlap {
  const [x, y] = pick<() => [CardGroup, CardGroup]>([
    () => [pick(SUITS), pick(RANKS)],
    () => [pick(COLOURS), pick(RANKS)],
    () => [pick(SUITS), FACE],
    () => [pick(COLOURS), FACE],
  ])()
  const [g, h] = random() < 0.5 ? [x, y] : [y, x]
  const count = (f: (c: Card) => boolean) => DECK.filter(f).length
  return {
    q: `You draw one card from a deck of 52. P(${g.say} or ${h.say})?`,
    a: count(g.has),
    b: count(h.has),
    both: count((c) => g.has(c) && h.has(c)),
    total: 52,
  }
}

/** even or odd against a cut-off, kept only when the two overlap without one covering the other or the whole die */
function dieOverlap(): Overlap {
  for (;;) {
    const even = random() < 0.5
    const above = random() < 0.5
    const k = above ? ri(1, 4) : ri(3, 6)
    const g = (d: number) => d % 2 === (even ? 0 : 1)
    const h = (d: number) => (above ? d > k : d < k)
    const faces = [1, 2, 3, 4, 5, 6]
    const a = faces.filter(g).length
    const b = faces.filter(h).length
    const both = faces.filter((d) => g(d) && h(d)).length
    if (both === 0 || both === a || both === b || a + b - both === 6) continue
    return { q: `You roll a fair die. P(${even ? 'even' : 'odd'}, or ${above ? 'greater' : 'less'} than ${k})?`, a, b, both, total: 6 }
  }
}

const overlap = (v: Overlap) =>
  ratio(v.q, v.a + v.b - v.both, v.total, (a) => [
    `Count each group: ${v.a} + ${v.b} = ${v.a + v.b}`,
    `${v.both} ${v.both === 1 ? 'outcome is' : 'outcomes are'} in both groups and got counted twice: ${v.a + v.b} − ${v.both} = ${v.a + v.b - v.both}`,
    `${eq(v.a + v.b - v.both, v.total, a)}`,
  ])

/** the same count of unordered picks, told three ways */
const GROUPS = [
  { ask: (n: number, k: number) => `How many different groups of ${k} can be chosen from ${n} people?`, what: 'group', of: 'people' },
  { ask: (n: number, k: number) => `A coach picks ${k} of ${n} players for a squad. How many different squads are possible?`, what: 'squad', of: 'players' },
  {
    ask: (n: number, k: number) => `You choose ${k} toppings from a menu of ${n}. How many different combinations are there?`,
    what: 'combination',
    of: 'toppings',
  },
] as const

const combos = (n: number, k: number, frame = 0): Item => {
  const ordered = Array.from({ length: k }, (_, i) => n - i)
  const perm = ordered.reduce((x, y) => x * y, 1)
  const kf = Array.from({ length: k }, (_, i) => i + 1).reduce((x, y) => x * y, 1)
  const g = GROUPS[frame]
  return {
    text: g.ask(n, k),
    answer: perm / kf,
    steps: [
      `Pick them one at a time: ${ordered.join(' × ')} = ${perm}`,
      `Each ${g.what} was counted once per ordering, and ${k} ${g.of} can be ordered ${kf} ways`,
      `${perm} ÷ ${kf} = ${perm / kf}`,
    ],
  }
}

const exactHeads = (n: number, k: number, side: 'head' | 'tail' = 'head') => {
  const word = `${side}${k === 1 ? '' : 's'}`
  return ratio(`You flip a fair coin ${n} times. P(exactly ${k} ${word})?`, choose(n, k), 2 ** n, (a) => [
    `All sequences of ${n} flips: ${2 ** n}, equally likely`,
    `Sequences with exactly ${k} ${word}: choose which flips are ${side}s, ${choose(n, k)} ways`,
    `${eq(choose(n, k), 2 ** n, a)}`,
  ])
}

const given = (total: number, chess: number, poker: number, both: number) =>
  ratio(
    `Of ${total} club members, ${chess} play chess, ${poker} play poker and ${both} play both. You meet a chess player. P(they also play poker)?`,
    both,
    chess,
    (a) => [
      `"Given a chess player" shrinks the world to the ${chess} chess players. The other numbers are noise`,
      `${both} of those ${chess} play poker`,
      `${eq(both, chess, a)}`,
    ],
    3,
    [
      {
        value: both / total,
        say: `This divides by the whole club. You already know you met a chess player, so everyone who does not play chess is ruled out and the bottom number gets smaller.`,
      },
      {
        value: both / poker,
        say: `The condition is the wrong way round. This is the chance that a poker player also plays chess, so start from the chess players.`,
      },
      { value: poker / total, say: `This ignores what you were told. Knowing it is a chess player changes who is still possible.` },
      { value: chess / total, say: `This is the chance of meeting a chess player. That has already happened, so count inside the chess players.` },
    ],
  )

const diePenalty = (k: number, face = 1) => {
  const wins = [1, 2, 3, 4, 5, 6].filter((f) => f !== face)
  const total = wins.reduce((x, y) => x + y, 0) - k
  return ratio(
    `You roll a fair die and win its value in £, except that a ${face} costs you £${k}. Expected win, in £?`,
    total,
    6,
    (a) => [`Every face has probability 1/6`, `Add the six payouts: ${wins.join(' + ')} − ${k} = ${total}`, `Divide by 6: ${a}`],
    2,
  )
}

/* ------------------------------- hard ------------------------------- */

const bayes = (prev: number, sens: number, fp: number) => {
  const tp = prev * sens
  const fpn = (100 - prev) * fp
  return ratio(
    `A condition affects ${prev}% of people. A test catches ${sens}% of real cases and wrongly flags ${fp}% of healthy people. Someone tests positive. P(they have it)?`,
    tp,
    tp + fpn,
    (a) => [
      `Picture 10,000 people: ${prev * 100} have it, ${(100 - prev) * 100} do not`,
      `True positives: ${sens}% of ${prev * 100} = ${tp}. False positives: ${fp}% of ${(100 - prev) * 100} = ${fpn}`,
      `Real cases among all positives: ${eq(tp, tp + fpn, a)}`,
    ],
    3,
    [
      {
        value: sens / 100,
        say: `This is how often the test catches a real case. The question runs the other way: out of everyone who tests positive, how many really have it?`,
      },
      {
        value: prev / 100,
        say: `This is the share of people who have it before any test. The positive result is new information, so count only those who test positive.`,
      },
      {
        value: tp / 10000,
        say: `This counts the real cases that test positive out of everybody. Divide by the people who test positive instead, healthy ones included.`,
      },
      { value: 1 - fp / 100, say: `This is how often a healthy person is cleared. It does not say how many of the positives are real.` },
    ],
  )
}

export const WAITS = [
  { q: 'You flip a fair coin until the first head. Expected number of flips?', pn: 1, pd: 2 },
  { q: 'You roll a fair die until the first six. Expected number of rolls?', pn: 1, pd: 6 },
  { q: 'You roll a fair die until it shows a 5 or a 6. Expected number of rolls?', pn: 2, pd: 6 },
  { q: 'You roll two dice until they show a double. Expected number of rolls?', pn: 6, pd: 36 },
  { q: 'You roll two dice until they total 12. Expected number of rolls?', pn: 1, pd: 36 },
  { q: 'You draw a card, put it back and shuffle, until you draw an ace. Expected number of draws?', pn: 4, pd: 52 },
  { q: 'A bag holds 3 red and 4 blue balls. You draw with replacement until you get a red. Expected number of draws?', pn: 3, pd: 7 },
  { q: 'A bag holds 2 red and 3 blue balls. You draw with replacement until you get a red. Expected number of draws?', pn: 2, pd: 5 },
] as const

interface Wait {
  q: string
  pn: number
  pd: number
}

/** "a 2, a 4 or a 6" */
const faceList = (faces: number[]) => {
  const words = faces.map((f) => `a ${f}`)
  return words.length === 1 ? words[0] : `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`
}

const CARD_TARGETS = [
  ['an ace', 4],
  ['a heart', 13],
  ['a face card (J, Q, K)', 12],
  ['a red card', 26],
  ['the ace of spades', 1],
  ['a king or a queen', 8],
] as const

/** a repeated try with a known chance of success: a bag, a die, two dice or a deck */
function randomWait(): Wait {
  const r = random()
  if (r < 0.3) {
    const red = ri(1, 5)
    const blue = ri(1, 6)
    return {
      q: `A bag holds ${red} red and ${blue} blue balls. You draw with replacement until you get a red. Expected number of draws?`,
      pn: red,
      pd: red + blue,
    }
  }
  if (r < 0.5) {
    const faces = shuffled([1, 2, 3, 4, 5, 6])
      .slice(0, ri(1, 4))
      .sort((a, b) => a - b)
    return { q: `You roll a fair die until it shows ${faceList(faces)}. Expected number of rolls?`, pn: faces.length, pd: 6 }
  }
  if (r < 0.7) {
    const t = ri(2, 12)
    return { q: `You roll two dice until they total ${t}. Expected number of rolls?`, pn: sumWays(t).length, pd: 36 }
  }
  if (r < 0.85) {
    const [what, n] = pick(CARD_TARGETS)
    return { q: `You draw a card, put it back and shuffle, until you draw ${what}. Expected number of draws?`, pn: n, pd: 52 }
  }
  return pick(WAITS)
}

const waiting = (v: Wait) =>
  ratio(
    v.q,
    v.pd,
    v.pn,
    (a) => [
      `Chance of success on one try: ${frac(v.pn, v.pd)}`,
      `The expected wait for the first success is 1 ÷ that chance`,
      `1 ÷ ${frac(v.pn, v.pd)} = ${a}`,
    ],
    2,
  )

const fairPrice = (pay: number, s: number) => {
  const ways = sumWays(s).length
  return ratio(
    `A game pays £${pay} if two dice total ${s}, and nothing otherwise. What entry price, in £, makes it fair?`,
    pay * ways,
    36,
    (a) => [`A fair price equals the expected payout`, `P(total ${s}) = ${ways}/36`, `${pay} × ${ways}/36 = ${a}`],
    2,
  )
}

const anySuccess = (pn: number, pd: number, n: number, what: string) => {
  const fail = (pd - pn) ** n
  return ratio(what, pd ** n - fail, pd ** n, (a) => [
    `Go backwards: P(fail on one try) = ${frac(pd - pn, pd)}`,
    `P(fail every time) = (${frac(pd - pn, pd)})^${n} = ${frac(fail, pd ** n)}`,
    `1 − ${frac(fail, pd ** n)} = ${a}`,
  ])
}
const anySix = (n: number) => anySuccess(1, 6, n, `You roll a fair die ${n} times. P(at least one six)?`)
const anyWin = (pn: number, pd: number, n: number) =>
  anySuccess(pn, pd, n, `Each trade wins with probability ${pn}/${pd}, independently. P(at least one win in ${n} trades)?`)

export type DiceEvent = 'six' | 'five' | 'one' | 'double'
const EVENT: Record<DiceEvent, { ask: string; say: string; test: (a: number, b: number) => boolean }> = {
  six: { ask: 'at least one die shows a six', say: 'include a six', test: (a, b) => a === 6 || b === 6 },
  five: { ask: 'at least one die shows a five', say: 'include a five', test: (a, b) => a === 5 || b === 5 },
  one: { ask: 'at least one die shows a one', say: 'include a one', test: (a, b) => a === 1 || b === 1 },
  double: { ask: 'the dice show a double', say: 'are doubles', test: (a, b) => a === b },
}
/** the total is at least `t`, or at most `t` when `up` is false */
const givenTotal = (t: number, ev: DiceEvent, up = true) => {
  let cond = 0
  let hit = 0
  let anyway = 0
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++) {
      if (EVENT[ev].test(a, b)) anyway++
      if (up ? a + b >= t : a + b <= t) {
        cond++
        if (EVENT[ev].test(a, b)) hit++
      }
    }
  return ratio(
    `You roll two dice and are told the total is ${up ? 'at least' : 'at most'} ${t}. P(${EVENT[ev].ask})?`,
    hit,
    cond,
    (a) => [
      `Only outcomes with a total of ${t} or ${up ? 'more' : 'less'} are still possible: ${cond} of the 36`,
      `Of those, ${hit} ${EVENT[ev].say}`,
      `${eq(hit, cond, a)}`,
    ],
    3,
    [
      { value: hit / 36, say: `This still divides by all 36 outcomes. The hint rules many of them out, so the bottom number has to shrink too.` },
      {
        value: anyway / 36,
        say: `This ignores the hint. Cross out every outcome ${up ? 'below' : 'above'} the total you were told, then count again.`,
      },
    ],
  )
}

/** the best expected result on an n-sided die when a roll worth less than `worth` is thrown again, with what is kept */
function keepAbove(n: number, worth: number) {
  const lo = Math.floor(worth) + 1
  let keep = 0
  for (let k = lo; k <= n; k++) keep += k
  return { lo, keep, rerolled: lo - 1, value: (keep + (lo - 1) * worth) / n }
}
const about = (x: number) => (tidy(x) === x ? `= ${x}` : `≈ ${tidy(x)}`)
const upTo = (lo: number, n: number) => (lo === n ? `only ${n}` : `${lo} to ${n}`)

/** one reroll allowed, or two when `twice` is set */
const reroll = (n: number, twice = false): Item => {
  const avg = (n + 1) / 2
  const one = keepAbove(n, avg)
  const last = twice ? keepAbove(n, one.value) : one
  const answer = last.value
  return {
    text: twice
      ? `You roll a fair ${n}-sided die. You may reroll up to twice, and you keep the last roll you make. Playing optimally, what is the expected result?`
      : `You roll a fair ${n}-sided die. You may keep it, or reroll once and keep the second roll. Playing optimally, what is the expected result?`,
    answer,
    tol: 0.01,
    show: tidy(answer) === answer ? undefined : `≈ ${tidy(answer)}`,
    steps: twice
      ? [
          `Work backwards. With one reroll left you keep ${upTo(one.lo, n)} and reroll the rest, which is worth (${one.keep} + ${one.rerolled} × ${avg}) ÷ ${n} ${about(one.value)}`,
          `So on the first roll keep anything that beats ${tidy(one.value)} (${upTo(last.lo, n)}) and reroll the rest`,
          `(${last.keep} + ${last.rerolled} × ${tidy(one.value)}) ÷ ${n} ${about(answer)}`,
        ]
      : [
          `A reroll is worth the plain average of the die: ${avg}`,
          `So keep a first roll that beats ${avg} (${upTo(one.lo, n)}) and reroll the rest`,
          `(${one.keep} + ${one.rerolled} × ${avg}) ÷ ${n} ${about(answer)}`,
        ],
  }
}

/* ------------------------------- insane ------------------------------- */

/** rolls of an n-sided die (or cereal boxes with n toys) until `want` different ones have turned up, all n by default */
const collectAll = (n: number, want = n, toys = false): Item => {
  let answer = 0
  const terms: string[] = []
  for (let k = n; k > n - want; k--) {
    answer += n / k
    terms.push(`${n}/${k}`)
  }
  const exact = tidy(answer) === answer
  const [thing, tries] = toys ? ['toys', 'boxes'] : ['faces', 'rolls']
  const text = toys
    ? `Each cereal box holds one of ${n} toys, all equally likely. Expected number of boxes ${want === n ? 'to collect the whole set' : `until you have ${want} different toys`}?`
    : `You roll a fair ${n}-sided die until ${want === n ? 'every face has appeared at least once' : `${want} different faces have appeared`}. Expected number of rolls?`
  return {
    text,
    answer,
    tol: 0.05,
    show: exact ? undefined : `≈ ${tidy(answer)}`,
    steps: [
      `While k ${thing} are still missing, each ${toys ? 'box' : 'roll'} brings a new one with probability k/${n}, so that stage lasts ${n}/k ${tries} on average`,
      want === n ? `Add the stages: ${terms.join(' + ')}` : `You stop once ${want} have turned up, so add the first ${want} stages: ${terms.join(' + ')}`,
      exact ? `= ${answer}` : `≈ ${tidy(answer)}`,
    ],
  }
}

const ruinChance = (a: number, n: number) =>
  ratio(`You start with £${a} and bet £1 on a fair coin each round, stopping at £${n} or at £0. P(you reach £${n})?`, a, n, (s) => [
    `A fair game cannot change your expected money: it stays £${a}`,
    `You end with £${n} or £0, so p × ${n} + (1 − p) × 0 = ${a}`,
    `p = ${eq(a, n, s)}`,
  ])

const ruinTime = (a: number, n: number): Item => ({
  text: `You start with £${a} and bet £1 on a fair coin each round, stopping at £${n} or at £0. Expected number of rounds?`,
  answer: a * (n - a),
  steps: [`For a fair £1 walk, expected duration = (distance to the bottom) × (distance to the top)`, `${a} × ${n - a}`, `= ${a * (n - a)}`],
})

/** runs of a success with chance 1/m, and the longest run each one is asked for */
export const RUNS = [
  { m: 2, most: 6, ask: (n: number) => `You flip a fair coin until you get ${n} heads in a row. Expected number of flips?`, tries: 'flips', run: 'heads' },
  {
    m: 2,
    most: 5,
    ask: (n: number) => `You roll a fair die until it shows an even number ${n} times in a row. Expected number of rolls?`,
    tries: 'rolls',
    run: 'evens',
  },
  {
    m: 2,
    most: 5,
    ask: (n: number) => `You draw a card, put it back and shuffle, until you have drawn ${n} red cards in a row. Expected number of draws?`,
    tries: 'draws',
    run: 'reds',
  },
  {
    m: 3,
    most: 4,
    ask: (n: number) => `You roll a fair die until it shows a 5 or a 6 ${n} times in a row. Expected number of rolls?`,
    tries: 'rolls',
    run: 'hits',
  },
  { m: 6, most: 3, ask: (n: number) => `You roll a fair die until you get ${n} sixes in a row. Expected number of rolls?`, tries: 'rolls', run: 'sixes' },
] as const

const streak = (n: number, kind = 0): Item => {
  const { m, ask, tries, run } = RUNS[kind]
  const chain: string[] = []
  let e = 0
  for (let k = 1; k <= n; k++) {
    e = m * e + m
    chain.push(`E(${k}) = ${e}`)
  }
  return {
    text: ask(n),
    answer: e,
    steps: [
      `Let E(k) be the ${tries} needed for k ${run} in a row. With k − 1 in hand, the next one finishes it or throws you back to zero`,
      `That gives E(k) = ${m} × E(k − 1) + ${m}, starting from E(0) = 0`,
      chain.join(', '),
    ],
  }
}

/** win chances in steps of 5% against odds of 1 to 5 to 1, kept when the bet has an edge and the sums come out in halves */
export const KELLY_BETS: [number, number][] = [1, 2, 3, 4, 5].flatMap((b) =>
  Array.from({ length: 14 }, (_, i) => 15 + i * 5)
    .filter((p) => p - (100 - p) / b > 0 && Number.isInteger(((100 - p) / b) * 2))
    .map((p): [number, number] => [p, b]),
)

const kelly = (p: number, b: number): Item => {
  const answer = p - (100 - p) / b
  return {
    text: `A bet pays ${b} to 1 and wins with probability ${p}%. What percentage of the bankroll does the Kelly rule stake?`,
    answer,
    tol: 0.01,
    steps: [
      `Kelly stake = p − (1 − p) ÷ b, where b is the profit per £1 staked`,
      `${p}% − ${100 - p}% ÷ ${b} = ${p}% − ${tidy((100 - p) / b)}%`,
      `= ${tidy(answer)}%`,
    ],
  }
}

const trickCoin = (fair: number, n: number) =>
  ratio(
    `A bag has ${fair} fair ${fair === 1 ? 'coin' : 'coins'} and one double-headed coin. You pick one at random and flip ${n} ${n === 1 ? 'head' : 'heads in a row'}. P(you hold the double-headed coin)?`,
    2 ** n,
    2 ** n + fair,
    (a) => [
      `Weigh each story by how well it explains what you saw`,
      `Double-headed: 1 coin × 1. Fair: ${fair} ${fair === 1 ? 'coin' : 'coins'} × 1/${2 ** n}`,
      `Scale both by ${2 ** n}: ${2 ** n} against ${fair}`,
      `${eq(2 ** n, 2 ** n + fair, a)}`,
    ],
  )

const extreme = (n: number, kind: 'higher' | 'lower', dice: 2 | 3 = 2) => {
  let sum = 0
  for (let k = 1; k <= n; k++) sum += k * (kind === 'higher' ? k ** dice - (k - 1) ** dice : (n - k + 1) ** dice - (n - k) ** dice)
  const all = n ** dice
  const pair = dice === 2
  const word = pair ? kind : kind === 'higher' ? 'highest' : 'lowest'
  return ratio(
    `You roll ${pair ? 'two' : 'three'} fair ${n}-sided dice. Expected value of the ${word} roll?`,
    sum,
    all,
    (a) => [
      pair
        ? kind === 'higher'
          ? `P(higher roll = k) = (2k − 1)/${all}: k² outcomes are at most k, and (k − 1)² of those are below it`
          : `P(lower roll = k) = (2(${n} − k) + 1)/${all}: count outcomes where both are at least k, minus those where both are above it`
        : kind === 'higher'
          ? `P(highest roll = k) = (k³ − (k − 1)³)/${all}: k³ outcomes are all at most k, and (k − 1)³ of those are all below it`
          : `P(lowest roll = k) = ((${n} − k + 1)³ − (${n} − k)³)/${all}: outcomes where all three are at least k, minus those where all are above it`,
      `Sum k × that count for k = 1 to ${n}: ${sum}`,
      `${eq(sum, all, a)}`,
    ],
    2,
  )
}

/** pure builders, exported so tests can check textbook values */
export const build = {
  single,
  anyHead,
  bothRolls,
  firstSecond,
  diceRange,
  diceGap,
  eitherFace,
  diceSum,
  spinner,
  noReplace,
  overlap,
  combos,
  exactHeads,
  given,
  diePenalty,
  bayes,
  waiting,
  fairPrice,
  anySix,
  anyWin,
  givenTotal,
  reroll,
  collectAll,
  ruinChance,
  ruinTime,
  streak,
  kelly,
  trickCoin,
  extreme,
}

function randomFaces() {
  // Fisher-Yates shuffle: every order is equally likely and the daily set comes out the same in every browser
  const all = [1, 2, 3, 4, 5, 6]
  for (let i = all.length - 1; i > 0; i--) {
    const j = ri(0, i)
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return all.slice(0, ri(2, 4)).sort((a, b) => a - b)
}

const METHODS: Method[] = [
  {
    id: 'p-single',
    zone: 'easy',
    title: 'Count what you want',
    idea: 'Probability is outcomes you want over all outcomes, when each is equally likely.',
    make: () => single(ri(1, 8), ri(1, 8)),
  },
  {
    id: 'p-any-head',
    zone: 'easy',
    title: 'At least one: go backwards',
    idea: 'For "at least one", work out the chance of none and subtract it from 1.',
    make: () => anyHead(ri(2, 5), ri(0, AT_LEAST.length - 1)),
  },
  {
    id: 'p-and',
    zone: 'easy',
    title: 'And means multiply',
    idea: 'When events do not affect each other, multiply their probabilities.',
    make: () => (random() < 0.25 ? bothRolls(ri(2, 5)) : firstSecond(pick(DIE_EVENTS), pick(DIE_EVENTS))),
  },
  {
    id: 'p-or',
    zone: 'easy',
    title: 'Or means add',
    idea: 'When events cannot happen together, add their probabilities.',
    make: () => eitherFace(randomFaces()),
  },
  {
    id: 'p-dice-sum',
    zone: 'easy',
    title: 'Two dice, 36 outcomes',
    idea: 'List the ways to make the total out of the 36 equally likely rolls.',
    make: () => {
      const r = random()
      if (r < 0.55) return diceSum(ri(2, 12))
      if (r < 0.8) return random() < 0.5 ? diceRange(ri(9, 11), true) : diceRange(ri(3, 5), false)
      return diceGap(ri(1, 5))
    },
  },
  {
    id: 'p-ev',
    zone: 'easy',
    title: 'Expected value',
    idea: 'Multiply each payout by its probability and add them up.',
    make: () => {
      const pd = pick([2, 4, 5])
      return spinner(pd * ri(2, 6), pd * ri(0, 1), ri(1, pd - 1), pd)
    },
  },

  {
    id: 'p-no-replace',
    zone: 'medium',
    title: 'Drawing without replacement',
    idea: 'After each draw the bag has changed, so the next probability changes too.',
    make: () => noReplace(ri(2, 6), ri(2, 6)),
  },
  {
    id: 'p-overlap',
    zone: 'medium',
    title: 'Or, when they overlap',
    idea: 'Add the two groups, then subtract what was counted twice.',
    make: () => overlap(random() < 0.7 ? cardOverlap() : dieOverlap()),
  },
  {
    id: 'p-combos',
    zone: 'medium',
    title: 'Counting groups',
    idea: 'Count ordered picks, then divide by the number of orderings.',
    make: () => {
      const n = ri(5, 12)
      return combos(n, ri(2, Math.min(4, n - 2)), ri(0, GROUPS.length - 1))
    },
  },
  {
    id: 'p-exact-heads',
    zone: 'medium',
    title: 'Exactly k heads',
    idea: 'Count the sequences with exactly k heads and divide by all sequences.',
    make: () => {
      const n = ri(3, 6)
      return exactHeads(n, ri(1, n - 1), random() < 0.5 ? 'head' : 'tail')
    },
  },
  {
    id: 'p-given',
    zone: 'medium',
    title: 'Given that…',
    idea: 'A condition shrinks the world. Count only inside what is still possible.',
    make: () => {
      const chess = ri(8, 20)
      const both = ri(2, chess - 2)
      const poker = both + ri(1, 10)
      return given(chess + poker - both + ri(2, 10), chess, poker, both)
    },
  },
  {
    id: 'p-die-penalty',
    zone: 'medium',
    title: 'Expected value with a loss',
    idea: 'A loss is just a negative payout. Weigh it the same way.',
    make: () => diePenalty(ri(1, 12), ri(1, 6)),
  },

  {
    id: 'p-bayes',
    zone: 'hard',
    title: 'The positive test',
    idea: 'Turn percentages into people. Then ask what share of the positives are real.',
    make: () => bayes(pick([1, 2, 5, 10]), pick([80, 90, 95, 99]), pick([2, 5, 10])),
  },
  {
    id: 'p-waiting',
    zone: 'hard',
    title: 'How long until it happens',
    idea: 'The expected wait for an event with probability p is 1 ÷ p tries.',
    make: () => waiting(randomWait()),
  },
  {
    id: 'p-fair-price',
    zone: 'hard',
    title: 'Pricing a game',
    idea: 'The fair price of a game is its expected payout.',
    make: () => fairPrice(pick([18, 36, 72, 180]), ri(4, 10)),
  },
  {
    id: 'p-any-success',
    zone: 'hard',
    title: 'At least one success',
    idea: 'Raise the chance of failing to the number of tries, and subtract from 1.',
    make: () => {
      if (random() < 0.5) return anySix(ri(2, 4))
      const [pn, pd] = pick([
        [1, 4],
        [1, 5],
        [2, 5],
        [1, 2],
      ] as const)
      return anyWin(pn, pd, ri(2, 4))
    },
  },
  {
    id: 'p-given-total',
    zone: 'hard',
    title: 'Dice with a hint',
    idea: 'Cross out every outcome the hint rules out, then count in what is left.',
    make: () =>
      random() < 0.65 ? givenTotal(ri(7, 10), pick(['six', 'five', 'double'] as const)) : givenTotal(ri(4, 7), pick(['one', 'double'] as const), false),
  },
  {
    id: 'p-reroll',
    zone: 'hard',
    title: 'Keep or reroll',
    idea: 'Keep a roll only if it beats what a fresh roll is worth on average.',
    make: () => (random() < 0.7 ? reroll(ri(4, 20)) : reroll(pick([4, 6, 8, 10, 12, 20]), true)),
  },

  {
    id: 'p-collect',
    zone: 'insane',
    title: 'Seeing every face',
    idea: 'Split the wait into stages, one per new face, and add the expected length of each.',
    make: () => {
      const r = random()
      if (r < 0.6) {
        const n = ri(3, 8)
        return collectAll(n, n, r < 0.3)
      }
      const n = pick([6, 8, 10, 12])
      return collectAll(n, ri(2, n - 1), random() < 0.5)
    },
  },
  {
    id: 'p-ruin',
    zone: 'insane',
    title: "Gambler's ruin",
    idea: 'A fair game keeps your expected money the same, which gives the chance of ruin, and the expected number of rounds is a × (n − a).',
    make: () => {
      const n = ri(4, 12)
      const a = ri(1, n - 1)
      return random() < 0.5 ? ruinChance(a, n) : ruinTime(a, n)
    },
  },
  {
    id: 'p-streak',
    zone: 'insane',
    title: 'Heads in a row',
    idea: 'Write the expected wait in terms of itself, since one flip either helps or resets you.',
    make: () => {
      const kind = ri(0, RUNS.length - 1)
      return streak(ri(2, RUNS[kind].most), kind)
    },
  },
  {
    id: 'p-kelly',
    zone: 'insane',
    title: 'How much to stake',
    idea: 'The Kelly rule sizes a bet by its edge divided by its odds. It is the stake that makes your money grow fastest in the long run.',
    make: () => {
      const [p, b] = pick(KELLY_BETS)
      return kelly(p, b)
    },
  },
  {
    id: 'p-trick-coin',
    zone: 'insane',
    title: 'The double-headed coin',
    idea: 'Compare how strongly each explanation predicts what you saw.',
    make: () => trickCoin(pick([1, 2, 3, 9]), ri(1, 5)),
  },
  {
    id: 'p-extreme',
    zone: 'insane',
    title: 'The higher or lower of two dice',
    idea: 'Find the chance that the higher (or lower) roll equals each value, then take the weighted sum.',
    make: () => {
      const kind = pick(['higher', 'lower'] as const)
      return random() < 0.75 ? extreme(pick([3, 4, 5, 6, 8, 10, 12]), kind) : extreme(pick([4, 6]), kind, 3)
    },
  },
]

export const PROB: Course = {
  skill: 'prob',
  zones: zones({
    easy: 'Single events: count outcomes, multiply for "and", add for "or".',
    medium: 'Draws that change the odds, overlaps, counting and conditions.',
    hard: 'Bayes, waiting times and pricing a game, all standard interview ground.',
    insane: 'The classic quant-interview brainteasers, each with the idea that cracks it.',
  }),
  methods: METHODS,
  entryHint: 'Type a fraction like 5/36, or a decimal.',
}

/** mixed interview round of hard and insane questions, each method used once before any repeats */
export function roundMaker(): () => Item {
  let queue: Method[] = []
  return () => {
    if (queue.length === 0) queue = shuffled(METHODS.filter((m) => m.zone === 'hard' || m.zone === 'insane'))
    return made(queue.pop()!)
  }
}
