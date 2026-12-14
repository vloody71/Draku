/**
 * 1v1 battle modes. A battle is a race against a bot on the clock: most right answers wins.
 * Quick maths answers register as you type. In the other modes you commit an answer: a wrong typed answer
 * moves you on without a point, and a wrong pick from a set of options costs a point, so clicking at random loses.
 *
 * Ratings follow the conventions of chess sites: the stakes are shown before the match, the first few
 * battles on a skill are provisional and move the rating faster, a win always gains and a loss always costs
 * at least one point, and resigning or leaving counts as a loss.
 */
import type { Course, Item, Zone } from './course'
import type { Bot } from './dragon'
import { FIGURES } from './figures'
import { nextProblem, type Difficulty } from './math'
import { MEMORY } from './memory'
import { deck } from './prep'
import { PROB } from './prob'
import { NUMBERS } from './sequences'
import { eloDelta, type Skill } from './store'

export interface Mode {
  id: string
  name: string
  skill: Skill
  seconds: number
  /** the bot's seconds per answer, as a multiple of its quick-maths pace, for each level */
  pace: Record<Difficulty, number>
  /** answers count the moment they are typed correctly, with no Enter and no penalty */
  auto?: boolean
  blurb: string
  hint?: string
  make: (level: Difficulty) => () => Item
}

const LEVEL_ZONE: Record<Difficulty, Zone> = { easy: 'easy', medium: 'medium', hard: 'hard' }
const fromCourse = (c: Course) => (level: Difficulty) => deck(c.methods.filter((m) => m.zone === LEVEL_ZONE[level]))

export const MODES: Mode[] = [
  {
    id: 'math',
    name: 'Quick maths',
    skill: 'math',
    seconds: 60,
    pace: { easy: 0.6, medium: 1, hard: 1.7 },
    auto: true,
    blurb: 'Mental arithmetic. An answer counts the moment you type it.',
    make: (level) => () => {
      const p = nextProblem(level)
      return { text: p.text, answer: p.answer, steps: [] }
    },
  },
  {
    id: 'sequences',
    name: 'Sequences',
    skill: 'patterns',
    seconds: 120,
    pace: { easy: 3, medium: 5, hard: 8 },
    blurb: 'Find the rule, type the next number, press Enter.',
    hint: NUMBERS.entryHint,
    make: fromCourse(NUMBERS),
  },
  {
    id: 'figures',
    name: 'Figures',
    skill: 'patterns',
    seconds: 120,
    pace: { easy: 2.5, medium: 4, hard: 6 },
    blurb: 'Pick the tile that completes the pattern.',
    make: fromCourse(FIGURES),
  },
  {
    id: 'prob',
    name: 'Probability',
    skill: 'prob',
    seconds: 180,
    pace: { easy: 4, medium: 7, hard: 11 },
    blurb: 'Type a fraction or a decimal and press Enter.',
    hint: PROB.entryHint,
    make: fromCourse(PROB),
  },
  {
    id: 'memory',
    name: 'Memory',
    skill: 'memory',
    seconds: 120,
    pace: { easy: 3.5, medium: 5, hard: 7 },
    blurb: 'Memorise, then answer. Hiding the material early saves you time.',
    make: fromCourse(MEMORY),
  },
]

/** Average seconds the bot takes per answer in this mode and level. */
export const botSeconds = (bot: Bot, mode: Mode, level: Difficulty) => bot.pace * mode.pace[level]

/** One wait before the bot's next answer: its average with human-looking jitter. `roll` is a number in [0, 1). */
export const botWait = (bot: Bot, mode: Mode, level: Difficulty, roll: number) => botSeconds(bot, mode, level) * (0.65 + roll * 0.7) * 1000

/** Answers the bot is expected to reach in one battle. */
export const botPar = (bot: Bot, mode: Mode, level: Difficulty) => mode.seconds / botSeconds(bot, mode, level)

/* ------------------------------- rating ------------------------------- */

/** Battles on a skill before its battle rating stops being provisional. */
export const PROVISIONAL = 5
/** How far one battle can move the rating: large while provisional, then steady. */
export const kFactor = (played: number) => (played < PROVISIONAL ? 40 : 20)

/** Rating change for a result. A win gains at least 1 and a loss costs at least 1, whatever the gap. */
export function battleDelta(me: number, them: number, score: number, played: number) {
  const d = eloDelta(me, them, score, kFactor(played))
  return score === 1 ? Math.max(1, d) : score === 0 ? Math.min(-1, d) : d
}

/** What is at stake against this opponent, shown before the match. */
export const stakes = (me: number, them: number, played: number) => ({
  win: battleDelta(me, them, 1, played),
  draw: battleDelta(me, them, 0.5, played),
  loss: battleDelta(me, them, 0, played),
})

/** Points after a wrong answer: a wrong pick from options costs one (never below zero), a wrong typed answer costs none. */
export const afterWrong = (points: number, item: Pick<Item, 'options' | 'choices'>) => (item.options || item.choices ? Math.max(0, points - 1) : points)

/** 1 for a win, 0.5 for a draw, 0 for a loss. */
export const outcome = (me: number, them: number) => (me > them ? 1 : me === them ? 0.5 : 0)
