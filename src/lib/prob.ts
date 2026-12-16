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

const anyHead = (n: number) =>
  ratio(`You flip a fair coin ${n} ${n === 1 ? 'time' : 'times'}. P(at least one head)?`, 2 ** n - 1, 2 ** n, (a) => [
    `"At least one" is easier backwards: the only way to fail is all tails`,
    `P(all tails) = 1/${2 ** n}`,
    `1 − ${eq(1, 2 ** n, a)}`,
  ])

const bothRolls = (k: number) => {
  const m = 7 - k
  return ratio(`You roll a fair die twice. P(both rolls are ${k} or higher)?`, m * m, 36, (a) => [
    `One roll: ${m} of the 6 faces work, so ${frac(m, 6)}`,
    `The rolls do not affect each other, so multiply: ${frac(m, 6)} × ${frac(m, 6)}`,
    `= ${a}`,
  ])
}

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

const overlap = (v: (typeof OVERLAPS)[number]) =>
  ratio(v.q, v.a + v.b - v.both, v.total, (a) => [
    `Count each group: ${v.a} + ${v.b} = ${v.a + v.b}`,
    `${v.both} ${v.both === 1 ? 'outcome is' : 'outcomes are'} in both groups and got counted twice: ${v.a + v.b} − ${v.both} = ${v.a + v.b - v.both}`,
    `${eq(v.a + v.b - v.both, v.total, a)}`,
  ])

const combos = (n: number, k: number): Item => {
  const ordered = Array.from({ length: k }, (_, i) => n - i)
  const perm = ordered.reduce((x, y) => x * y, 1)
  const kf = Array.from({ length: k }, (_, i) => i + 1).reduce((x, y) => x * y, 1)
  return {
    text: `How many different groups of ${k} can be chosen from ${n} people?`,
    answer: perm / kf,
    steps: [
      `Pick them one at a time: ${ordered.join(' × ')} = ${perm}`,
      `Each group was counted once per ordering, and ${k} people can be ordered ${kf} ways`,
      `${perm} ÷ ${kf} = ${perm / kf}`,
    ],
  }
}

const exactHeads = (n: number, k: number) =>
  ratio(`You flip a fair coin ${n} times. P(exactly ${k} ${k === 1 ? 'head' : 'heads'})?`, choose(n, k), 2 ** n, (a) => [
    `All sequences of ${n} flips: ${2 ** n}, equally likely`,
    `Sequences with exactly ${k} ${k === 1 ? 'head' : 'heads'}: choose which flips are heads, ${choose(n, k)} ways`,
    `${eq(choose(n, k), 2 ** n, a)}`,
  ])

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

const diePenalty = (k: number) =>
  ratio(
    `You roll a fair die and win its value in £, except that a 1 costs you £${k}. Expected win, in £?`,
    20 - k,
    6,
    (a) => [`Every face has probability 1/6`, `Add the six payouts: 2 + 3 + 4 + 5 + 6 − ${k} = ${20 - k}`, `Divide by 6: ${a}`],
    2,
  )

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

const waiting = (v: (typeof WAITS)[number]) =>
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

export type DiceEvent = 'six' | 'double'
const EVENT: Record<DiceEvent, { ask: string; say: string; test: (a: number, b: number) => boolean }> = {
  six: { ask: 'at least one die shows a six', say: 'include a six', test: (a, b) => a === 6 || b === 6 },
  double: { ask: 'the dice show a double', say: 'are doubles', test: (a, b) => a === b },
}
const givenTotal = (t: number, ev: DiceEvent) => {
  let cond = 0
  let hit = 0
  for (let a = 1; a <= 6; a++)
    for (let b = 1; b <= 6; b++)
      if (a + b >= t) {
        cond++
        if (EVENT[ev].test(a, b)) hit++
      }
  return ratio(
    `You roll two dice and are told the total is at least ${t}. P(${EVENT[ev].ask})?`,
    hit,
    cond,
    (a) => [`Only outcomes with a total of ${t} or more are still possible: ${cond} of the 36`, `Of those, ${hit} ${EVENT[ev].say}`, `${eq(hit, cond, a)}`],
    3,
    [
      { value: hit / 36, say: `This still divides by all 36 outcomes. The hint rules many of them out, so the bottom number has to shrink too.` },
      { value: ev === 'six' ? 11 / 36 : 6 / 36, say: `This ignores the hint. Cross out every outcome below the total you were told, then count again.` },
    ],
  )
}

const reroll = (n: number): Item => {
  const avg = (n + 1) / 2
  const lo = Math.floor(avg) + 1
  let keep = 0
  for (let k = lo; k <= n; k++) keep += k
  const rerolled = lo - 1
  const answer = (keep + rerolled * avg) / n
  return {
    text: `You roll a fair ${n}-sided die. You may keep it, or reroll once and keep the second roll. Playing optimally, what is the expected result?`,
    answer,
    tol: 0.01,
    steps: [
      `A reroll is worth the plain average of the die: ${avg}`,
      `So keep a first roll that beats ${avg} (${lo} to ${n}) and reroll anything lower`,
      `(${keep} + ${rerolled} × ${avg}) ÷ ${n} = ${tidy(answer)}`,
    ],
  }
}

/* ------------------------------- insane ------------------------------- */

const collectAll = (n: number): Item => {
  let answer = 0
  const terms: string[] = []
  for (let k = n; k >= 1; k--) {
    answer += n / k
    terms.push(`${n}/${k}`)
  }
  const exact = tidy(answer) === answer
  return {
    text: `You roll a fair ${n}-sided die until every face has appeared at least once. Expected number of rolls?`,
    answer,
    tol: 0.05,
    show: exact ? undefined : `≈ ${tidy(answer)}`,
    steps: [
      `While k faces are still missing, each roll finds a new one with probability k/${n}, so that stage lasts ${n}/k rolls on average`,
      `Add the stages: ${terms.join(' + ')}`,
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

const streak = (n: number): Item => {
  const chain: string[] = []
  let e = 0
  for (let k = 1; k <= n; k++) {
    e = 2 * e + 2
    chain.push(`E(${k}) = ${e}`)
  }
  return {
    text: `You flip a fair coin until you get ${n} heads in a row. Expected number of flips?`,
    answer: e,
    steps: [
      `Let E(k) be the flips needed for k heads in a row. With k − 1 in hand, the next flip finishes it or throws you back to zero`,
      `That gives E(k) = 2 × E(k − 1) + 2, starting from E(0) = 0`,
      chain.join(', '),
    ],
  }
}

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

const extreme = (n: number, kind: 'higher' | 'lower') => {
  let sum = 0
  for (let k = 1; k <= n; k++) sum += k * (kind === 'higher' ? 2 * k - 1 : 2 * (n - k) + 1)
  return ratio(
    `You roll two fair ${n}-sided dice. Expected value of the ${kind} roll?`,
    sum,
    n * n,
    (a) => [
      kind === 'higher'
        ? `P(higher roll = k) = (2k − 1)/${n * n}: k² outcomes are at most k, and (k − 1)² of those are below it`
        : `P(lower roll = k) = (2(${n} − k) + 1)/${n * n}: count outcomes where both are at least k, minus those where both are above it`,
      `Sum k × that count for k = 1 to ${n}: ${sum}`,
      `${eq(sum, n * n, a)}`,
    ],
    2,
  )
}

/** pure builders, exported so tests can check textbook values */
export const build = {
  single,
  anyHead,
  bothRolls,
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
  // Fisher-Yates shuffle, since browsers sort differently with sort(() => random() - 0.5) and the daily set must not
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
    make: () => anyHead(ri(2, 5)),
  },
  {
    id: 'p-and',
    zone: 'easy',
    title: 'And means multiply',
    idea: 'When events do not affect each other, multiply their probabilities.',
    make: () => bothRolls(ri(2, 5)),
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
    make: () => diceSum(ri(3, 11)),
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
    make: () => overlap(pick(OVERLAPS)),
  },
  {
    id: 'p-combos',
    zone: 'medium',
    title: 'Counting groups',
    idea: 'Count ordered picks, then divide by the number of orderings.',
    make: () => {
      const n = ri(5, 10)
      return combos(n, ri(2, Math.min(4, n - 2)))
    },
  },
  {
    id: 'p-exact-heads',
    zone: 'medium',
    title: 'Exactly k heads',
    idea: 'Count the sequences with exactly k heads and divide by all sequences.',
    make: () => {
      const n = ri(3, 6)
      return exactHeads(n, ri(1, n - 1))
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
    make: () => diePenalty(ri(1, 12)),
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
    make: () => waiting(pick(WAITS)),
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
    make: () => givenTotal(ri(8, 10), pick(['six', 'double'] as const)),
  },
  {
    id: 'p-reroll',
    zone: 'hard',
    title: 'Keep or reroll',
    idea: 'Keep a roll only if it beats what a fresh roll is worth on average.',
    make: () => reroll(pick([4, 6, 8, 10, 12, 20])),
  },

  {
    id: 'p-collect',
    zone: 'insane',
    title: 'Seeing every face',
    idea: 'Split the wait into stages, one per new face, and add the expected length of each.',
    make: () => collectAll(pick([3, 4, 5, 6])),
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
    make: () => streak(ri(2, 5)),
  },
  {
    id: 'p-kelly',
    zone: 'insane',
    title: 'How much to stake',
    idea: 'The Kelly rule sizes a bet by its edge divided by its odds. It is the stake that makes your money grow fastest in the long run.',
    make: () => {
      const [p, b] = pick([
        [55, 1],
        [60, 1],
        [70, 1],
        [40, 2],
        [50, 2],
        [60, 2],
        [40, 3],
        [55, 3],
        [25, 4],
        [30, 4],
      ] as const)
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
    make: () => extreme(pick([4, 6, 8]), pick(['higher', 'lower'] as const)),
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
