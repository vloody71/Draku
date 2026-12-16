/**
 * Works out what may have gone wrong from the number a student gave, with fixed rules and no model.
 *
 * Each known slip is replayed on the same numbers. When the result is exactly what the student typed, that slip is
 * one way to get their answer, which is a fact. Nobody can see their working though, so it is never put as certain,
 * and when the match is looser or two slips fit, `guess` is set and the wording says so.
 * A sentence here never contains the right answer, since it is also shown while the student is still trying.
 */
import { parseAnswer, type Item, type Tile } from './course'

export interface Diagnosis {
  say: string
  guess: boolean
}

/** a wrong answer a known slip leads to */
export interface Trap {
  value: number
  /** what that slip is and where to look, without the right answer */
  say: string
}

const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol + 1e-9
const tidy = (x: number) => Number(x.toFixed(6))
const places = (s: string) => s.split('.')[1]?.length ?? 0

/** column by column from the right, `f` gives each column's digit with nothing carried or borrowed */
function columns(a: number, b: number, f: (x: number, y: number) => number) {
  let out = 0
  for (let p = 1; p <= Math.max(a, b); p *= 10) out += f(Math.floor(a / p) % 10, Math.floor(b / p) % 10) * p
  return out
}

const SIZE =
  'The digits are right, but the decimal point or a zero slipped, so the size is wrong. Round the numbers first and ask how big the answer should be.'

interface Sum {
  a: number
  b: number
  op: string
  /** 10 to the number of decimals, so columns can be read as whole numbers */
  scale: number
}

function readSum(text: string): Sum | null {
  const m = text.match(/^([\d.]+) ([+−×÷]) ([\d.]+)$/)
  if (!m) return null
  return { a: Number(m[1]), b: Number(m[3]), op: m[2], scale: 10 ** Math.max(places(m[1]), places(m[3])) }
}

const readPercent = (text: string) => {
  const m = text.match(/^([\d.]+)% of ([\d.]+)$/)
  return m ? { p: Number(m[1]), n: Number(m[2]) } : null
}

/** slips that lead to one exact number, most telling first */
export function traps(item: Item): Trap[] {
  const list: Trap[] = [...(item.traps ?? [])]
  const right = item.answer
  const sum = readSum(item.text)
  const pct = readPercent(item.text)
  if (sum) {
    const { a, b, op, scale } = sum
    const [A, B] = [Math.round(a * scale), Math.round(b * scale)]
    if (op === '+') {
      list.push({
        value: columns(A, B, (x, y) => (x + y) % 10) / scale,
        say: 'A carry is missing. When a column adds up to ten or more, one ten moves into the next column.',
      })
      // the top column keeps both digits, as people write it, with the carries below it dropped
      const top = 10 ** (String(Math.min(A, B)).length - 1)
      if (String(A).length === String(B).length)
        list.push({
          value: ((Math.floor(A / top) + Math.floor(B / top)) * top + columns(A % top, B % top, (x, y) => (x + y) % 10)) / scale,
          say: 'A carry is missing. When a column adds up to ten or more, one ten moves into the next column.',
        })
      list.push({ value: tidy(Math.abs(a - b)), say: 'The two numbers were subtracted, and the sign here is a plus.' })
    }
    if (op === '−') {
      list.push({
        value: columns(A, B, (x, y) => Math.abs(x - y)) / scale,
        say: 'In one column the smaller digit was taken from the bigger one the wrong way round. When the top digit is smaller, borrow a ten first.',
      })
      list.push({ value: tidy(a + b), say: 'The two numbers were added, and the sign here is a minus.' })
    }
    if (op === '×') {
      if (scale === 1 && a > 9 && b > 9) {
        const [ta, oa, tb, ob] = [a - (a % 10), a % 10, b - (b % 10), b % 10]
        list.push({
          value: ta * tb + oa * ob,
          say: `Only tens times tens and ones times ones were counted. The two cross parts are missing: ${ta} × ${ob} and ${oa} × ${tb}.`,
        })
        list.push({ value: a * tb, say: `Only the tens of ${b} were used. ${a} still has to be multiplied by the ones.` })
        list.push({ value: a * ob, say: `Only the ones of ${b} were used. ${a} still has to be multiplied by the tens.` })
      }
      list.push({ value: tidy(a + b), say: 'The two numbers were added, and the sign here is a times.' })
    }
    if (op === '÷') list.push({ value: tidy(a * b), say: 'The two numbers were multiplied, and the sign here is a division.' })
  }
  if (pct) {
    const { p, n } = pct
    list.push({ value: p, say: `${p} is the percentage itself. The question asks how much of ${n} that percentage is.` })
    list.push({ value: tidy(n - right), say: 'This is what is left after the percentage is taken away. The question asks for the part itself.' })
    list.push({ value: tidy(n + right), say: 'This is the total after the percentage is added on. The question asks for the part itself.' })
    list.push({ value: tidy(n / p), say: `${n} was divided by ${p}. "Per cent" means out of a hundred, so find 1% or 10% first.` })
  }
  if (sum || pct) for (const k of [10, 100, 0.1, 0.01]) list.push({ value: tidy(right * k), say: SIZE })
  const square = item.text.match(/^(\d+)²$/)
  if (square) {
    const n = Number(square[1])
    const [tens, ones] = [n - (n % 10), n % 10]
    list.push({ value: n * 2, say: `The number was doubled. Squared means ${n} × ${n}.` })
    if (tens && ones)
      list.push({
        value: tens ** 2 + ones ** 2,
        say: `Only ${tens} × ${tens} and ${ones} × ${ones} were counted. ${tens} also meets ${ones} twice, so two pieces of ${tens} × ${ones} are missing.`,
      })
  }
  // a slip that happens to give the right answer says nothing
  return list.filter((t) => !near(t.value, right, item.tol) && Number.isFinite(t.value))
}

/** looser signs for a sum that no exact slip explains */
function closeCall({ a, b, op, scale }: Sum, given: number, right: number): string | null {
  const [G, R] = [Math.round(given * scale), Math.round(right * scale)]
  if (op === '+' || op === '−') {
    const [A, B] = [Math.round(a * scale), Math.round(b * scale)]
    const off = Math.abs(G - R)
    if (near(G / scale, given) && off < 10 && Math.floor(G / 10) === Math.floor(R / 10))
      return `You are very close, only the last digit is off. Do the last column again: ${A % 10} ${op} ${B % 10}${op === '−' && A % 10 < B % 10 ? ', with a ten borrowed' : ''}.`
    if (off >= 10 && /^10*$/.test(String(off)))
      return `One column is out by one, which usually means a ${op === '+' ? 'carry' : 'borrow'} was lost or used twice.`
  }
  if (op === '×' && (near(Math.abs(given - right), a) || near(Math.abs(given - right), b)))
    return 'You are exactly one group out, so one group was probably counted twice or left out.'
  if (op === '÷' && Number.isInteger(given) && given > 0 && given < 100000)
    return `Check it by multiplying back: ${given} × ${b} = ${tidy(given * b)}, and it should come to ${a}.`
  return null
}

/** the likely slip behind a wrong answer, null when nothing known fits */
export function diagnose(item: Item, given: string | number | null): Diagnosis | null {
  if (given === null || given === 'skipped' || item.options || item.choices || item.within || item.study) return null
  const n = typeof given === 'number' ? given : parseAnswer(given)
  if (n === null || near(n, item.answer, item.tol)) return null
  // a probability may be typed as a rounded decimal
  const hits = [
    ...new Set(
      traps(item)
        .filter((t) => near(n, t.value, item.tol && item.tol < 0.02 ? item.tol : 1e-6))
        .map((t) => t.say),
    ),
  ]
  if (hits.length) return { say: hits[0], guess: hits.length > 1 }
  const sum = readSum(item.text)
  const loose = sum && closeCall(sum, n, item.answer)
  return loose ? { say: loose, guess: true } : null
}

/** the diagnosis as Alden says it, open about how sure it is */
export const diagnosisWords = (d: Diagnosis) =>
  d.guess ? `This is a guess from your answer alone. ${d.say}` : `One common slip gives exactly your answer. ${d.say}`

/* ------------------------------- one attempt against the one before ------------------------------- */

/** questions where a nearer number is not a better one, since the answer is a digit or a remainder */
const NO_SIZE = /last digit|remainder/i
/** turning a circle or a square by a quarter changes nothing to look at */
const TURNS: Record<string, number> = { circle: 1, square: 90, diamond: 90 }

/** how many things differ between two tiles, null when they cannot be compared */
function tileGap(a: Tile, b: Tile): number | null {
  if (a.kind === 'dots' && b.kind === 'dots')
    return a.side === b.side ? a.on.filter((c) => !b.on.includes(c)).length + b.on.filter((c) => !a.on.includes(c)).length : null
  if (a.kind !== 'shape' || b.kind !== 'shape') return null
  const turn = (t: typeof a) => (((t.rot % 360) + 360) % 360) % (t.fill === 'half' ? 360 : (TURNS[t.shape] ?? 360))
  return Number(a.shape !== b.shape) + Number(a.n !== b.n) + Number(a.fill !== b.fill) + Number(turn(a) !== turn(b))
}

const better = (was: number, now: number, unit: (n: number) => string) =>
  now < was ? `You're closer now: ${unit(now)}, where your try before had ${unit(was)}.` : null

/**
 * Says how the latest wrong answer compares with the one before it, and only what can be measured: distance for a
 * number, digits in place for something memorised, details that match for a tile. Nothing is said for worded options,
 * where one wrong choice is no nearer than another. It leans on the right answer, so it waits for the solution.
 */
export function compareTries(item: Item, before: string | number | null, given: string | number | null): string | null {
  if (before === null || given === null || before === 'skipped' || given === 'skipped' || item.choices) return null
  if (item.options) {
    const gap = (g: string | number) => (typeof g === 'number' && item.options![g] ? tileGap(item.options![g], item.options![item.answer]) : null)
    const [was, now] = [gap(before), gap(given)]
    return was === null || now === null ? null : better(was, now, (n) => `${n} ${n === 1 ? 'detail' : 'details'} off`)
  }
  const [b, g] = [before, given].map((x) => (typeof x === 'number' ? x : parseAnswer(x)))
  if (b === null || g === null) return null
  if (near(b, g)) return 'That is the same answer as your try before, so the slip is still in the same place.'
  if (item.study) {
    if (item.study.style !== 'digits') return null
    const right = String(item.answer)
    const off = (x: string | number) => (String(x).length === right.length ? [...right].filter((d, i) => d !== String(x)[i]).length : null)
    const [was, now] = [off(before), off(given)]
    return was === null || now === null ? null : better(was, now, (n) => `${n} ${n === 1 ? 'digit' : 'digits'} out of place`)
  }
  if (NO_SIZE.test(item.text)) return null
  if (item.within) {
    // an estimate is judged by how many times too big or too small it is
    if (b <= 0 || g <= 0) return null
    const [was, now] = [b, g].map((x) => Math.max(x / item.answer, item.answer / x))
    return now < was * 0.95 ? `You're closer now: ${tidyTimes(now)} times out, where your try before was ${tidyTimes(was)} times out.` : null
  }
  const [was, now] = [Math.abs(b - item.answer), Math.abs(g - item.answer)]
  if (!(now < was) || near(now, was)) return null
  return Number.isInteger(item.answer) && Number.isInteger(g)
    ? `You're closer now: ${now} away from it, and your try before was further off.`
    : "You're closer now: this try is nearer than the one before."
}

const tidyTimes = (x: number) => (x >= 10 ? Math.round(x).toLocaleString('en-US') : x.toFixed(1))
