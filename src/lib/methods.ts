/** Quick-maths course: four zones of mental-arithmetic methods, each with a generator that also explains itself. */
import { zones, type Course, type Item, type Method } from './course'

const ri = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a
const pick = <T,>(xs: readonly T[]): T => xs[ri(0, xs.length - 1)]
/** kill binary-float noise such as 0.30000000000000004 */
const tidy = (x: number, dp = 2) => Number(x.toFixed(dp))
const pad2 = (n: number) => String(n).padStart(2, '0')
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const sup = (n: number) => String(n).replace(/\d/g, (d) => SUP[Number(d)])

/* ------------------------------- easy ------------------------------- */

function addLtr(): Item {
  const a = ri(12, 89)
  const b = ri(12, 89)
  const ta = a - (a % 10)
  const tb = b - (b % 10)
  const ones = (a % 10) + (b % 10)
  return {
    text: `${a} + ${b}`,
    answer: a + b,
    steps: [`Tens first: ${ta} + ${tb} = ${ta + tb}`, `Then ones: ${a % 10} + ${b % 10} = ${ones}`, `${ta + tb} + ${ones} = ${a + b}`],
  }
}

function subUp(): Item {
  let a = 0
  let b = 0
  do {
    a = ri(31, 99)
    b = ri(12, a - 11)
  } while (b % 10 === 0)
  const up = b + 10 - (b % 10)
  return {
    text: `${a} − ${b}`,
    answer: a - b,
    steps: [`Count up from ${b} to ${up}: that is ${up - b}`, `From ${up} to ${a}: that is ${a - up}`, `${up - b} + ${a - up} = ${a - b}`],
  }
}

function times5(): Item {
  const n = ri(12, 198)
  return {
    text: `${n} × 5`,
    answer: n * 5,
    steps: [`5 is 10 ÷ 2, so halve first: ${n} ÷ 2 = ${n / 2}`, `Then times 10: ${n * 5}`],
  }
}

function times9(): Item {
  const n = ri(12, 99)
  const big = Math.random() < 0.4
  const k = big ? 100 : 10
  return {
    text: `${n} × ${k - 1}`,
    answer: n * (k - 1),
    steps: [`${k - 1} is ${k} − 1, so start with ${n} × ${k} = ${n * k}`, `Take one ${n} away: ${n * k} − ${n} = ${n * (k - 1)}`],
  }
}

function times11(): Item {
  let n = 0
  do n = ri(12, 98)
  while (n % 10 === 0)
  const d1 = Math.floor(n / 10)
  const d2 = n % 10
  const s = d1 + d2
  return {
    text: `${n} × 11`,
    answer: n * 11,
    steps: [
      `The outer digits stay: ${d1} _ ${d2}`,
      `The middle is their sum: ${d1} + ${d2} = ${s}`,
      s >= 10 ? `${s} has two digits: write ${s - 10} and carry 1 to the front → ${n * 11}` : `Read it off: ${n * 11}`,
    ],
  }
}

function pctBuild(): Item {
  const p = pick([15, 35, 45, 12, 21, 30, 60, 65])
  const n = 20 * ri(2, 30)
  const ten = n / 10
  const t = Math.floor(p / 10)
  const r = p % 10
  const steps = [`10% of ${n} = ${ten}`]
  if (t > 1) steps.push(`${t * 10}% = ${t} × ${ten} = ${t * ten}`)
  if (r === 5) steps.push(`5% is half of 10%: ${tidy(ten / 2)}`)
  else if (r > 0) steps.push(`1% = ${tidy(n / 100)}, so ${r}% = ${tidy((r * n) / 100)}`)
  const answer = tidy((p * n) / 100)
  if (r > 0) steps.push(`Add the pieces: ${answer}`)
  return { text: `${p}% of ${n}`, answer, steps }
}

/* ------------------------------- medium ------------------------------- */

function squareEnding5(): Item {
  const t = ri(2, 11)
  const n = t * 10 + 5
  return {
    text: `${n}${sup(2)}`,
    answer: n * n,
    steps: [`Take the part before the 5 and multiply by the next number: ${t} × ${t + 1} = ${t * (t + 1)}`, `Stick 25 on the end: ${n * n}`],
  }
}

function times25(): Item {
  const n = ri(12, 88)
  return {
    text: `${n} × 25`,
    answer: n * 25,
    steps: [`25 is 100 ÷ 4, so divide by 4 first: ${n} ÷ 4 = ${n / 4}`, `Then times 100: ${n * 25}`],
  }
}

function doubleHalve(): Item {
  const a = pick([12, 14, 16, 18, 22, 24, 28])
  const b = pick([15, 25, 35, 45, 55])
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps: [`Halve one, double the other: ${a / 2} × ${b * 2}`, `Now it is a one-digit job: ${a * b}`],
  }
}

function diffSquares(): Item {
  const mid = 10 * ri(2, 8)
  const d = ri(1, 6)
  const a = mid - d
  const b = mid + d
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps: [`${a} and ${b} sit ${d} either side of ${mid}`, `Square the middle: ${mid}${sup(2)} = ${mid * mid}`, `Take away ${d}${sup(2)} = ${d * d}: ${a * b}`],
  }
}

function near100(): Item {
  const da = ri(1, 9)
  const db = ri(1, 9)
  const above = Math.random() < 0.4
  const a = above ? 100 + da : 100 - da
  const b = above ? 100 + db : 100 - db
  const front = above ? a + db : a - db
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps: [
      `Both are ${above ? 'above' : 'below'} 100, by ${da} and ${db}`,
      `Front part: ${a} ${above ? '+' : '−'} ${db} = ${front}`,
      `Back part: ${da} × ${db} = ${pad2(da * db)}`,
      `Join them: ${a * b}`,
    ],
  }
}

function fractionPct(): Item {
  const den = pick([4, 5, 8, 20, 25, 40])
  let num = 0
  do num = ri(1, den - 1)
  while (gcd(num, den) !== 1)
  const unit = 100 / den
  const answer = tidy(num * unit)
  return {
    text: `${num}/${den} as a %`,
    answer,
    steps: num === 1 ? [`100 ÷ ${den} = ${unit}`, `So 1/${den} = ${answer}%`] : [`Learn the unit: 1/${den} = ${unit}%`, `Times ${num}: ${answer}%`],
  }
}

/* ------------------------------- hard ------------------------------- */

function leftToRightMul(): Item {
  let a = 0
  do a = ri(123, 987)
  while (a % 10 === 0 || Math.floor(a / 10) % 10 === 0)
  const b = ri(3, 9)
  const parts = [a - (a % 100), a % 100 - (a % 10), a % 10]
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps: [
      ...parts.map((p) => `${p} × ${b} = ${p * b}`),
      `Add as you go, biggest first: ${parts.map((p) => p * b).join(' + ')} = ${a * b}`,
    ],
  }
}

function crissCross(): Item {
  const two = () => {
    let n = 0
    do n = ri(12, 79)
    while (n % 10 === 0)
    return n
  }
  const a = two()
  const b = two()
  const [a1, a0, b1, b0] = [Math.floor(a / 10), a % 10, Math.floor(b / 10), b % 10]
  const ones = a0 * b0
  const c1 = Math.floor(ones / 10)
  const mid = a1 * b0 + a0 * b1 + c1
  const c2 = Math.floor(mid / 10)
  const top = a1 * b1 + c2
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps: [
      `Ones: ${a0} × ${b0} = ${ones}. Write ${ones % 10}${c1 ? `, carry ${c1}` : ''}`,
      `Cross: ${a1} × ${b0} + ${a0} × ${b1}${c1 ? ` + ${c1}` : ''} = ${mid}. Write ${mid % 10}${c2 ? `, carry ${c2}` : ''}`,
      `Tens: ${a1} × ${b1}${c2 ? ` + ${c2}` : ''} = ${top}`,
      `Read the digits left to right: ${a * b}`,
    ],
  }
}

function squareAny(): Item {
  let n = 0
  do n = ri(13, 97)
  while (n % 10 === 0 || n % 10 === 5)
  const base = Math.round(n / 10) * 10
  const d = Math.abs(n - base)
  const other = 2 * n - base
  return {
    text: `${n}${sup(2)}`,
    answer: n * n,
    steps: [
      `Nearest round number: ${base}, which is ${d} away`,
      `Push one copy to ${base} and the other ${d} the opposite way: ${base} × ${other} = ${base * other}`,
      `Add ${d}${sup(2)} = ${d * d}: ${n * n}`,
    ],
  }
}

function squareNear50(): Item {
  let n = 50
  while (n === 50) n = ri(41, 59)
  const d = n - 50
  const s = d > 0 ? '+' : '−'
  return {
    text: `${n}${sup(2)}`,
    answer: n * n,
    steps: [`${n} is 50 ${s} ${Math.abs(d)}`, `Front part: 25 ${s} ${Math.abs(d)} = ${25 + d}`, `Back part: ${Math.abs(d)}${sup(2)} = ${pad2(d * d)}`, `Join them: ${n * n}`],
  }
}

function pctSwap(): Item {
  const p = pick([16, 18, 28, 36, 44, 64, 72, 88])
  const [n, word] = pick([
    [50, 'half'],
    [25, 'a quarter'],
    [20, 'a fifth'],
    [10, 'a tenth'],
  ] as const)
  const answer = tidy((p * n) / 100)
  return {
    text: `${p}% of ${n}`,
    answer,
    steps: [`Percentages swap: ${p}% of ${n} is the same as ${n}% of ${p}`, `${n}% is ${word}`, `${word[0].toUpperCase()}${word.slice(1)} of ${p} = ${answer}`],
  }
}

function divideByFactors(): Item {
  const [div, f1, f2] = pick([
    [12, 3, 4],
    [14, 2, 7],
    [15, 3, 5],
    [16, 4, 4],
    [18, 2, 9],
    [24, 4, 6],
    [36, 4, 9],
  ] as const)
  const q = ri(11, 49)
  const n = q * div
  return {
    text: `${n} ÷ ${div}`,
    answer: q,
    steps: [`Split the divisor: ${div} = ${f1} × ${f2}`, `${n} ÷ ${f1} = ${n / f1}`, `${n / f1} ÷ ${f2} = ${q}`],
  }
}

/* ------------------------------- insane ------------------------------- */

function threeByTwo(): Item {
  const a = ri(112, 498)
  let b = 0
  do b = ri(12, 49)
  while (b % 10 === 0)
  const bt = b - (b % 10)
  const bo = b % 10
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps: [`Split ${b} into ${bt} and ${bo}`, `${a} × ${bt} = ${a * bt}`, `${a} × ${bo} = ${a * bo}`, `Add: ${a * bt} + ${a * bo} = ${a * b}`],
  }
}

function squareNear100(): Item {
  let n = 100
  while (n === 100) n = ri(91, 109)
  const d = n - 100
  const s = d > 0 ? '+' : '−'
  return {
    text: `${n}${sup(2)}`,
    answer: n * n,
    steps: [`${n} is 100 ${s} ${Math.abs(d)}`, `Front part: ${n} ${s} ${Math.abs(d)} = ${n + d}`, `Back part: ${Math.abs(d)}${sup(2)} = ${pad2(d * d)}`, `Join them: ${n * n}`],
  }
}

function powers(): Item {
  if (Math.random() < 0.65) {
    const e = ri(7, 16)
    const anchor = e >= 10 ? 10 : 5
    const rest = e - anchor
    return {
      text: `2${sup(e)}`,
      answer: 2 ** e,
      steps: [
        `Anchor you know by heart: 2${sup(anchor)} = ${2 ** anchor}`,
        `What is left: 2${sup(rest)} = ${2 ** rest}`,
        `${2 ** anchor} × ${2 ** rest} = ${2 ** e}`,
      ],
    }
  }
  const e = ri(5, 8)
  return {
    text: `3${sup(e)}`,
    answer: 3 ** e,
    steps: [`Anchor you know by heart: 3${sup(4)} = 81`, `What is left: 3${sup(e - 4)} = ${3 ** (e - 4)}`, `81 × ${3 ** (e - 4)} = ${3 ** e}`],
  }
}

function hardFractionPct(): Item {
  const den = pick([6, 7, 9, 11, 12, 16])
  let num = 0
  do num = ri(1, den - 1)
  while (gcd(num, den) !== 1)
  const unit = 100 / den
  const answer = tidy((100 * num) / den, 1)
  return {
    text: `${num}/${den} as a %, to 1 d.p.`,
    answer,
    steps: [`Learn the unit to three decimals: 1/${den} ≈ ${unit.toFixed(3)}%. Rounding it earlier can move the last digit`, `Times ${num}: ${(num * Number(unit.toFixed(3))).toFixed(3)}%`, `Round to one decimal: ${answer}%`],
  }
}

/** n = a² + r; the shortcut a + r/(2a) is only offered where it rounds to the true root. */
function rootEstimate(): Item {
  for (;;) {
    const a = ri(4, 19)
    const r = ri(1, 2 * a)
    const n = a * a + r
    const answer = tidy(Math.sqrt(n), 1)
    if (tidy(a + r / (2 * a), 1) !== answer) continue
    return {
      text: `√${n}, to 1 d.p.`,
      answer,
      steps: [
        `Nearest square below: ${a}${sup(2)} = ${a * a}`,
        `What is left over: ${n} − ${a * a} = ${r}`,
        `Add left-over ÷ (2 × ${a}): ${r} ÷ ${2 * a} ≈ ${(r / (2 * a)).toFixed(2)}`,
        `${a} + ${(r / (2 * a)).toFixed(2)} ≈ ${answer}`,
      ],
    }
  }
}

function ruleOf72(): Item {
  const r = pick([2, 3, 4, 6, 8, 9, 12])
  return {
    text: `Rule of 72: years to double at ${r}% a year`,
    answer: 72 / r,
    steps: [`Money growing at r% a year doubles in about 72 ÷ r years`, `72 ÷ ${r} = ${72 / r}`, `It is an estimate, close for everyday rates and rougher for large ones`],
  }
}

const METHODS: Method[] = [
  { id: 'add-ltr', zone: 'easy', title: 'Add left to right', idea: 'Add the tens first, then the ones. The big part of the answer arrives first.', make: addLtr },
  { id: 'sub-up', zone: 'easy', title: 'Subtract by counting up', idea: 'Do not take away. Count from the small number up to the big one.', make: subUp },
  { id: 'x5', zone: 'easy', title: 'Times 5', idea: 'Multiplying by 5 is halving, then multiplying by 10.', make: times5 },
  { id: 'x9', zone: 'easy', title: 'Times 9 and 99', idea: 'Multiply by 10 or 100, then take one copy away.', make: times9 },
  { id: 'x11', zone: 'easy', title: 'Times 11', idea: 'Keep the two digits and put their sum in the middle.', make: times11 },
  { id: 'pct-build', zone: 'easy', title: 'Percentages from 10% and 1%', idea: 'Find 10% and 1%, then build any percentage out of them.', make: pctBuild },

  { id: 'sq5', zone: 'medium', title: 'Squares ending in 5', idea: 'Multiply the front by the next number and write 25 after it.', make: squareEnding5 },
  { id: 'x25', zone: 'medium', title: 'Times 25', idea: '25 is a quarter of 100: divide by 4, then multiply by 100.', make: times25 },
  { id: 'double-halve', zone: 'medium', title: 'Double and halve', idea: 'Halve one number and double the other until one of them is round.', make: doubleHalve },
  { id: 'diff-squares', zone: 'medium', title: 'Either side of a round number', idea: 'Two numbers the same distance from a round one: square the middle, subtract the gap squared.', make: diffSquares },
  { id: 'near100', zone: 'medium', title: 'Numbers near 100', idea: 'Use how far each number is from 100 instead of the numbers themselves.', make: near100 },
  { id: 'frac-pct', zone: 'medium', title: 'Fractions to percentages', idea: 'Know the unit fraction as a percentage, then scale it.', make: fractionPct },

  { id: 'ltr-mul', zone: 'hard', title: 'Three digits times one', idea: 'Multiply hundreds, tens and ones separately, adding as you go.', make: leftToRightMul },
  { id: 'cross', zone: 'hard', title: 'Criss-cross multiplication', idea: 'Any two-digit product in three moves: ones, the cross, then tens.', make: crissCross },
  { id: 'sq-any', zone: 'hard', title: 'Square any two-digit number', idea: 'Slide one copy to a round number, the other the opposite way, then fix the difference.', make: squareAny },
  { id: 'sq50', zone: 'hard', title: 'Squares near 50', idea: 'Start from 25, shift by the distance from 50, and append the distance squared.', make: squareNear50 },
  { id: 'pct-swap', zone: 'hard', title: 'Swap the percentage', idea: 'x% of y equals y% of x. Pick whichever side is easier.', make: pctSwap },
  { id: 'div-factors', zone: 'hard', title: 'Divide in two steps', idea: 'Break the divisor into factors and divide by each in turn.', make: divideByFactors },

  { id: '3x2', zone: 'insane', title: 'Three digits times two', idea: 'Split the smaller number into tens and ones and hold one running total.', make: threeByTwo },
  { id: 'sq100', zone: 'insane', title: 'Squares near 100', idea: 'Shift by the distance from 100 and append the distance squared.', make: squareNear100 },
  { id: 'powers', zone: 'insane', title: 'Powers of 2 and 3', idea: 'Anchor on a power you know and multiply up from there.', make: powers },
  { id: 'frac-hard', zone: 'insane', title: 'Awkward fractions', idea: 'Sevenths, ninths, elevenths and twelfths as percentages, from their unit values.', make: hardFractionPct },
  { id: 'root', zone: 'insane', title: 'Square roots by estimate', idea: 'Start at the nearest square and add the left-over divided by twice the root.', make: rootEstimate },
  { id: 'rule72', zone: 'insane', title: 'Rule of 72', idea: 'Doubling time is roughly 72 divided by the growth rate.', make: ruleOf72 },
]

export const MATH: Course = {
  skill: 'math',
  zones: zones({
    easy: 'Core habits: work left to right and lean on round numbers.',
    medium: 'Shortcuts for numbers with a special shape.',
    hard: 'General methods that work on any two-digit numbers.',
    insane: 'Quant-interview pace: three digits, powers, roots and estimates.',
  }),
  methods: METHODS,
}

/**
 * Numerical-test style drill: plain arithmetic with decimals, no method attached.
 * Written in the style of trading-firm screening tests; these are not real test questions.
 */
export function firmItem(): Item {
  const kind = ri(0, 5)
  const none: string[] = []
  if (kind === 0) {
    const a = ri(105, 9995)
    const b = ri(105, 9995)
    return { text: `${a / 100} + ${b / 100}`, answer: tidy((a + b) / 100), steps: none }
  }
  if (kind === 1) {
    const b = ri(105, 4995)
    const a = b + ri(105, 4995)
    return { text: `${a / 100} − ${b / 100}`, answer: tidy((a - b) / 100), steps: none }
  }
  if (kind === 2) {
    const a = ri(12, 49)
    const b = ri(11, 29)
    return { text: `${a} × ${b}`, answer: a * b, steps: none }
  }
  if (kind === 3) {
    const a = ri(11, 99)
    const b = ri(3, 12)
    return { text: `${a / 10} × ${b}`, answer: tidy((a * b) / 10), steps: none }
  }
  if (kind === 4) {
    const d = ri(6, 24)
    const q = ri(12, 60)
    return { text: `${q * d} ÷ ${d}`, answer: q, steps: none }
  }
  const p = pick([5, 15, 20, 25, 30, 40, 60, 75])
  const n = 20 * ri(2, 40)
  return { text: `${p}% of ${n}`, answer: tidy((p * n) / 100), steps: none }
}
