/** Number patterns, the next term is typed and each lesson teaches one way a sequence can be built */
import { zones, type Course, type Item, type Method } from './course'
import { random } from './rng'

const ri = (a: number, b: number) => Math.floor(random() * (b - a + 1)) + a
const pick = <T>(xs: readonly T[]): T => xs[ri(0, xs.length - 1)]

/** "+ 4" or "− 3" */
const sg = (d: number) => (d < 0 ? `− ${-d}` : `+ ${d}`)
/** a number with a proper minus sign */
const nm = (d: number) => (d < 0 ? `−${-d}` : String(d))
const gaps = (t: number[]) => t.slice(1).map((x, i) => x - t[i])

/** the last term is the answer, the rest are shown */
const item = (terms: number[], steps: string[]): Item => ({ text: `${terms.slice(0, -1).join(', ')}, ?`, answer: terms[terms.length - 1], steps })

/* ------------------------------- easy ------------------------------- */

function addStep(a: number, d: number): Item {
  const t = Array.from({ length: 6 }, (_, i) => a + i * d)
  return item(t, [
    `Subtract each number from the one after it: the gap is always ${nm(d)}`,
    'A constant gap means the same step carries on',
    `${t[4]} ${sg(d)} = ${t[5]}`,
  ])
}

function ratio(a: number, r: number): Item {
  const t = Array.from({ length: 5 }, (_, i) => a * r ** i)
  return item(t, [
    `The gaps keep growing (${gaps(t.slice(0, 4)).join(', ')}), so this is not adding`,
    `Divide instead, and each number turns out to be ${r} times the one before`,
    `${t[3]} × ${r} = ${t[4]}`,
  ])
}

/** the same idea run backwards, each number a fraction of the one before, ending on `a` */
function shrink(a: number, r: number): Item {
  const t = Array.from({ length: 5 }, (_, i) => a * r ** (4 - i))
  return item(t, [
    `The numbers fall by less each time (${gaps(t.slice(0, 4))
      .map((g) => -g)
      .join(', ')}), so this is not taking away the same amount`,
    `Divide instead, and each number turns out to be the one before ÷ ${r}`,
    `${t[3]} ÷ ${r} = ${t[4]}`,
  ])
}

function twoStep(a: number, p: number, q: number): Item {
  const t = [a]
  for (let i = 0; i < 6; i++) t.push(t[i] + (i % 2 ? q : p))
  return item(t, [
    `Gaps: ${gaps(t.slice(0, 6)).map(nm).join(', ')}. Two steps take turns`,
    `After a step of ${nm(p)} comes a step of ${nm(q)}`,
    `${t[5]} ${sg(q)} = ${t[6]}`,
  ])
}

/** the same few numbers coming round again, shown for two laps and a little over */
function loop(vals: number[]): Item {
  const p = vals.length
  const t = Array.from({ length: p === 3 ? 8 : 9 }, (_, i) => vals[i % p])
  const answer = t[t.length - 1]
  return item(t, [
    `Look for a number that comes back: ${t[0]} turns up again after ${p} places`,
    `The numbers go round in a loop of ${p}: ${vals.join(', ')}`,
    `The next term is the one ${p} places back, so it = ${answer}`,
  ])
}

/** three different steps taking turns */
function threeSteps(a: number, steps: [number, number, number]): Item {
  const t = [a]
  for (let i = 0; i < 7; i++) t.push(t[i] + steps[i % 3])
  return item(t, [
    `Gaps: ${gaps(t.slice(0, 7)).join(', ')}. Three steps take turns`,
    `The rotation is ${steps.join(', ')}. Six gaps are used up, so it starts again from ${steps[0]}`,
    `${t[6]} ${sg(steps[0])} = ${t[7]}`,
  ])
}

/* ------------------------------- medium ------------------------------- */

function growing(a: number, d0: number, inc: number): Item {
  const t = [a]
  for (let i = 0; i < 5; i++) t.push(t[i] + d0 + i * inc)
  const next = d0 + 4 * inc
  return item(t, [
    `Gaps: ${gaps(t.slice(0, 5)).join(', ')}`,
    `The gaps themselves go up by ${inc} each time, so the next gap is ${next}`,
    `${t[4]} + ${next} = ${t[5]}`,
  ])
}

function powers(n0: number, k: number, exp: 2 | 3): Item {
  const mark = exp === 2 ? '²' : '³'
  const name = exp === 2 ? 'squares' : 'cubes'
  const t = Array.from({ length: 6 }, (_, i) => (n0 + i) ** exp + k)
  const n = n0 + 5
  return item(t, [
    `Hold the numbers against the ${name} of ${n0}, ${n0 + 1}, ${n0 + 2}…: ${[0, 1, 2, 3, 4].map((i) => (n0 + i) ** exp).join(', ')}`,
    k === 0 ? `They are exactly the ${name}` : `Every term is a ${exp === 2 ? 'square' : 'cube'} ${sg(k)}`,
    k === 0 ? `${n}${mark} = ${t[5]}` : `${n}${mark} ${sg(k)} = ${n ** exp} ${sg(k)} = ${t[5]}`,
  ])
}

function interleave(a: number, da: number, b: number, db: number): Item {
  const t = Array.from({ length: 7 }, (_, i) => (i % 2 ? b + ((i - 1) / 2) * db : a + (i / 2) * da))
  return item(t, [
    'Neighbours make no sense together. Read every other number instead',
    `1st, 3rd, 5th: ${t[0]}, ${t[2]}, ${t[4]} (step ${nm(da)}). 2nd, 4th, 6th: ${t[1]}, ${t[3]}, ${t[5]} (step ${nm(db)})`,
    `The next number belongs to the first list: ${t[4]} ${sg(da)} = ${t[6]}`,
  ])
}

/** gaps that shrink by the same amount each time */
function shrinking(a: number, d0: number, inc: number): Item {
  const t = [a]
  for (let i = 0; i < 5; i++) t.push(t[i] + d0 - i * inc)
  const next = d0 - 4 * inc
  return item(t, [
    `Gaps: ${gaps(t.slice(0, 5)).join(', ')}`,
    `The gaps themselves go down by ${inc} each time, so the next gap is ${next}`,
    `${t[4]} + ${next} = ${t[5]}`,
  ])
}

/** one list multiplies and the other adds, read from every other term */
function interleaveMul(a: number, r: number, b: number, d: number): Item {
  const t = Array.from({ length: 7 }, (_, i) => (i % 2 ? b + ((i - 1) / 2) * d : a * r ** (i / 2)))
  return item(t, [
    'Neighbours make no sense together. Read every other number instead',
    `1st, 3rd, 5th: ${t[0]}, ${t[2]}, ${t[4]} (× ${r} each time). 2nd, 4th, 6th: ${t[1]}, ${t[3]}, ${t[5]} (step ${nm(d)})`,
    `The next number belongs to the first list: ${t[4]} × ${r} = ${t[6]}`,
  ])
}

/* ------------------------------- hard ------------------------------- */

function sumOfTwo(a: number, b: number): Item {
  const t = [a, b]
  for (let i = 2; i < 7; i++) t.push(t[i - 1] + t[i - 2])
  return item(t, [
    `Try adding neighbours: ${t[0]} + ${t[1]} = ${t[2]}, and ${t[1]} + ${t[2]} = ${t[3]}`,
    'Each number is the sum of the two before it',
    `${t[4]} + ${t[5]} = ${t[6]}`,
  ])
}

function mulAdd(a: number, m: number, c: number): Item {
  const t = [a]
  for (let i = 0; i < 5; i++) t.push(t[i] * m + c)
  return item(t, [
    `It grows too fast for adding, yet ${t[1]} ÷ ${t[0]} and ${t[2]} ÷ ${t[1]} are different. Try "multiply, then adjust"`,
    `${t[0]} × ${m} ${sg(c)} = ${t[1]}, and ${t[1]} × ${m} ${sg(c)} = ${t[2]}`,
    `${t[4]} × ${m} ${sg(c)} = ${t[5]}`,
  ])
}

function altOps(a: number, m: number, c: number): Item {
  const t = [a]
  for (let i = 0; i < 6; i++) t.push(i % 2 ? t[i] + c : t[i] * m)
  return item(t, [
    `Two moves take turns: × ${m}, then ${sg(c)}`,
    `Check: ${t[0]} × ${m} = ${t[1]}, ${t[1]} ${sg(c)} = ${t[2]}, ${t[2]} × ${m} = ${t[3]}`,
    `The last move was × ${m}, so now ${t[5]} ${sg(c)} = ${t[6]}`,
  ])
}

function sumOfThree(a: number, b: number, c: number): Item {
  const t = [a, b, c]
  for (let i = 3; i < 7; i++) t.push(t[i - 1] + t[i - 2] + t[i - 3])
  return item(t, [
    `Try adding up the last three: ${t[0]} + ${t[1]} + ${t[2]} = ${t[3]}`,
    `It works again on the next one: ${t[1]} + ${t[2]} + ${t[3]} = ${t[4]}`,
    `${t[3]} + ${t[4]} + ${t[5]} = ${t[6]}`,
  ])
}

/** two multipliers taking turns */
function altRatio(a: number, m1: number, m2: number): Item {
  const t = [a]
  for (let i = 0; i < 6; i++) t.push(t[i] * (i % 2 ? m2 : m1))
  return item(t, [
    `Divide each number by the one before: × ${[0, 1, 2, 3, 4].map((i) => (i % 2 ? m2 : m1)).join(', × ')}`,
    `Two multipliers take turns, × ${m1} and × ${m2}`,
    `The last one used was × ${m1}, so now ${t[5]} × ${m2} = ${t[6]}`,
  ])
}

/* ------------------------------- insane ------------------------------- */

/** each term is twice the one before plus the one before that */
function doublePlus(a: number, b: number): Item {
  const t = [a, b]
  for (let i = 2; i < 7; i++) t.push(2 * t[i - 1] + t[i - 2])
  return item(t, [
    `Doubling gets close but not there: 2 × ${t[1]} = ${2 * t[1]}, and the next term is ${t[2]}, which is ${t[0]} more`,
    `The extra is the term before. Check it: 2 × ${t[2]} + ${t[1]} = ${t[3]}`,
    `2 × ${t[5]} + ${t[4]} = ${t[6]}`,
  ])
}

/** a running total of squares */
function sumSquares(a: number, k0: number): Item {
  const t = [a]
  for (let i = 0; i < 6; i++) t.push(t[i] + (k0 + i) ** 2)
  const next = (k0 + 5) ** 2
  return item(t, [
    `Gaps: ${gaps(t.slice(0, 6)).join(', ')}`,
    `Every gap is a square, ${[0, 1, 2, 3, 4].map((i) => (k0 + i) ** 2).join(', ')}, so the next gap is ${k0 + 5}² = ${next}`,
    `${t[5]} + ${next} = ${t[6]}`,
  ])
}

function gapsMultiply(a: number, d0: number, r: number): Item {
  const t = [a]
  for (let i = 0; i < 5; i++) t.push(t[i] + d0 * r ** i)
  const next = d0 * r ** 4
  return item(t, [
    `Gaps: ${gaps(t.slice(0, 5)).join(', ')}`,
    `The numbers follow no simple rule, but the gaps do. Each is ${r} times the one before, so the next gap is ${next}`,
    `${t[4]} + ${next} = ${t[5]}`,
  ])
}

function growingFactor(a: number, m0: number): Item {
  const t = [a]
  for (let i = 0; i < 5; i++) t.push(t[i] * (m0 + i))
  return item(t, [
    `Divide each number by the one before: × ${[0, 1, 2, 3].map((i) => m0 + i).join(', × ')}`,
    `The multiplier goes up by one each time, so the next is × ${m0 + 4}`,
    `${t[4]} × ${m0 + 4} = ${t[5]}`,
  ])
}

/** pure builders, exported for tests */
export const build = {
  addStep,
  ratio,
  shrink,
  twoStep,
  loop,
  threeSteps,
  growing,
  powers,
  interleave,
  shrinking,
  interleaveMul,
  sumOfTwo,
  mulAdd,
  altOps,
  sumOfThree,
  altRatio,
  gapsMultiply,
  growingFactor,
  doublePlus,
  sumSquares,
}

/** n different whole numbers from lo to hi, in random order */
function distinct(n: number, lo: number, hi: number): number[] {
  const out: number[] = []
  while (out.length < n) {
    const x = ri(lo, hi)
    if (!out.includes(x)) out.push(x)
  }
  return out
}

const METHODS: Method[] = [
  {
    id: 'n-add',
    zone: 'easy',
    title: 'A constant step',
    idea: 'Subtract neighbours. If the gap never changes, add it once more.',
    make: () => (random() < 0.6 ? addStep(ri(1, 30), ri(2, 9)) : addStep(ri(50, 95), -ri(2, 8))),
  },
  {
    id: 'n-ratio',
    zone: 'easy',
    title: 'A constant multiplier',
    idea: 'If the gaps keep growing, divide neighbours instead of subtracting them.',
    make: () => {
      if (random() < 0.25) return shrink(ri(1, 6), pick([2, 3]))
      const r = pick([2, 2, 3, 3, 4, 5, 10])
      // the largest start that keeps the fifth number in the thousands, or tens of thousands for × 10
      const most: Record<number, number> = { 2: 12, 3: 9, 4: 5, 5: 3, 10: 3 }
      return ratio(ri(1, most[r]), r)
    },
  },
  {
    id: 'n-two-step',
    zone: 'easy',
    title: 'Two steps taking turns',
    idea: 'Write the gaps down. Sometimes two of them alternate.',
    make: () => {
      const p = ri(3, 7)
      const q = pick([1, 2, 8, 9, 10, -1, -2].filter((x) => x !== p))
      return twoStep(ri(1, 12), p, q)
    },
  },
  {
    id: 'n-loop',
    zone: 'easy',
    title: 'Numbers that come round again',
    idea: 'When a number turns up a second time, check whether everything after it repeats too.',
    make: () => loop(distinct(pick([3, 4]), 1, 30)),
  },
  {
    id: 'n-three-steps',
    zone: 'easy',
    title: 'Three steps taking turns',
    idea: 'Write the gaps down. If they repeat every third one, carry the rotation on.',
    make: () => threeSteps(ri(1, 12), distinct(3, 1, 9) as [number, number, number]),
  },

  {
    id: 'n-growing',
    zone: 'medium',
    title: 'Gaps that grow',
    idea: 'When the gaps are not constant, look for a pattern in the gaps themselves.',
    make: () => growing(ri(1, 12), ri(1, 5), ri(1, 3)),
  },
  {
    id: 'n-squares',
    zone: 'medium',
    title: 'Squares in disguise',
    idea: 'Know the squares by sight, and check whether the terms sit a fixed distance from them.',
    make: () => {
      const n0 = ri(1, 6)
      return powers(n0, pick([-1, 0, 1, 2, 3, 5]), 2)
    },
  },
  {
    id: 'n-interleave',
    zone: 'medium',
    title: 'Two lists shuffled together',
    idea: 'If neighbours make no sense, read every other number.',
    make: () => {
      const da = ri(2, 5)
      return interleave(ri(1, 10), da, ri(30, 50), pick([-4, -3, -2, 6, 7, 10].filter((x) => x !== da)))
    },
  },
  {
    id: 'n-shrinking',
    zone: 'medium',
    title: 'Gaps that shrink',
    idea: 'Gaps can fall as well as grow. If they drop by the same amount each time, keep dropping.',
    make: () => {
      const inc = ri(1, 3)
      return shrinking(ri(1, 12), 4 * inc + ri(1, 4), inc)
    },
  },
  {
    id: 'n-interleave-mul',
    zone: 'medium',
    title: 'One list adds, one list multiplies',
    idea: 'Read every other number, and let each list have its own kind of rule.',
    make: () => interleaveMul(ri(1, 4), pick([2, 3]), ri(30, 50), pick([-4, -3, -2, 2, 3, 4, 5])),
  },

  {
    id: 'n-sum-two',
    zone: 'hard',
    title: 'Sum of the last two',
    idea: 'Forget the position and try building each term from the terms before it.',
    make: () => sumOfTwo(ri(1, 5), ri(1, 7)),
  },
  {
    id: 'n-mul-add',
    zone: 'hard',
    title: 'Multiply, then adjust',
    idea: 'Growth that is nearly a multiplication usually is one, with a small correction after it.',
    make: () => {
      const m = pick([2, 3])
      const c = pick([-2, -1, 1, 2, 3])
      return mulAdd(ri(c < 0 ? 3 : 1, 5), m, c)
    },
  },
  {
    id: 'n-alt-ops',
    zone: 'hard',
    title: 'Two moves taking turns',
    idea: 'A sequence can alternate between two different operations.',
    make: () => {
      const m = pick([2, 3])
      const c = pick([-2, -1, 1, 2, 3])
      return altOps(ri(c < 0 ? 3 : 1, 5), m, c)
    },
  },
  {
    id: 'n-sum-three',
    zone: 'hard',
    title: 'Sum of the last three',
    idea: 'If adding the last two falls short, try the last three.',
    make: () => sumOfThree(ri(1, 3), ri(1, 3), ri(1, 3)),
  },
  {
    id: 'n-alt-ratio',
    zone: 'hard',
    title: 'Two multipliers taking turns',
    idea: 'Divide neighbours. If the ratios alternate between two values, carry the pair on.',
    make: () => {
      const [m1, m2] = pick([
        [2, 3],
        [3, 2],
        [2, 4],
        [4, 2],
        [3, 4],
        [4, 3],
        [2, 5],
        [5, 2],
      ])
      return altRatio(ri(1, 3), m1, m2)
    },
  },

  {
    id: 'n-gap-ratio',
    zone: 'insane',
    title: 'Gaps that multiply',
    idea: 'The rule can sit one level down, in gaps that form their own multiplying sequence.',
    make: () => gapsMultiply(ri(1, 12), ri(1, 3), pick([2, 3])),
  },
  {
    id: 'n-factor',
    zone: 'insane',
    title: 'A multiplier that grows',
    idea: 'Divide neighbours and look at the ratios as a sequence of their own.',
    make: () => growingFactor(ri(1, 6), ri(1, 4)),
  },
  {
    id: 'n-cubes',
    zone: 'insane',
    title: 'Cubes in disguise',
    idea: 'When even the gaps of the gaps keep growing, test the cubes.',
    make: () => powers(ri(1, 4), pick([-1, 0, 1, 2, 3]), 3),
  },
  {
    id: 'n-double-plus',
    zone: 'insane',
    title: 'Double the last, add the one before',
    idea: 'A number that grows a little faster than doubling can be twice the last term plus the term before it.',
    make: () => doublePlus(ri(1, 3), ri(1, 4)),
  },
  {
    id: 'n-sum-squares',
    zone: 'insane',
    title: 'A running total of squares',
    idea: 'When the gaps are squares, add the next square.',
    make: () => sumSquares(ri(1, 9), ri(1, 3)),
  },
]

export const NUMBERS: Course = {
  id: 'numbers',
  skill: 'patterns',
  zones: zones({
    easy: 'One rule on the surface: add, multiply or alternate.',
    medium: 'Look at the gaps, the squares, and every other term.',
    hard: 'Terms built from earlier terms, and rules made of two moves.',
    insane: 'Rules hidden one level down, in the gaps and the ratios.',
  }),
  methods: METHODS,
  entryHint: 'Type the next number.',
}
