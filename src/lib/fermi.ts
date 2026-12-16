/**
 * Estimation course (Fermi problems), getting the size of a number right without a calculator.
 * An answer counts when it is within a stated factor of the reference, because the skill is the order of magnitude.
 * In the last two zones the reference rests on stated everyday assumptions, shown with the working.
 * They are rough round figures with no statistics behind them.
 * Builders are pure, so tests can recompute every answer.
 */
import { made, zones, type Course, type Item, type Method } from './course'
import { shuffled } from './rng'

const ri = (a: number, b: number) => Math.floor(Math.random() * (b - a + 1)) + a
const pick = <T>(xs: readonly T[]): T => xs[ri(0, xs.length - 1)]

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const pow = (n: number) =>
  `10${String(n)
    .split('')
    .map((d) => SUP[Number(d)])
    .join('')}`
const sig = (n: number, digits = 2) => Number(n.toPrecision(digits))
const plain = (n: number) => n.toLocaleString('en-GB', { maximumFractionDigits: 2 })

/** size in words, e.g. 2,400,000 → "2.4 million" */
export function big(n: number): string {
  const r = sig(n)
  if (r >= 1e12) return `${plain(r / 1e12)} trillion`
  if (r >= 1e9) return `${plain(r / 1e9)} billion`
  if (r >= 1e6) return `${plain(r / 1e6)} million`
  return plain(r)
}

const band = (within: number) => (within <= 1.3 ? `Anything within ${Math.round((within - 1) * 100)}% counts` : `Anything within a factor of ${within} counts`)

/* ------------------------------- easy: powers of ten ------------------------------- */

/** a × b by rounding each to one figure */
function roundProduct(a: number, b: number): Item {
  const ra = Math.round(a / 10) * 10
  const rb = Number(b.toPrecision(1))
  return {
    text: `Roughly, what is ${a} × ${plain(b)}?`,
    answer: a * b,
    within: 1.25,
    show: `about ${plain(sig(a * b))}`,
    steps: [
      `Round each number to one figure: ${a} → ${ra}, ${plain(b)} → ${plain(rb)}`,
      `Multiply the front digits and count the zeros: ${ra} × ${plain(rb)} = ${plain(ra * rb)}`,
      `The exact answer is ${plain(a * b)}. ${band(1.25)}`,
    ],
  }
}

/** (a × 10^m) × (b × 10^n) */
function powersProduct(a: number, m: number, b: number, n: number): Item {
  const front = a * b
  return {
    text: `(${a} × ${pow(m)}) × (${b} × ${pow(n)})`,
    answer: front * 10 ** (m + n),
    within: 1.001,
    show: `${big(front * 10 ** (m + n))}, typed as ${front}e${m + n}`,
    steps: [
      `Multiply the fronts: ${a} × ${b} = ${front}`,
      `Add the powers: ${pow(m)} × ${pow(n)} = ${pow(m + n)}`,
      `${front} × ${pow(m + n)} = ${big(front * 10 ** (m + n))}`,
    ],
  }
}

/** (a × 10^m) ÷ (b × 10^n), with a divisible by b */
function powersQuotient(a: number, m: number, b: number, n: number): Item {
  const front = a / b
  return {
    text: `(${a} × ${pow(m)}) ÷ (${b} × ${pow(n)})`,
    answer: front * 10 ** (m - n),
    within: 1.001,
    show: `${big(front * 10 ** (m - n))}, typed as ${front}e${m - n}`,
    steps: [
      `Divide the fronts: ${a} ÷ ${b} = ${front}`,
      `Subtract the powers: ${pow(m)} ÷ ${pow(n)} = ${pow(m - n)}`,
      `${front} × ${pow(m - n)} = ${big(front * 10 ** (m - n))}`,
    ],
  }
}

/* ------------------------------- medium: rates and units ------------------------------- */

export const PER_YEAR = { second: 31_536_000, minute: 525_600, hour: 8_760, day: 365 } as const
const YEAR_HINT = { second: 'about 3 × 10⁷ seconds', minute: 'about 5 × 10⁵ minutes', hour: 'about 9,000 hours', day: '365 days' } as const
export type Unit = keyof typeof PER_YEAR

/** r things every second / minute / hour / day, for a year */
function perYear(thing: string, r: number, unit: Unit): Item {
  const answer = r * PER_YEAR[unit]
  return {
    text: `${thing} ${r} times every ${unit}, without stopping. About how many times in a year?`,
    answer,
    within: 1.3,
    show: `about ${big(answer)}`,
    steps: [
      `Keep one fact ready: a year is ${YEAR_HINT[unit]}`,
      `Multiply by the rate: ${r} × ${plain(PER_YEAR[unit])}`,
      `That is about ${big(answer)}. ${band(1.3)}`,
    ],
  }
}

/** how many cubes of side s cm fill a room measured in metres */
function fillRoom(l: number, w: number, h: number, s: number): Item {
  const perMetre = 100 / s
  const answer = l * w * h * perMetre ** 3
  return {
    text: `A store room is ${l} m × ${w} m × ${h} m. About how many ${s} cm cubes fill it?`,
    answer,
    within: 1.3,
    show: `about ${big(answer)}`,
    steps: [
      `Convert before you multiply: ${perMetre} cubes of ${s} cm fit along one metre`,
      `So one cubic metre holds ${perMetre}³ = ${plain(perMetre ** 3)} cubes, not ${perMetre}`,
      `The room is ${l} × ${w} × ${h} = ${l * w * h} m³, so ${l * w * h} × ${plain(perMetre ** 3)} = ${big(answer)}`,
    ],
  }
}

/** a whole city doing something a few times a day, for a year */
function cityYear(millions: number, perDay: number, what: string): Item {
  const answer = millions * 1e6 * perDay * 365
  return {
    text: `A city has ${millions} million people. Each one ${what} ${perDay === 1 ? 'once' : `${perDay} times`} a day. About how many times a year, in total?`,
    answer,
    within: 1.3,
    show: `about ${big(answer)}`,
    steps: [
      `Per day: ${millions} million × ${perDay} = ${big(millions * 1e6 * perDay)}`,
      `A year is 365 days, a little under 4 × 10²`,
      `${big(millions * 1e6 * perDay)} × 365 ≈ ${big(answer)}`,
    ],
  }
}

/* ------------------------------- hard: supply your own numbers ------------------------------- */

/** everyday rates as rough round figures */
export const BODY = {
  heartbeats: {
    per: 70,
    unit: 'minute',
    ask: 'About how many times has the heart of a healthy AGE-year-old beaten?',
    assume: 'a resting heart beats about 70 times a minute',
  },
  breaths: { per: 15, unit: 'minute', ask: 'About how many breaths has A_AGE-year-old taken?', assume: 'a person at rest takes about 15 breaths a minute' },
  sleep: { per: 8, unit: 'day', ask: 'About how many hours has A_AGE-year-old spent asleep?', assume: 'people sleep about 8 hours a night' },
  blinks: {
    per: 10,
    unit: 'minute',
    ask: 'About how many times has A_AGE-year-old blinked?',
    assume: 'people blink about 15 times a minute while awake, which is about 10 a minute over the whole day',
  },
  meals: { per: 3, unit: 'day', ask: 'About how many meals has A_AGE-year-old eaten?', assume: 'people eat about 3 meals a day' },
} as const
export type BodyKind = keyof typeof BODY

function lifetime(kind: BodyKind, age: number): Item {
  const b = BODY[kind]
  const perYearCount = b.per * (b.unit === 'minute' ? PER_YEAR.minute : PER_YEAR.day)
  const answer = perYearCount * age
  return {
    text: b.ask.replace('A_AGE', `${/^(8\d?|11|18)$/.test(String(age)) ? 'an' : 'a'} ${age}`).replace('AGE', String(age)),
    answer,
    within: 3,
    show: `about ${big(answer)}`,
    steps: [
      `You are not expected to know this, so build it from a rate you do know. Assume ${b.assume}`,
      `A year is about ${b.unit === 'minute' ? '5 × 10⁵ minutes' : '365 days'}, so that is about ${big(perYearCount)} a year`,
      `Times ${age} years: about ${big(answer)}. ${band(3)}`,
    ],
  }
}

/** speeds and distances as rough round figures, in km/h and km */
export const SPEEDS = {
  'at walking pace': 5,
  'at cycling speed': 20,
  'at motorway speed': 100,
  'at the top speed of a high-speed train': 300,
  'at the cruising speed of an airliner': 900,
  'at the speed of sound': 1200,
} as const
export const DISTANCES = {
  'go once round the equator': 40_000,
  'cover the distance from the Earth to the Moon': 384_000,
  'cover the 17,000 km from London to Sydney': 17_000,
  'cover the 5,600 km from London to New York': 5_600,
  'cover the 1,400 km from Land’s End to John o’Groats': 1_400,
  'cover the 150 million km from the Earth to the Sun': 150_000_000,
} as const
export type Speed = keyof typeof SPEEDS
export type Distance = keyof typeof DISTANCES

function travel(distance: Distance, speed: Speed): Item {
  const km = DISTANCES[distance]
  const kmh = SPEEDS[speed]
  const answer = km / kmh
  return {
    text: `About how many hours would it take to ${distance} ${speed}, without stopping?`,
    answer,
    within: 3,
    show: `about ${big(answer)} hours`,
    steps: [
      `Put a number on the distance: about ${plain(km)} km`,
      `Put a number on the speed: ${speed.replace(/^at /, '')} is about ${plain(kmh)} km/h`,
      `Time = distance ÷ speed = ${plain(km)} ÷ ${plain(kmh)} ≈ ${big(answer)} hours. ${band(3)}`,
    ],
  }
}

/** one sheet of printer paper is about 0.1 mm thick, a 500-sheet ream is about 5 cm */
export const SHEET_M = 0.0001

/** thin things that come in packs, with the pack that gives away how thick one is */
export const STACKS = {
  paper: {
    metres: SHEET_M,
    name: 'sheets of printer paper',
    short: 'sheets',
    pack: 'a ream of 500 sheets is about 5 cm thick',
    one: 'one sheet is about 0.1 mm, and one metre of stack is about 10,000 sheets',
    perMetre: '10,000',
  },
  cards: {
    metres: 0.0003,
    name: 'playing cards',
    short: 'cards',
    pack: 'a pack of 52 cards is about 1.5 cm thick',
    one: 'one card is about 0.3 mm, and one metre of stack is about 3,300 cards',
    perMetre: '3,300',
  },
} as const
export type Stack = keyof typeof STACKS

function stackOf(kind: Stack, metres: number, of: string): Item {
  const k = STACKS[kind]
  const answer = metres / k.metres
  return {
    text: `About how many ${k.name} make a stack as tall as ${of} (${plain(metres)} m)?`,
    answer,
    within: 3,
    show: `about ${big(answer)}`,
    steps: [
      `Find the thickness of one from something you have held: ${k.pack}`,
      `So ${k.one}`,
      `${plain(metres)} m × ${k.perMetre} ≈ ${big(answer)} ${k.short}. ${band(3)}`,
    ],
  }
}
const paperStack = (metres: number, of: string) => stackOf('paper', metres, of)

/* ------------------------------- insane: sizing a market ------------------------------- */

/** people per household, as a round figure */
export const HOUSEHOLD = 2.5

export const TRADES = {
  'piano tuners': {
    jobs: (people: number) => (people / HOUSEHOLD / 20) * 1,
    perWorker: 4 * 250,
    demand: 'about 1 household in 20 has a piano, tuned once a year',
    supply: 'a tuner manages about 4 pianos a day for 250 working days',
  },
  hairdressers: {
    jobs: (people: number) => people * 6,
    perWorker: 10 * 250,
    demand: 'everyone has about 6 haircuts a year',
    supply: 'a hairdresser does about 10 cuts a day for 250 working days',
  },
  dentists: {
    jobs: (people: number) => people * 1,
    perWorker: 15 * 220,
    demand: 'everyone has about 1 check-up a year',
    supply: 'a dentist sees about 15 patients a day for 220 working days',
  },
  'driving instructors': {
    jobs: (people: number) => (people / 80) * 40,
    perWorker: 6 * 250,
    demand: 'about 1 person in 80 learns to drive each year and takes about 40 lessons',
    supply: 'an instructor gives about 6 lessons a day for 250 working days',
  },
  plumbers: {
    jobs: (people: number) => people / HOUSEHOLD,
    perWorker: 3 * 230,
    demand: 'every household calls out a plumber about once a year',
    supply: 'a plumber does about 3 call-outs a day for 230 working days',
  },
  'wedding photographers': {
    jobs: (people: number) => people / 250,
    perWorker: 50,
    demand: 'there is about 1 wedding a year for every 250 people',
    supply: 'a photographer covers about 50 weddings a year',
  },
} as const
export type Trade = keyof typeof TRADES

/** how many of a trade a city can keep busy, yearly demand divided by what one person can do */
function tradeCount(trade: Trade, millions: number): Item {
  const t = TRADES[trade]
  const jobs = t.jobs(millions * 1e6)
  const answer = jobs / t.perWorker
  return {
    text: `A city has ${millions} million people. About how many ${trade} can it keep in full-time work?`,
    answer,
    within: 4,
    show: `about ${big(answer)}`,
    steps: [
      `Size the demand. Assume ${t.demand}: about ${big(jobs)} jobs a year`,
      `Size one worker. Assume ${t.supply}: ${plain(t.perWorker)} jobs a year`,
      `Divide: ${big(jobs)} ÷ ${plain(t.perWorker)} ≈ ${big(answer)}. Your assumptions will differ, so ${band(4).toLowerCase()}`,
    ],
  }
}

export const SPENDS = {
  haircuts: { perPerson: 6 * 20, assume: 'about 6 haircuts a year at about £20 each' },
  'cinema tickets': { perPerson: 2 * 10, assume: 'about 2 cinema trips a year at about £10 a ticket' },
  'coffee bought out': { perPerson: (365 / 3) * 3, assume: 'about 1 person in 3 buys a £3 coffee each day' },
  'takeaway meals': { perPerson: 52 * 15, assume: 'about 1 takeaway a week at about £15' },
  'phone contracts': { perPerson: 12 * 20, assume: 'about £20 a month each' },
  'gym memberships': { perPerson: (12 * 30) / 6, assume: 'about 1 person in 6 pays about £30 a month' },
} as const
export type Spend = keyof typeof SPENDS

/** yearly spend of a city on one thing, in pounds */
function citySpend(what: Spend, millions: number): Item {
  const sp = SPENDS[what]
  const answer = millions * 1e6 * sp.perPerson
  return {
    text: `A city has ${millions} million people. About how much, in pounds, does it spend on ${what} in a year?`,
    answer,
    within: 4,
    show: `about £${big(answer)}`,
    steps: [
      `Work per person first. Assume ${sp.assume}: about £${plain(Math.round(sp.perPerson))} a year each`,
      `Multiply by the people: ${millions} million × £${plain(Math.round(sp.perPerson))}`,
      `About £${big(answer)}. Your assumptions will differ, so ${band(4).toLowerCase()}`,
    ],
  }
}

/** ball diameters in cm, as round figures */
export const BALLS = { marbles: 1.5, 'ping-pong balls': 4, 'golf balls': 4.3, 'tennis balls': 6.7, footballs: 22 } as const
export type Ball = keyof typeof BALLS

/** balls in a box, boxing each ball in a cube of its own width */
function packBalls(ball: Ball, l: number, w: number, h: number, where: string): Item {
  const d = BALLS[ball]
  const volume = l * w * h * 1e6
  const cube = d ** 3
  const answer = volume / cube
  return {
    text: `About how many ${ball} fit in ${where} measuring ${l} m × ${w} m × ${h} m?`,
    answer,
    within: 3,
    show: `about ${big(answer)}`,
    steps: [
      `Space: ${l} × ${w} × ${h} = ${plain(sig(l * w * h, 3))} m³, and a cubic metre is a million cm³`,
      `One ball: assume it is about ${d} cm across and give it a cube of that width, about ${Math.round(cube)} cm³`,
      `${big(volume)} cm³ ÷ ${Math.round(cube)} cm³ ≈ ${big(answer)}. Real packing fits about a fifth more, and ${band(3).toLowerCase()}`,
    ],
  }
}

/** pure builders, exported for tests */
export const build = {
  stackOf,
  roundProduct,
  powersProduct,
  powersQuotient,
  perYear,
  fillRoom,
  cityYear,
  lifetime,
  travel,
  paperStack,
  tradeCount,
  citySpend,
  packBalls,
}

/* ------------------------------- random parameters ------------------------------- */

const EDGE = [1, 2, 8, 9] // last digits that round to the nearest ten with little error
const DIVISIBLE: [number, number][] = [
  [8, 2],
  [8, 4],
  [6, 2],
  [6, 3],
  [9, 3],
  [4, 2],
]
const MACHINES = ['A machine stamps a part', 'A tap drips', 'A sensor takes a reading', 'A printer feeds a sheet']
const HABITS = ['sends a message', 'opens a door', 'makes a hot drink', 'climbs a flight of stairs']
const HEIGHTS: [number, string][] = [
  [1, 'a kitchen table'],
  [2, 'a door'],
  [5, 'a giraffe'],
  [30, 'a ten-storey building'],
  [96, 'the Elizabeth Tower, home of Big Ben'],
  [300, 'a 300 m tower'],
  [330, 'the Eiffel Tower'],
  [1345, 'Ben Nevis'],
  [8849, 'Mount Everest'],
  [10_000, 'the cruising height of an airliner'],
]
const SPACES: [number, number, number, string][] = [
  [1, 1, 0.5, 'a car boot'],
  [2, 1.5, 2.5, 'a lift'],
  [3, 2, 2, 'a van’s load space'],
  [5, 4, 3, 'a room'],
  [10, 8, 3, 'a classroom'],
  [12, 2.5, 2.5, 'a shipping container'],
  [50, 25, 2, 'a swimming pool'],
]
const MILLIONS = [1, 2, 3, 4, 5, 8, 10]

const METHODS: Method[] = [
  {
    id: 'fe-round',
    zone: 'easy',
    title: 'Round, then multiply',
    idea: 'One figure each is enough. Round both numbers, multiply the fronts, count the zeros.',
    make: () => roundProduct(ri(2, 9) * 10 + pick(EDGE), (ri(2, 9) * 10 + pick(EDGE)) * 100),
  },
  {
    id: 'fe-powers',
    zone: 'easy',
    title: 'Multiply with powers of ten',
    idea: 'Big numbers are a front digit and a power. Multiply the fronts and add the powers.',
    make: () => powersProduct(ri(2, 9), ri(2, 6), ri(2, 9), ri(2, 6)),
  },
  {
    id: 'fe-divide',
    zone: 'easy',
    title: 'Divide with powers of ten',
    idea: 'Division is the same move backwards. Divide the fronts and subtract the powers.',
    make: () => {
      const [a, b] = pick(DIVISIBLE)
      const n = ri(2, 5)
      return powersQuotient(a, n + ri(1, 5), b, n)
    },
  },

  {
    id: 'fe-year',
    zone: 'medium',
    title: 'How much in a year',
    idea: 'Remember that a year is about 3 × 10⁷ seconds. Most rate questions are that fact times a rate.',
    make: () => perYear(pick(MACHINES), ri(2, 9), pick(['second', 'minute', 'hour'] as const)),
  },
  {
    id: 'fe-volume',
    zone: 'medium',
    title: 'Units in three dimensions',
    idea: 'A length conversion gets cubed in a volume. 100 cm in a metre means a million cm³ in a cubic metre.',
    make: () => fillRoom(ri(3, 8), ri(2, 5), ri(2, 4), pick([10, 20, 25, 50])),
  },
  {
    id: 'fe-city',
    zone: 'medium',
    title: 'One person, then everyone',
    idea: 'Work out the number for one person, then multiply by the people and by the days.',
    make: () => cityYear(pick([0.5, 2, 3, 5, 8]), ri(1, 5), pick(HABITS)),
  },

  {
    id: 'fe-life',
    zone: 'hard',
    title: 'A lifetime of something',
    idea: 'Nobody knows these numbers. Start from a rate you can feel, like a pulse, and scale it up.',
    make: () => lifetime(pick(Object.keys(BODY) as BodyKind[]), ri(1, 8) * 10),
  },
  {
    id: 'fe-travel',
    zone: 'hard',
    title: 'Distance over speed',
    idea: 'Put a round number on the distance and another on the speed. The answer is one division.',
    make: () => travel(pick(Object.keys(DISTANCES) as Distance[]), pick(Object.keys(SPEEDS) as Speed[])),
  },
  {
    id: 'fe-paper',
    zone: 'hard',
    title: 'From a ream to a mountain',
    idea: 'Find the size of one small thing from a pack of them you have held, then scale.',
    make: () => {
      const [m, of] = pick(HEIGHTS)
      return stackOf(pick(Object.keys(STACKS) as Stack[]), m, of)
    },
  },

  {
    id: 'fe-trade',
    zone: 'insane',
    title: 'How many can a city support',
    idea: 'The classic interview estimate. Size the yearly demand, size what one worker can do, and divide.',
    make: () => tradeCount(pick(Object.keys(TRADES) as Trade[]), pick(MILLIONS)),
  },
  {
    id: 'fe-spend',
    zone: 'insane',
    title: 'Size a market',
    idea: 'Market size is people × how often × price. Estimate each piece separately and say your assumptions.',
    make: () => citySpend(pick(Object.keys(SPENDS) as Spend[]), pick(MILLIONS)),
  },
  {
    id: 'fe-pack',
    zone: 'insane',
    title: 'How many fit inside',
    idea: 'Volume of the space over volume of one item. Boxing each ball in a cube keeps the sum easy.',
    make: () => {
      const [l, w, h, where] = pick(SPACES)
      return packBalls(pick(Object.keys(BALLS) as Ball[]), l, w, h, where)
    },
  },
]

export const FERMI: Course = {
  id: 'fermi',
  skill: 'math',
  entryHint: 'Type it any way: 2400000, 2.4m, 2.4 million or 2.4e6. Close counts.',
  zones: zones({
    easy: 'Rounding and powers of ten, the arithmetic every estimate runs on.',
    medium: 'Rates, units and scaling up, with the numbers given.',
    hard: 'Now you supply the numbers yourself, from things you already know.',
    insane: 'Interview estimates, where you size a market from your own assumptions.',
  }),
  methods: METHODS,
}

/** mixed round for timed practice with every lesson from Medium up, each dealt once before any repeats */
export function estimationRound(): () => Item {
  let queue: Method[] = []
  return () => {
    if (queue.length === 0) queue = shuffled(METHODS.filter((m) => m.zone !== 'easy'))
    return made(queue.pop()!)
  }
}
