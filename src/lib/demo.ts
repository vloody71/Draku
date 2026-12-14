/**
 * The self-playing match in the landing hero: the bots it plays and the questions it asks. Every question carries
 * its method and the working for that exact question, so the demo shows why the answer is right, not only who got
 * there first. The quick-maths questions come from the course's own methods; sequences and probability are written
 * out here, under the method names their courses use.
 */
import type { Course } from './course'
import { BOTS, type Bot } from './dragon'
import type { Difficulty } from './math'
import { MATH } from './methods'
import { PROB } from './prob'
import { NUMBERS } from './sequences'

export interface DemoQ {
  text: string
  /** a line of context above the question, e.g. "Two dice" */
  note?: string
  /** the answer as it is typed */
  answer: string
  /** the answer box simply fills the gap at the end, with no "=" in front of it */
  bare?: boolean
  /** the method's name, as its course calls it */
  method: string
  /** the method in one sentence, from its course; shown while the question is open */
  idea: string
  /** the working for this exact question, one short line per step, ending on the answer */
  steps: string[]
}

export interface DemoMatch {
  bot: Bot
  mode: string
  level: Difficulty
  make: (prev?: DemoQ) => DemoQ
}

/** Questions per demo match before the next bot and mode come in. */
export const PER_MATCH = 3
/** The card has room for this many working lines of this many characters; the tests hold every question to it. */
export const MAX_STEPS = 3
export const STEP_CHARS = 38
/** an idea sentence has the same three lines to itself before the working replaces it */
export const IDEA_CHARS = 100

const pick = <T,>(xs: readonly T[], not?: T): T => {
  const pool = xs.length > 1 && not !== undefined ? xs.filter((x) => x !== not) : xs
  return pool[Math.floor(Math.random() * pool.length)]
}

/** Course methods whose working fits the card: whole-number answers and two or three short lines. */
const QUICK: Record<Difficulty, string[]> = {
  easy: ['add-ltr', 'sub-up'],
  medium: ['diff-squares', 'double-halve'],
  hard: ['div-factors'],
}

export const quickPool = (level: Difficulty) => MATH.methods.filter((m) => QUICK[level].includes(m.id))

const maths = (level: Difficulty) => {
  const pool = quickPool(level)
  return (prev?: DemoQ): DemoQ => {
    for (let i = 0; ; i++) {
      const m = pick(pool, pool.find((p) => p.title === prev?.method))
      const it = m.make()
      if (i >= 5 || it.text !== prev?.text) return { text: it.text, answer: String(it.answer), method: m.title, idea: m.idea, steps: it.steps }
    }
  }
}

const fromList =
  (list: DemoQ[]) =>
  (prev?: DemoQ): DemoQ =>
    pick(list, prev && list.find((q) => q.text === prev.text && q.note === prev.note))

/** The idea of the course method with this name, so the demo says what the app says. Empty if it was renamed. */
const ideaIn = (course: Course, method: string) => course.methods.find((m) => m.title === method)?.idea ?? ''

const next = (text: string, answer: string, method: string, steps: string[]): DemoQ => ({
  text,
  answer,
  method,
  idea: ideaIn(NUMBERS, method),
  steps,
  note: 'Next number',
  bare: true,
})

const chance = (note: string, text: string, answer: string, method: string, steps: string[]): DemoQ => ({
  note,
  text,
  answer,
  method,
  idea: ideaIn(PROB, method),
  steps,
})

export const SEQUENCES: Record<Difficulty, DemoQ[]> = {
  easy: [
    next('4, 9, 14, 19,', '24', 'A constant step', ['Each step adds 5', '19 + 5 = 24']),
    next('50, 44, 38, 32,', '26', 'A constant step', ['Each step takes away 6', '32 − 6 = 26']),
    next('3, 6, 12, 24,', '48', 'A constant multiplier', ['Each number doubles', '24 × 2 = 48']),
    next('1, 4, 2, 5, 3,', '6', 'Two lists shuffled together', ['Odd places: 1, 2, 3', 'Even places: 4, 5, then 6']),
  ],
  medium: [
    next('2, 6, 12, 20,', '30', 'Gaps that grow', ['Gaps: 4, 6, 8, so next is 10', '20 + 10 = 30']),
    next('5, 7, 11, 17, 25,', '35', 'Gaps that grow', ['Gaps: 2, 4, 6, 8, so next is 10', '25 + 10 = 35']),
    next('1, 1, 2, 3, 5,', '8', 'Sum of the last two', ['Each is the sum of the two before', '3 + 5 = 8']),
  ],
  hard: [
    next('1, 8, 27, 64,', '125', 'Cubes in disguise', ['1³, 2³, 3³, 4³', '5³ = 125']),
    next('2, 3, 5, 9, 17,', '33', 'Gaps that multiply', ['Gaps: 1, 2, 4, 8, so next is 16', '17 + 16 = 33']),
    next('3, 4, 8, 17, 33,', '58', 'Gaps that grow', ['Gaps: 1, 4, 9, 16, the squares', 'Next gap is 25: 33 + 25 = 58']),
    next('1, 2, 6, 24,', '120', 'A multiplier that grows', ['× 2, then × 3, then × 4', '24 × 5 = 120']),
  ],
}

export const PROBABILITY: Record<Difficulty, DemoQ[]> = {
  easy: [
    chance('Two coin flips', 'P(two heads)', '1/4', 'And means multiply', ['Each flip is heads with 1/2', '1/2 × 1/2 = 1/4']),
    chance('One die', 'P(a 5 or a 6)', '1/3', 'Or means add', ['P(5) + P(6) = 1/6 + 1/6', '2/6 = 1/3']),
    chance('One card', 'P(a heart)', '1/4', 'Count what you want', ['13 hearts in 52 cards', '13/52 = 1/4']),
  ],
  medium: [
    chance('Two dice', 'P(sum = 7)', '1/6', 'Two dice, 36 outcomes', ['Six pairs add to 7: 1+6 to 6+1', '6/36 = 1/6']),
    chance('Three coin flips', 'P(at least one head)', '7/8', 'At least one: go backwards', ['P(no heads) = (1/2)³ = 1/8', '1 − 1/8 = 7/8']),
    chance('Two dice', 'P(a double)', '1/6', 'Two dice, 36 outcomes', ['Six doubles among 36 pairs', '6/36 = 1/6']),
    chance('Two dice', 'P(sum = 10)', '1/12', 'Two dice, 36 outcomes', ['4+6, 5+5 and 6+4: 3 pairs', '3/36 = 1/12']),
  ],
  hard: [
    chance('Two dice', 'P(at least one 6)', '11/36', 'At least one: go backwards', ['P(no 6) = 5/6 × 5/6 = 25/36', '1 − 25/36 = 11/36']),
    chance('Two cards', 'P(both aces)', '1/221', 'Drawing without replacement', ['First ace: 4/52', 'Second ace: 3/51', '4/52 × 3/51 = 1/221']),
    chance('Three dice', 'P(all different)', '5/9', 'And means multiply', ['Second die differs: 5/6', 'Third differs from both: 4/6', '5/6 × 4/6 = 5/9']),
  ],
}

const bot = (id: string) => BOTS.find((b) => b.id === id) ?? BOTS[0]

/** The lineup the demo cycles through: every bot in the app, on different modes and levels. */
export const MATCHES: DemoMatch[] = [
  { bot: bot('pyra'), mode: 'math', level: 'medium', make: maths('medium') },
  { bot: bot('cinder'), mode: 'sequences', level: 'easy', make: fromList(SEQUENCES.easy) },
  { bot: bot('obsidian'), mode: 'prob', level: 'medium', make: fromList(PROBABILITY.medium) },
  { bot: bot('ember'), mode: 'math', level: 'easy', make: maths('easy') },
  { bot: bot('vhalar'), mode: 'sequences', level: 'hard', make: fromList(SEQUENCES.hard) },
  { bot: bot('pyra'), mode: 'prob', level: 'hard', make: fromList(PROBABILITY.hard) },
  { bot: bot('cinder'), mode: 'math', level: 'hard', make: maths('hard') },
]
