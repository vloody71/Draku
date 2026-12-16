/** Quick-maths course, four zones of mental-arithmetic methods each with a generator that also explains itself */
import { zones, type Course, type Item, type Method } from './course'
import { random } from './rng'

const ri = (a: number, b: number) => Math.floor(random() * (b - a + 1)) + a
const pick = <T>(xs: readonly T[]): T => xs[ri(0, xs.length - 1)]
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
    steps: [`Count up from ${b} to ${up}: ${up - b}`, `Then from ${up} to ${a}: ${a - up}`, `${up - b} + ${a - up} = ${a - b}`],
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
  const big = random() < 0.4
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

/** 25² to 115², or the same rule on a decimal such as 7.5² */
function squareEnding5(): Item {
  if (random() < 0.35) {
    const t = ri(1, 9)
    return {
      text: `${t}.5${sup(2)}`,
      answer: tidy((t + 0.5) ** 2),
      steps: [
        `The same rule works with a decimal point: multiply the part before the .5 by the next number, ${t} × ${t + 1} = ${t * (t + 1)}`,
        `Stick .25 on the end: ${tidy((t + 0.5) ** 2)}`,
      ],
    }
  }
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
    steps: [
      `${a} and ${b} sit ${d} either side of ${mid}`,
      `Square the middle: ${mid}${sup(2)} = ${mid * mid}`,
      `Take away ${d}${sup(2)} = ${d * d}: ${a * b}`,
    ],
  }
}

function near100(): Item {
  const da = ri(1, 9)
  const db = ri(1, 9)
  const above = random() < 0.4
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
  const parts = [a - (a % 100), (a % 100) - (a % 10), a % 10]
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps: [...parts.map((p) => `${p} × ${b} = ${p * b}`), `Add as you go, biggest first: ${parts.map((p) => p * b).join(' + ')} = ${a * b}`],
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
    steps: [
      `${n} is 50 ${s} ${Math.abs(d)}`,
      `Front part: 25 ${s} ${Math.abs(d)} = ${25 + d}`,
      `Back part: ${Math.abs(d)}${sup(2)} = ${pad2(d * d)}`,
      `Join them: ${n * n}`,
    ],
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
    steps: [
      `${n} is 100 ${s} ${Math.abs(d)}`,
      `Front part: ${n} ${s} ${Math.abs(d)} = ${n + d}`,
      `Back part: ${Math.abs(d)}${sup(2)} = ${pad2(d * d)}`,
      `Join them: ${n * n}`,
    ],
  }
}

function powers(): Item {
  if (random() < 0.65) {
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
    steps: [
      `Learn the unit to three decimals: 1/${den} ≈ ${unit.toFixed(3)}%. Rounding it earlier can move the last digit`,
      `Times ${num}: ${(num * Number(unit.toFixed(3))).toFixed(3)}%`,
      `Round to one decimal: ${answer}%`,
    ],
  }
}

/** n = a² + r, the shortcut a + r/(2a) is only offered where it rounds to the true root */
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

/** rates and times that divide 72 exactly */
const DIVIDES_72 = [2, 3, 4, 6, 8, 9, 12, 18, 24]

function ruleOf72(): Item {
  const kind = random()
  if (kind < 0.4) {
    const r = pick([1, ...DIVIDES_72])
    return {
      text: `Rule of 72: years to double at ${r}% a year`,
      answer: 72 / r,
      steps: [
        `Money growing at r% a year doubles in about 72 ÷ r years`,
        `72 ÷ ${r} = ${72 / r}`,
        `It is an estimate, close for everyday rates and rougher for large ones`,
      ],
    }
  }
  if (kind < 0.7) {
    const y = pick(DIVIDES_72)
    return {
      text: `Rule of 72: yearly growth, in %, that doubles money in ${y} years`,
      answer: 72 / y,
      steps: [
        `The rule works both ways: rate × years to double ≈ 72`,
        `So the rate is 72 ÷ ${y} = ${72 / y}%`,
        `It is an estimate, close for everyday rates and rougher for large ones`,
      ],
    }
  }
  const [times, doublings] = pick([
    [4, 2],
    [8, 3],
  ] as const)
  const r = pick(times === 4 ? [3, 4, 6, 8, 9, 12] : [6, 8, 9, 12, 24])
  return {
    text: `Rule of 72: years to grow ${times} times over at ${r}% a year`,
    answer: (doublings * 72) / r,
    steps: [
      `${times} times over is ${doublings} doublings in a row`,
      `One doubling takes 72 ÷ ${r} = ${72 / r} years`,
      `${doublings} × ${72 / r} = ${(doublings * 72) / r} years`,
    ],
  }
}

/* ------------------------------- more shortcuts ------------------------------- */

function timesByDoubling(): Item {
  const n = ri(12, 99)
  const k = pick([4, 8])
  const steps = [`${k} is 2 × 2${k === 8 ? ' × 2' : ''}, so keep doubling`, `${n} doubled is ${n * 2}`, `${n * 2} doubled is ${n * 4}`]
  if (k === 8) steps.push(`${n * 4} doubled is ${n * 8}`)
  return { text: `${n} × ${k}`, answer: n * k, steps }
}

function divideBy5(): Item {
  if (random() < 0.3) {
    const t = ri(11, 98)
    return {
      text: `${t * 10} ÷ 5`,
      answer: t * 2,
      steps: [`Dividing by 5 is dividing by 10, then doubling`, `It ends in zero, so drop the zero first: ${t}`, `Double it: ${t * 2}`],
    }
  }
  const n = ri(12, 498)
  return {
    text: `${n} ÷ 5`,
    answer: tidy(n / 5),
    steps: [`Dividing by 5 is doubling, then dividing by 10`, `${n} doubled is ${n * 2}`, `Move the point one place: ${tidy(n / 5)}`],
  }
}

/** "%" means two zeros to cross out (÷ 100), take them off the numbers and any still owed move the point left */
function pctZeros(): Item {
  const a = ri(2, 9)
  const kind = pick(['both', 'each', 'one', 'none'] as const)
  if (kind === 'both') {
    const b = pick([ri(2, 9), ri(11, 15)])
    return {
      text: `${a}% of ${b * 100}`,
      answer: a * b,
      steps: [
        `The % sign means ÷ 100, so there are two zeros to cross out`,
        `${b * 100} has both of them: cross them out and ${b} is left`,
        `${a} × ${b} = ${a * b}`,
      ],
    }
  }
  if (kind === 'each') {
    const b = pick([ri(2, 9), ri(11, 15)])
    return {
      text: `${a * 10}% of ${b * 10}`,
      answer: a * b,
      steps: [
        `The % sign means ÷ 100, so there are two zeros to cross out`,
        `Take one from each number: ${a * 10} becomes ${a} and ${b * 10} becomes ${b}`,
        `${a} × ${b} = ${a * b}`,
      ],
    }
  }
  if (kind === 'one') {
    const b = pick([ri(2, 9), ri(11, 15)])
    return {
      text: `${a}% of ${b * 10}`,
      answer: tidy((a * b) / 10),
      steps: [
        `Two zeros to cross out, but ${b * 10} has only one: cross it out and ${b} is left`,
        `${a} × ${b} = ${a * b}`,
        `One zero is still owed, so move the point one place left: ${tidy((a * b) / 10)}`,
      ],
    }
  }
  const b = pick([ri(2, 9), 11, 12, 15, 21, 25])
  return {
    text: `${a}% of ${b}`,
    answer: tidy((a * b) / 100),
    steps: [
      `Two zeros to cross out, but there are none here`,
      `Multiply anyway: ${a} × ${b} = ${a * b}`,
      `Both zeros are still owed, so move the point two places left: ${tidy((a * b) / 100)}`,
    ],
  }
}

function roundAndAdjust(): Item {
  const round = pick([100, 200, 300])
  const off = ri(1, 4)
  const b = round - off
  if (random() < 0.5) {
    const a = ri(120, 780)
    return {
      text: `${a} + ${b}`,
      answer: a + b,
      steps: [`${b} is ${round} − ${off}, so add ${round} first: ${a + round}`, `You added ${off} too many, take them back: ${a + round} − ${off} = ${a + b}`],
    }
  }
  const a = b + ri(25, 600)
  return {
    text: `${a} − ${b}`,
    answer: a - b,
    steps: [
      `${b} is ${round} − ${off}, so take away ${round} first: ${a - round}`,
      `You took ${off} too many, give them back: ${a - round} + ${off} = ${a - b}`,
    ],
  }
}

function times15(): Item {
  const n = ri(12, 88)
  return {
    text: `${n} × 15`,
    answer: n * 15,
    steps: [`15 is 10 plus half of 10`, `${n} × 10 = ${n * 10}`, `Half of that: ${n * 5}`, `${n * 10} + ${n * 5} = ${n * 15}`],
  }
}

function teens(): Item {
  const a = ri(12, 19)
  const b = ri(12, 19)
  const x = a % 10
  const y = b % 10
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps: [
      `Add the ones of one number to the other: ${a} + ${y} = ${a + y}`,
      `Times 10: ${(a + y) * 10}`,
      `Multiply the ones: ${x} × ${y} = ${x * y}`,
      `${(a + y) * 10} + ${x * y} = ${a * b}`,
    ],
  }
}

function sameTens(): Item {
  const t = ri(2, 9)
  const u = ri(1, 9)
  const v = 10 - u
  const a = t * 10 + u
  const b = t * 10 + v
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps: [
      `Same tens digit, and the ones add to 10: ${u} + ${v} = 10`,
      `Front: the tens digit times the next number: ${t} × ${t + 1} = ${t * (t + 1)}`,
      `Back: the ones multiplied, as two digits: ${u} × ${v} = ${pad2(u * v)}`,
      `Side by side: ${a * b}`,
    ],
  }
}

function from1000(): Item {
  let n = 0
  do n = ri(101, 989)
  while (n % 10 === 0)
  const h = Math.floor(n / 100)
  const t = Math.floor(n / 10) % 10
  const o = n % 10
  return {
    text: `1000 − ${n}`,
    answer: 1000 - n,
    steps: [
      `No borrowing: take every digit from 9, and the last one from 10`,
      `9 − ${h} = ${9 - h}, 9 − ${t} = ${9 - t}, 10 − ${o} = ${10 - o}`,
      `Read the digits off: ${1000 - n}`,
    ],
  }
}

function times125(): Item {
  const n = 4 * ri(3, 60)
  return {
    text: `${n} × 125`,
    answer: n * 125,
    steps: [`125 is 1000 ÷ 8, so divide by 8 first: ${n} ÷ 8 = ${n / 8}`, `Then times 1000: ${n * 125}`],
  }
}

function divideByDecimal(): Item {
  const [d, m] = pick([
    [0.5, 2],
    [0.25, 4],
    [0.2, 5],
    [0.125, 8],
  ] as const)
  const n = ri(12, 75)
  return {
    text: `${n} ÷ ${d}`,
    answer: n * m,
    steps: [`${d} is 1/${m}, and dividing by 1/${m} is multiplying by ${m}`, `${n} × ${m} = ${n * m}`],
  }
}

function percentChain(): Item {
  const a = pick([10, 20, 25, 30, 40, 50])
  const b = pick([10, 20, 25, 30, 40, 50])
  const up = 1 + a / 100
  const down = 1 - b / 100
  const answer = tidy(up * down * 100)
  return {
    text: `Up ${a}%, then down ${b}%: final value as a % of the start`,
    answer,
    steps: [
      `Percentages do not add, because the second one is taken from a new amount`,
      `Up ${a}% is × ${up}. Down ${b}% is × ${down}`,
      `${up} × ${down} = ${tidy(up * down, 4)}`,
      `So ${answer}% of the start${a === b ? ', not 100%' : ''}`,
    ],
    traps: [
      {
        value: 100 + a - b,
        say: `The two percentages were added and subtracted. The second one is taken from the new, bigger amount, not from the start. Begin with 100 and follow both changes.`,
      },
      {
        value: a - b,
        say: `The two percentages were added and subtracted. The second one is taken from the new, bigger amount, not from the start. Begin with 100 and follow both changes.`,
      },
      { value: tidy(answer - 100), say: `This is the change. The question asks for the final value, with the start counted as 100.` },
      { value: tidy(100 - answer), say: `This is the size of the change. The question asks for the final value, with the start counted as 100.` },
      { value: 100 + a, say: `Only the rise was counted. The fall still has to be taken from that new amount.` },
      { value: 100 - b, say: `Only the fall was counted. The rise comes first, so the fall is taken from a bigger amount.` },
    ],
  }
}

function nextDoorSquare(): Item {
  const base = 10 * ri(2, 9)
  const above = random() < 0.5
  const n = above ? base + 1 : base - 1
  return {
    text: `${n}${sup(2)}`,
    answer: n * n,
    steps: [
      `Start from the round square next door: ${base}${sup(2)} = ${base * base}`,
      `Stepping to the next square ${above ? 'adds' : 'takes away'} the two numbers: ${base} + ${n} = ${base + n}`,
      `${base * base} ${above ? '+' : '−'} ${base + n} = ${n * n}`,
    ],
  }
}

function cubeRoot(): Item {
  let r = 0
  do r = ri(11, 99)
  while (r % 10 === 0)
  const n = r ** 3
  const tens = Math.floor(r / 10)
  const ones = r % 10
  const front = Math.floor(n / 1000)
  return {
    text: `∛${n}`,
    answer: r,
    steps: [
      `The last digit of a cube fixes the last digit of its root: 2 and 8 swap, 3 and 7 swap, every other digit stays`,
      `${n} ends in ${n % 10}, so the root ends in ${ones}`,
      `Drop the last three digits: ${front}. The largest cube that fits is ${tens}${sup(3)} = ${tens ** 3}, so the root starts with ${tens}`,
      `The root is ${r}`,
    ],
  }
}

/** t × (t + 1) the quick way: the teens rule while both numbers are teens, otherwise split off the round part */
function frontTimesNext(t: number): string {
  const u = t + 1
  if (t >= 10 && u <= 19) return `${t} × ${u}: add ${t} and ${u % 10}, times 10, plus the ones multiplied = ${t * u}`
  if (u % 10 === 0) return `${t} × ${u} = ${t} × ${u / 10} × 10 = ${t * u}`
  const round = u - (u % 10)
  return `${t} × ${u} = ${t} × ${round} + ${t} × ${u % 10} = ${t * round} + ${t * (u % 10)} = ${t * u}`
}

function bigSquareEnding5(): Item {
  const t = ri(10, 31)
  const n = t * 10 + 5
  return {
    text: `${n}${sup(2)}`,
    answer: n * n,
    steps: [`Same rule as two digits: the part before the 5, times the next number`, frontTimesNext(t), `Stick 25 on the end: ${n * n}`],
  }
}

const METHODS: Method[] = [
  {
    id: 'add-ltr',
    zone: 'easy',
    title: 'Add left to right',
    idea: 'Add the tens first, then the ones, so the big part of the answer comes first.',
    make: addLtr,
  },
  {
    id: 'sub-up',
    zone: 'easy',
    title: 'Subtract by counting up',
    idea: 'Count up from the small number to the big one. How far you count is the answer.',
    make: subUp,
  },
  { id: 'x5', zone: 'easy', title: 'Times 5', idea: 'Multiplying by 5 is halving, then multiplying by 10.', make: times5 },
  { id: 'x9', zone: 'easy', title: 'Times 9 and 99', idea: 'Multiply by 10 or 100, then take one copy away.', make: times9 },
  { id: 'x11', zone: 'easy', title: 'Times 11', idea: 'Keep the two digits and put their sum in the middle.', make: times11 },
  { id: 'pct-build', zone: 'easy', title: 'Percentages from 10% and 1%', idea: 'Find 10% and 1%, then build any percentage out of them.', make: pctBuild },
  {
    id: 'pct-zeros',
    zone: 'easy',
    title: 'Cross out the zeros',
    idea: 'A % sign cancels two zeros. Take them off the numbers, then multiply what is left.',
    make: pctZeros,
  },
  { id: 'x4', zone: 'easy', title: 'Times 4 and 8', idea: 'Double twice to multiply by 4, and three times to multiply by 8.', make: timesByDoubling },
  { id: 'div5', zone: 'easy', title: 'Divide by 5', idea: 'Double the number, then move the decimal point one place.', make: divideBy5 },
  {
    id: 'round-adjust',
    zone: 'easy',
    title: 'Round, then adjust',
    idea: 'Add or take away the round number next door, then fix the small difference.',
    make: roundAndAdjust,
  },

  { id: 'sq5', zone: 'medium', title: 'Squares ending in 5', idea: 'Multiply the front by the next number and write 25 after it.', make: squareEnding5 },
  { id: 'x25', zone: 'medium', title: 'Times 25', idea: '25 is a quarter of 100, so divide by 4, then multiply by 100.', make: times25 },
  {
    id: 'double-halve',
    zone: 'medium',
    title: 'Double and halve',
    idea: 'Halve one number and double the other until one of them is round.',
    make: doubleHalve,
  },
  {
    id: 'diff-squares',
    zone: 'medium',
    title: 'Either side of a round number',
    idea: 'If both numbers sit the same gap from a round one, square it and take away the gap squared.',
    make: diffSquares,
  },
  {
    id: 'near100',
    zone: 'medium',
    title: 'Numbers near 100',
    idea: 'Work with how far each number is from 100, and leave the numbers themselves alone.',
    make: near100,
  },
  { id: 'frac-pct', zone: 'medium', title: 'Fractions to percentages', idea: 'Know the unit fraction as a percentage, then scale it.', make: fractionPct },
  { id: 'x15', zone: 'medium', title: 'Times 15', idea: 'Multiply by 10, then add half of what you got.', make: times15 },
  {
    id: 'teens',
    zone: 'medium',
    title: 'Two numbers in the teens',
    idea: 'Add the ones of one to the other, times 10, then add the ones multiplied.',
    make: teens,
  },
  {
    id: 'same-tens',
    zone: 'medium',
    title: 'Same tens, ones make 10',
    idea: 'Tens digit times the next number, then the ones multiplied, written side by side.',
    make: sameTens,
  },
  {
    id: 'from-1000',
    zone: 'medium',
    title: 'Subtract from 1000',
    idea: 'Take every digit from 9 and the last one from 10, and you never have to borrow.',
    make: from1000,
  },

  {
    id: 'ltr-mul',
    zone: 'hard',
    title: 'Three digits times one',
    idea: 'Multiply hundreds, tens and ones separately, adding as you go.',
    make: leftToRightMul,
  },
  {
    id: 'cross',
    zone: 'hard',
    title: 'Criss-cross multiplication',
    idea: 'Any two-digit product in three moves: ones, the cross, then tens.',
    make: crissCross,
  },
  {
    id: 'sq-any',
    zone: 'hard',
    title: 'Square any two-digit number',
    idea: 'Slide one copy to a round number, the other the opposite way, then fix the difference.',
    make: squareAny,
  },
  {
    id: 'sq50',
    zone: 'hard',
    title: 'Squares near 50',
    idea: 'Start from 25, shift by the distance from 50, and write the distance squared after it.',
    make: squareNear50,
  },
  { id: 'pct-swap', zone: 'hard', title: 'Swap the percentage', idea: 'x% of y equals y% of x. Pick whichever side is easier.', make: pctSwap },
  { id: 'div-factors', zone: 'hard', title: 'Divide in two steps', idea: 'Break the divisor into factors and divide by each in turn.', make: divideByFactors },
  { id: 'x125', zone: 'hard', title: 'Times 125', idea: '125 is an eighth of 1000, so divide by 8, then multiply by 1000.', make: times125 },
  {
    id: 'div-decimal',
    zone: 'hard',
    title: 'Divide by a decimal',
    idea: 'Dividing by 0.5, 0.25, 0.2 or 0.125 is multiplying by 2, 4, 5 or 8.',
    make: divideByDecimal,
  },
  {
    id: 'pct-chain',
    zone: 'hard',
    title: 'One percentage after another',
    idea: 'Percentage changes multiply, so they never simply add up or cancel out.',
    make: percentChain,
  },
  {
    id: 'sq-next',
    zone: 'hard',
    title: 'Squares next to a round number',
    idea: 'From a square you know, the next one is that square plus the two numbers.',
    make: nextDoorSquare,
  },

  {
    id: '3x2',
    zone: 'insane',
    title: 'Three digits times two',
    idea: 'Split the smaller number into tens and ones and hold one running total.',
    make: threeByTwo,
  },
  {
    id: 'sq100',
    zone: 'insane',
    title: 'Squares near 100',
    idea: 'Shift by the distance from 100 and write the distance squared after it.',
    make: squareNear100,
  },
  { id: 'powers', zone: 'insane', title: 'Powers of 2 and 3', idea: 'Anchor on a power you know and multiply up from there.', make: powers },
  {
    id: 'frac-hard',
    zone: 'insane',
    title: 'Awkward fractions',
    idea: 'Fractions over 6, 7, 9, 11, 12 or 16 as percentages, built from the value of one part.',
    make: hardFractionPct,
  },
  {
    id: 'root',
    zone: 'insane',
    title: 'Square roots by estimate',
    idea: 'Start at the nearest square and add the left-over divided by twice the root.',
    make: rootEstimate,
  },
  { id: 'rule72', zone: 'insane', title: 'Rule of 72', idea: 'Doubling time is roughly 72 divided by the growth rate.', make: ruleOf72 },
  {
    id: 'cube-root',
    zone: 'insane',
    title: 'Cube roots of perfect cubes',
    idea: 'The last digit gives the ones and the size of the front gives the tens.',
    make: cubeRoot,
  },
  {
    id: 'sq5-big',
    zone: 'insane',
    title: 'Three-digit squares ending in 5',
    idea: 'The squares-ending-in-5 rule keeps working past 100.',
    make: bigSquareEnding5,
  },
]

export const MATH: Course = {
  skill: 'math',
  zones: zones({
    easy: 'The basic habits, working left to right and leaning on round numbers.',
    medium: 'Shortcuts for numbers with a special shape.',
    hard: 'General methods that work on any two-digit numbers.',
    insane: 'Three-digit numbers, powers, roots and estimates at quant-interview pace.',
  }),
  methods: METHODS,
}

/**
 * Numerical-test style drill, plain arithmetic with decimals and no method attached.
 * Written in the style of trading-firm screening tests, none of these are real test questions.
 */
function firmAdd(): Item {
  const a = ri(105, 9995)
  const b = ri(105, 9995)
  const whole = Math.floor(a / 100) + Math.floor(b / 100)
  const part = tidy(((a % 100) + (b % 100)) / 100)
  const answer = tidy((a + b) / 100)
  return {
    text: `${a / 100} + ${b / 100}`,
    answer,
    steps: [
      `Whole parts first: ${Math.floor(a / 100)} + ${Math.floor(b / 100)} = ${whole}`,
      `Decimal parts: ${tidy((a % 100) / 100)} + ${tidy((b % 100) / 100)} = ${part}`,
      `Together: ${whole} + ${part} = ${answer}`,
    ],
  }
}

function firmSub(): Item {
  const b = ri(105, 4995)
  const a = b + ri(105, 4995)
  const whole = Math.floor(b / 100)
  const mid = tidy((a - whole * 100) / 100)
  const answer = tidy((a - b) / 100)
  const part = tidy((b % 100) / 100)
  return {
    text: `${a / 100} − ${b / 100}`,
    answer,
    steps:
      part === 0
        ? [`${b / 100} is a whole number, so only the front changes`, `${a / 100} − ${whole} = ${answer}`]
        : [`Take off the whole part first: ${a / 100} − ${whole} = ${mid}`, `Then the decimal part: ${mid} − ${part} = ${answer}`],
  }
}

function firmMul(): Item {
  const a = ri(12, 49)
  const b = ri(11, 29)
  const tens = b - (b % 10)
  const ones = b % 10
  return {
    text: `${a} × ${b}`,
    answer: a * b,
    steps:
      ones === 0
        ? [`${b} is ${b / 10} tens: ${a} × ${b / 10} = ${(a * b) / 10}`, `Times 10: ${a * b}`]
        : [`Split ${b} into ${tens} + ${ones}`, `${a} × ${tens} = ${a * tens}`, `${a} × ${ones} = ${a * ones}`, `${a * tens} + ${a * ones} = ${a * b}`],
  }
}

function firmDecMul(): Item {
  const a = ri(11, 99)
  const b = ri(3, 12)
  const tens = a - (a % 10)
  const ones = a % 10
  const answer = tidy((a * b) / 10)
  return {
    text: `${a / 10} × ${b}`,
    answer,
    steps: [
      `Drop the decimal point for now: ${a} × ${b}`,
      ones === 0 ? `${a} × ${b} = ${a * b}` : `${tens} × ${b} = ${tens * b} and ${ones} × ${b} = ${ones * b}, together ${a * b}`,
      `Put the point back, one place from the right: ${a * b} becomes ${answer}`,
    ],
  }
}

function firmDiv(): Item {
  const d = ri(6, 24)
  const q = ri(12, 60)
  const n = q * d
  const tens = q - (q % 10)
  const rest = q - tens
  return {
    text: `${n} ÷ ${d}`,
    answer: q,
    steps:
      rest === 0
        ? [`Try a round number of ${d}s: ${d} × ${q} = ${n}`, `Nothing is left over, so the answer is ${q}`]
        : [
            `Take out a round number of ${d}s: ${d} × ${tens} = ${d * tens}`,
            `What is left: ${n} − ${d * tens} = ${n - d * tens}`,
            `${n - d * tens} ÷ ${d} = ${rest}`,
            `${tens} + ${rest} = ${q}`,
          ],
  }
}

function firmPct(): Item {
  const p = pick([5, 15, 20, 25, 30, 40, 60, 75])
  const n = 20 * ri(2, 40)
  const ten = n / 10
  const answer = tidy((p * n) / 100)
  const steps =
    p === 25
      ? [`25% is a quarter`, `${n} ÷ 4 = ${answer}`]
      : p === 75
        ? [`75% is three quarters`, `One quarter: ${n} ÷ 4 = ${n / 4}`, `Three of them: ${n / 4} × 3 = ${answer}`]
        : p === 5
          ? [`10% of ${n} is ${ten}`, `5% is half of that: ${answer}`]
          : p === 15
            ? [`10% of ${n} is ${ten}`, `5% is half of that: ${ten / 2}`, `${ten} + ${ten / 2} = ${answer}`]
            : [`10% of ${n} is ${ten}`, `${p}% is ${p / 10} of those: ${ten} × ${p / 10} = ${answer}`]
  return { text: `${p}% of ${n}`, answer, steps }
}

/**
 * The six kinds of numerical-test question. They belong to no course, but each has an id and written steps,
 * so a miss can be explained and can come back in review as a fresh question of the same kind.
 */
export const FIRM_METHODS: Method[] = [
  { id: 'firm-add', zone: 'medium', title: 'Adding decimals', idea: 'Add the whole parts and the decimal parts separately.', make: firmAdd },
  { id: 'firm-sub', zone: 'medium', title: 'Subtracting decimals', idea: 'Take off the whole part, then the decimal part.', make: firmSub },
  { id: 'firm-mul', zone: 'medium', title: 'Two-digit products', idea: 'Split one number into tens and ones.', make: firmMul },
  { id: 'firm-dec-mul', zone: 'medium', title: 'A decimal times a whole number', idea: 'Multiply without the point, then put it back.', make: firmDecMul },
  { id: 'firm-div', zone: 'medium', title: 'Division by chunks', idea: 'Take out a round number of the divisor, then divide what is left.', make: firmDiv },
  { id: 'firm-pct', zone: 'medium', title: 'Percentages from 10%', idea: 'Find 10% or a quarter and build the rest from it.', make: firmPct },
]

export function firmItem(): Item {
  const m = pick(FIRM_METHODS)
  return { ...m.make(), from: m.id }
}
