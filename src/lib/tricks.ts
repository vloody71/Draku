/**
 * Olympiad tricks, expressions that look long and collapse once you see their structure.
 * The aim is to skip most of the calculating that the quick-maths course teaches.
 * Standard competition problem types with our own numbers. None of them are any contest's actual questions.
 *
 * Each builder takes its numbers as arguments so the tests can check the answer by brute force.
 */
import { zones, type Course, type Item, type Method } from './course'
import { random } from './rng'

const ri = (a: number, b: number) => Math.floor(random() * (b - a + 1)) + a
const pick = <T>(xs: readonly T[]): T => xs[ri(0, xs.length - 1)]
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const sup = (n: number) => String(n).replace(/\d/g, (d) => SUP[Number(d)])
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
const frac = (a: number, b: number): Pick<Item, 'answer' | 'show'> => ({ answer: a / b, show: `${a}/${b}` })

export const build = {
  /* ------------------------------- easy ------------------------------- */

  /** n!/(n+1)! or (n+1)!/n! */
  factorialNeighbours(n: number, flip: boolean): Item {
    const big = n + 1
    return flip
      ? {
          text: `${big}! ÷ ${n}!`,
          answer: big,
          steps: [`Do not work out either factorial`, `${big}! is ${big} × ${n}!`, `The ${n}! cancels, leaving ${big}`],
        }
      : {
          text: `${n}! ÷ ${big}!, as a fraction`,
          ...frac(1, big),
          steps: [`Do not work out either factorial`, `${big}! is ${big} × ${n}!`, `The ${n}! cancels top and bottom, leaving 1/${big}`],
        }
  },

  /** 1 + 2 + … + n */
  sumToN(n: number): Item {
    const total = (n * (n + 1)) / 2
    return {
      text: `1 + 2 + 3 + … + ${n}`,
      answer: total,
      steps: [
        `Pair the ends: 1 + ${n}, 2 + ${n - 1}, … every pair makes ${n + 1}`,
        `There are ${n} numbers, so ${n} ÷ 2 = ${n / 2} pairs`,
        `${n / 2} × ${n + 1} = ${total}`,
      ],
    }
  },

  /** the first k odd numbers */
  sumOdd(k: number): Item {
    return {
      text: `1 + 3 + 5 + … + ${2 * k - 1}`,
      answer: k * k,
      steps: [
        `The first k odd numbers always add to k${sup(2)}: each one wraps another layer round a square`,
        `Count them: (${2 * k - 1} + 1) ÷ 2 = ${k} numbers`,
        `${k}${sup(2)} = ${k * k}`,
      ],
    }
  },

  /** (a⁰ + a⁰)ⁿ ÷ 2ᵏ, or with three terms and a power of 3 */
  zeroPower(a: number, terms: 2 | 3, n: number, k: number): Item {
    const d = terms ** k
    const left = n - k
    const answer = terms ** left
    return {
      text: `(${Array(terms)
        .fill(`${a}${sup(0)}`)
        .join(' + ')})${sup(n)} ÷ ${d}`,
      answer,
      steps: [
        `Any number except 0 to the power 0 is 1, so the size of ${a} does not matter`,
        `The bracket is ${Array(terms).fill('1').join(' + ')} = ${terms}`,
        `${d} is ${terms}${sup(k)}, so subtract the powers: ${terms}${sup(n)} ÷ ${terms}${sup(k)} = ${terms}${sup(left)}`,
        `${terms}${sup(left)} = ${answer}`,
      ],
    }
  },

  /* ------------------------------- medium ------------------------------- */

  /** (n+1)!/(n−1)! */
  factorialGap(n: number): Item {
    return {
      text: `${n + 1}! ÷ ${n - 1}!`,
      answer: n * (n + 1),
      steps: [`${n + 1}! is ${n + 1} × ${n} × ${n - 1}!`, `The ${n - 1}! cancels, leaving ${n + 1} × ${n}`, `${n + 1} × ${n} = ${n * (n + 1)}`],
    }
  },

  /** 1/(1×2) + … + 1/(n(n+1)) */
  telescope(n: number): Item {
    return {
      text: `1/(1×2) + 1/(2×3) + … + 1/(${n}×${n + 1}), as a fraction`,
      ...frac(n, n + 1),
      steps: [
        `Split each term: 1/(k(k+1)) = 1/k − 1/(k+1)`,
        `Written out, every middle piece appears once with + and once with −, so they cancel`,
        `Only the two ends survive: 1 − 1/${n + 1}`,
        `1 − 1/${n + 1} = ${n}/${n + 1}`,
      ],
    }
  },

  /** a² − b² */
  squaresApart(a: number, b: number): Item {
    return {
      text: `${a}${sup(2)} − ${b}${sup(2)}`,
      answer: a * a - b * b,
      steps: [
        `No need to square them, since a${sup(2)} − b${sup(2)} = (a − b)(a + b)`,
        `${a} − ${b} = ${a - b} and ${a} + ${b} = ${a + b}`,
        `${a - b} × ${a + b} = ${a * a - b * b}`,
      ],
    }
  },

  /** a×c + b×c + a×x + b×x = total, solved for x */
  sharedFactor(a: number, b: number, c: number, x: number): Item {
    const s = a + b
    const total = s * (c + x)
    return {
      text: `${a} × ${c} + ${b} × ${c} + ${a}x + ${b}x = ${total}. What is x?`,
      answer: x,
      steps: [
        `Do not multiply anything out. The first two terms share ${c} and the last two share x`,
        `Take them outside: (${a} + ${b}) × ${c} + (${a} + ${b})x`,
        `${a} + ${b} = ${s} is shared as well, so the left side is ${s} × (${c} + x)`,
        `${c} + x = ${total} ÷ ${s} = ${c + x}`,
        `x = ${c + x} − ${c} = ${x}`,
      ],
      traps: [{ value: c + x, say: `That is ${c} and x together. One more step is left: take the ${c} away.` }],
    }
  },

  /** when two things that repeat every a and every b next happen together */
  cyclesMeet(a: number, b: number, say: (a: number, b: number) => string): Item {
    const g = gcd(a, b)
    const answer = (a * b) / g
    return {
      text: say(a, b),
      answer,
      steps: [
        `They meet at a number that both ${a} and ${b} divide. You want the smallest one`,
        g === 1
          ? `${a} and ${b} share no factor, so nothing can be saved: multiply them`
          : `${a} and ${b} share the factor ${g}, so it only has to be counted once: ${a} × ${b} ÷ ${g}`,
        g === 1 ? `${a} × ${b} = ${answer}` : `${b} ÷ ${g} = ${b / g}, and ${a} × ${b / g} = ${answer}`,
      ],
      traps: [
        { value: a * b, say: `They do meet then, but not for the first time. ${a} and ${b} share a factor, and it was counted twice.` },
        { value: a + b, say: `The two cycles were added. Look for a number that both ${a} and ${b} divide exactly.` },
        { value: g, say: `This is the largest number that divides both. You need the smallest number that both of them divide.` },
      ],
    }
  },

  /* ------------------------------- hard ------------------------------- */

  /** (n! + (n+1)!) ÷ ((n+1)! + (n+2)!) */
  factorialSums(n: number): Item {
    const [p, q] = [n + 1, n + 2]
    const bottom = p * (n + 3)
    return {
      text: `(${n}! + ${p}!) ÷ (${p}! + ${q}!), as a fraction`,
      ...frac(q, bottom),
      steps: [
        `Nothing cancels across a plus sign, so pull the smaller factorial out of each bracket first`,
        `Top: ${n}! + ${p} × ${n}! = ${n}! × (1 + ${p}) = ${n}! × ${q}`,
        `Bottom: ${p}! + ${q} × ${p}! = ${p}! × (1 + ${q}) = ${p}! × ${n + 3}`,
        `${p}! is ${p} × ${n}!, so the ${n}! cancels: ${q} over ${p} × ${n + 3}`,
        `${p} × ${n + 3} = ${bottom}, so the answer is ${q}/${bottom}`,
      ],
      traps: [
        {
          value: 1 / p,
          say: `Only the first terms were cancelled. Every term of a sum has to be divided, so take the common factorial out of each bracket first.`,
        },
      ],
    }
  },

  /** first + first/k + first/k² + … for ever, for a first term that keeps the sum whole */
  endlessSum(first: number, k: number): Item {
    const total = (first * k) / (k - 1)
    const shown = [first, first / k, first / k / k]
    return {
      text: `${shown.join(' + ')} + …, going on for ever. What does it add up to?`,
      answer: total,
      steps: [
        `Each term is the one before it divided by ${k}. Call the whole sum S`,
        `Divide S by ${k} and you get the same list without its first term, so S − S ÷ ${k} = ${first}`,
        k === 2 ? `That leaves half of S = ${first}` : `That leaves ${k - 1}/${k} of S = ${first}`,
        `S = ${first} × ${k}${k === 2 ? '' : ` ÷ ${k - 1}`} = ${total}`,
      ],
      traps: [
        { value: shown[0] + shown[1] + shown[2], say: `Only the three terms on show were added. The ones after them are small, but they still count.` },
        { value: total - first, say: `The first term is missing.` },
      ],
    }
  },

  /** last digit of base^n, for bases whose last digits cycle with length 4 */
  lastDigit(base: 2 | 3 | 7 | 8, n: number): Item {
    const cycle = [1, 2, 3, 4].map((k) => base ** k % 10)
    const r = n % 4
    const answer = cycle[(r + 3) % 4]
    return {
      text: `Last digit of ${base}${sup(n)}`,
      answer,
      steps: [
        `Last digits of the powers of ${base} repeat every 4: ${cycle.join(', ')}, then again`,
        `So only the remainder of ${n} ÷ 4 matters: it is ${r}`,
        r === 0 ? `Remainder 0 means the 4th in the cycle: the last digit is ${answer}` : `Take number ${r} in the cycle: the last digit is ${answer}`,
      ],
    }
  },

  /** n² − (n−1)² + (n−2)² − … − 1², n even */
  alternatingSquares(n: number): Item {
    const total = (n * (n + 1)) / 2
    return {
      text: `${n}${sup(2)} − ${n - 1}${sup(2)} + ${n - 2}${sup(2)} − ${n - 3}${sup(2)} + … + 2${sup(2)} − 1${sup(2)}`,
      answer: total,
      steps: [
        `Take the terms in pairs: ${n}${sup(2)} − ${n - 1}${sup(2)} = (${n} − ${n - 1})(${n} + ${n - 1}) = ${n} + ${n - 1}`,
        `Every pair turns into a plain sum, so the whole thing is ${n} + ${n - 1} + … + 2 + 1`,
        `That is ${n} × ${n + 1} ÷ 2 = ${total}`,
      ],
    }
  },

  /** first + (first+d) + … + last */
  arithmeticSum(first: number, d: number, count: number): Item {
    const last = first + d * (count - 1)
    const total = ((first + last) * count) / 2
    return {
      text: `${first} + ${first + d} + ${first + 2 * d} + … + ${last}`,
      answer: total,
      steps: [
        `Count the terms: (${last} − ${first}) ÷ ${d} + 1 = ${count}`,
        `The average term is the middle of the ends: (${first} + ${last}) ÷ 2 = ${(first + last) / 2}`,
        `${count} × ${(first + last) / 2} = ${total}`,
      ],
    }
  },

  /* ------------------------------- insane ------------------------------- */

  /** zeros at the end of n! */
  trailingZeros(n: number): Item {
    const parts = [5, 25, 125].filter((p) => p <= n).map((p) => ({ p, c: Math.floor(n / p) }))
    const total = parts.reduce((t, x) => t + x.c, 0)
    return {
      text: `How many zeros does ${n}! end in?`,
      answer: total,
      steps: [
        `Each zero needs a 2 and a 5. There are always more twos than fives, so count the fives`,
        ...parts.map(({ p, c }) => `Multiples of ${p} up to ${n}: ${c}${p > 5 ? ` (each gives one more five)` : ''}`),
        `${parts.map((x) => x.c).join(' + ')} = ${total} zeros`,
      ],
    }
  },

  /** (1 − 1/2)(1 − 1/3)…(1 − 1/n), or with plus signs starting from 1 + 1/1 */
  telescopeProduct(n: number, plus: boolean): Item {
    return plus
      ? {
          text: `(1 + 1/1)(1 + 1/2)(1 + 1/3) … (1 + 1/${n})`,
          answer: n + 1,
          steps: [
            `Write each bracket as one fraction: 2/1 × 3/2 × 4/3 × … × ${n + 1}/${n}`,
            `Each top cancels the next bottom`,
            `Only the last top and the first bottom are left: ${n + 1}/1 = ${n + 1}`,
          ],
        }
      : {
          text: `(1 − 1/2)(1 − 1/3)(1 − 1/4) … (1 − 1/${n}), as a fraction`,
          ...frac(1, n),
          steps: [
            `Write each bracket as one fraction: 1/2 × 2/3 × 3/4 × … × ${n - 1}/${n}`,
            `Each bottom cancels the next top`,
            `Only the first top and the last bottom are left: 1/${n}`,
          ],
        }
  },

  /** remainder of base^n on division by m, for pairs where the remainders cycle with length 3 */
  powerRemainder(base: number, m: number, n: number): Item {
    const cycle = [1, 2, 3].map((k) => base ** k % m)
    const r = n % 3
    const answer = cycle[(r + 2) % 3]
    return {
      text: `Remainder when ${base}${sup(n)} is divided by ${m}`,
      answer,
      steps: [
        `Remainders of the powers of ${base} on division by ${m} repeat every 3: ${cycle.join(', ')}, then again`,
        `So only the remainder of ${n} ÷ 3 matters: it is ${r}`,
        r === 0 ? `Remainder 0 means the 3rd in the cycle: the answer is ${answer}` : `Take number ${r} in the cycle: the answer is ${answer}`,
      ],
    }
  },
}

/** half of these share a factor and half do not */
const CYCLES: [number, number][] = [
  [4, 13],
  [5, 12],
  [7, 9],
  [8, 15],
  [3, 17],
  [9, 11],
  [12, 18],
  [8, 12],
  [15, 20],
  [10, 14],
  [16, 24],
  [14, 21],
]
const MEETINGS: ((a: number, b: number) => string)[] = [
  (a, b) => `Two lights flash together now. One flashes every ${a} seconds, the other every ${b}. How many seconds until they next flash together?`,
  (a, b) => `One kind of insect comes out every ${a} years, another every ${b}. Both are out this year. In how many years will that happen again?`,
  (a, b) => `Two buses leave together. One leaves every ${a} minutes, the other every ${b}. After how many minutes do they next leave together?`,
]

const METHODS: Method[] = [
  {
    id: 'tr-fact',
    zone: 'easy',
    title: 'Neighbouring factorials',
    idea: 'A factorial is the one before it times one more number, so almost everything cancels.',
    make: () => build.factorialNeighbours(ri(12, 99), random() < 0.4),
  },
  {
    id: 'tr-sum-n',
    zone: 'easy',
    title: 'Sum of 1 to n',
    idea: 'Pair the first with the last, and every pair has the same total.',
    make: () => build.sumToN(2 * ri(5, 50)),
  },
  { id: 'tr-odd', zone: 'easy', title: 'Sum of odd numbers', idea: 'The first k odd numbers add up to k squared.', make: () => build.sumOdd(ri(6, 30)) },
  {
    id: 'tr-zero-power',
    zone: 'easy',
    title: 'Powers of zero',
    idea: 'Anything except 0 to the power 0 is 1, however big it looks. Then only small powers are left.',
    make: () => {
      const terms = pick([2, 3] as const)
      const n = terms === 2 ? ri(4, 9) : ri(3, 5)
      return build.zeroPower(ri(4, 99), terms, n, ri(2, n - 1))
    },
  },

  {
    id: 'tr-fact-gap',
    zone: 'medium',
    title: 'Factorials two apart',
    idea: 'Peel factors off the bigger factorial until the smaller one appears, then cancel it.',
    make: () => build.factorialGap(ri(8, 30)),
  },
  {
    id: 'tr-telescope',
    zone: 'medium',
    title: 'Telescoping sums',
    idea: 'Split each term into a difference and the middle of the sum cancels itself.',
    make: () => build.telescope(ri(5, 49)),
  },
  {
    id: 'tr-squares',
    zone: 'medium',
    title: 'Difference of two squares',
    idea: 'a² − b² is (a − b)(a + b). Use it whenever the sum or the difference is friendly.',
    make: () => {
      if (random() < 0.5) {
        const b = ri(11, 45)
        return build.squaresApart(100 - b, b)
      }
      const a = ri(30, 120)
      return build.squaresApart(a, a - ri(1, 3))
    },
  },

  {
    id: 'tr-shared',
    zone: 'medium',
    title: 'Find what they share',
    idea: 'When the same numbers keep coming back, take them outside a bracket before you multiply anything.',
    make: () => {
      const s = pick([20, 30, 40, 50, 60, 80])
      const a = ri(6, s / 2 - 1)
      const c = ri(12, 39)
      // the two groups stay different, and x is not a number the question already shows
      const x = pick(Array.from({ length: 60 }, (_, i) => i + 11).filter((v) => ![a, s - a, c].includes(v)))
      return build.sharedFactor(a, s - a, c, x)
    },
  },
  {
    id: 'tr-cycles',
    zone: 'medium',
    title: 'When cycles meet',
    idea: 'Two things that repeat meet at the smallest number both cycles divide. With no shared factor that is simply their product.',
    make: () => {
      const [a, b] = pick(CYCLES)
      return build.cyclesMeet(a, b, pick(MEETINGS))
    },
  },

  {
    id: 'tr-last-digit',
    zone: 'hard',
    title: 'Last digit of a big power',
    idea: 'Last digits of powers repeat in a short cycle, so a huge exponent reduces to a tiny remainder.',
    make: () => build.lastDigit(pick([2, 3, 7, 8] as const), ri(21, 99)),
  },
  {
    id: 'tr-alt-squares',
    zone: 'hard',
    title: 'Alternating squares',
    idea: 'Take the terms in pairs. Each difference of neighbouring squares is just the two numbers added.',
    make: () => build.alternatingSquares(2 * ri(5, 25)),
  },
  {
    id: 'tr-arith',
    zone: 'hard',
    title: 'Sum of an evenly spaced list',
    idea: 'Number of terms times the average of the first and last.',
    make: () => build.arithmeticSum(ri(2, 12), pick([3, 4, 5, 6, 7]), 2 * ri(4, 12) + 1),
  },
  {
    id: 'tr-fact-sums',
    zone: 'hard',
    title: 'Sums of factorials',
    idea: 'You cannot cancel across a plus sign. Take the smaller factorial out of each bracket, and then almost everything goes.',
    make: () => build.factorialSums(ri(5, 40)),
  },
  {
    id: 'tr-endless',
    zone: 'hard',
    title: 'Sums that never end',
    idea: 'Divide the whole sum by its ratio and the same list comes back without its first term. Subtract, and the endless part is gone.',
    make: () => {
      const k = pick([2, 3, 4, 5, 10])
      return build.endlessSum(k * k * (k - 1) * ri(1, k === 2 ? 12 : k === 3 ? 5 : 3), k)
    },
  },

  {
    id: 'tr-zeros',
    zone: 'insane',
    title: 'Zeros at the end of a factorial',
    idea: 'Count the factors of 5: multiples of 5, then of 25, then of 125.',
    make: () => build.trailingZeros(ri(26, 240)),
  },
  {
    id: 'tr-product',
    zone: 'insane',
    title: 'Telescoping products',
    idea: 'Turn each bracket into a fraction and neighbours cancel all the way along.',
    make: () => build.telescopeProduct(ri(8, 99), random() < 0.4),
  },
  {
    id: 'tr-remainder',
    zone: 'insane',
    title: 'Remainder of a big power',
    idea: 'Remainders of powers repeat too. Find the cycle, then reduce the exponent.',
    make: () => {
      const [base, m] = pick([
        [2, 7],
        [3, 13],
        [4, 9],
        [5, 31],
      ] as const)
      return build.powerRemainder(base, m, ri(20, 99))
    },
  },
]

export const TRICKS: Course = {
  id: 'tricks',
  skill: 'math',
  zones: zones({
    easy: 'Spot the pattern before you start adding.',
    medium: 'Cancel and factor until most of the expression disappears.',
    hard: 'Cycles and pairings that shrink a long expression to one line.',
    insane: 'Factorial zeros, products that collapse and remainders of huge powers, all competition favourites.',
  }),
  methods: METHODS,
  entryHint: 'Type a whole number, or a fraction such as 1/98.',
}
