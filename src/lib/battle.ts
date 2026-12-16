/**
 * 1v1 battle modes. A battle is a race against a bot on the clock and the most right answers wins.
 * Quick maths answers register as you type. In the other modes you commit an answer. A wrong typed answer
 * moves you on without a point and a wrong pick from a set of options costs a point, so clicking at random loses.
 *
 * Ratings use Glicko-1 as chess sites do. The stakes are shown before the match, the rating carries a "?" while it
 * is still settling, a win always gains and a loss always costs at least one point, and resigning or leaving is a loss.
 */
import type { Course, Item, Zone } from './course'
import type { Bot } from './dragon'
import { FIGURES } from './figures'
import { nextProblem, type Difficulty } from './math'
import { MEMORY } from './memory'
import { deck } from './prep'
import { PROB } from './prob'
import { NUMBERS } from './sequences'
import type { Skill } from './store'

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

/** average seconds the bot takes per answer in this mode and level */
export const botSeconds = (bot: Bot, mode: Mode, level: Difficulty) => bot.pace * mode.pace[level]

/** one wait before the bot's next answer, its average with human-looking jitter, `roll` is a number in [0, 1) */
export const botWait = (bot: Bot, mode: Mode, level: Difficulty, roll: number) => botSeconds(bot, mode, level) * (0.65 + roll * 0.7) * 1000

/** answers the bot is expected to reach in one battle */
export const botPar = (bot: Bot, mode: Mode, level: Difficulty) => mode.seconds / botSeconds(bot, mode, level)

/* ------------------------------- rating ------------------------------- */

/**
 * Battle ratings use Glicko-1, the system chess sites such as Chess.com use. Each skill also keeps a rating
 * deviation (RD), how unsure the system still is. A high RD means bigger swings and every battle lowers it.
 * Chess sites start new players at RD 350, which moves a rating by a hundred points or more per game.
 * Here it starts at 60 and settles at 50, so a battle between equals is worth about 10 points at first
 * and about 7 once settled.
 */
export const RD_START = 60
export const RD_FLOOR = 50
/** bots have fixed, well-known ratings */
export const RD_BOT = 30
/** above this the rating is shown with a "?", as on chess sites */
export const RD_SETTLED = 55

const Q = Math.LN10 / 400
const g = (rd: number) => 1 / Math.sqrt(1 + (3 * Q * Q * rd * rd) / (Math.PI * Math.PI))

/** one Glicko-1 update against a single opponent, `score` is 1, 0.5 or 0 */
export function glicko(me: number, rd: number, them: number, score: number, themRd = RD_BOT) {
  const gj = g(themRd)
  const e = 1 / (1 + 10 ** ((-gj * (me - them)) / 400))
  const dInv = Q * Q * gj * gj * e * (1 - e)
  const variance = 1 / (1 / (rd * rd) + dInv)
  const raw = Math.round(Q * variance * gj * (score - e))
  // as on chess sites, a win always gains and a loss always costs at least one point
  const delta = score === 1 ? Math.max(1, raw) : score === 0 ? Math.min(-1, raw) : raw
  return { delta, rd: Math.max(RD_FLOOR, Math.sqrt(variance)) }
}

/** what is at stake against this opponent, shown before the match */
export const stakes = (me: number, them: number, rd: number) => ({
  win: glicko(me, rd, them, 1).delta,
  draw: glicko(me, rd, them, 0.5).delta,
  loss: glicko(me, rd, them, 0).delta,
})

/** points after a wrong answer, a wrong pick from options costs one (never below zero) and a wrong typed answer costs none */
export const afterWrong = (points: number, item: Pick<Item, 'options' | 'choices'>) => (item.options || item.choices ? Math.max(0, points - 1) : points)

/** 1 for a win, 0.5 for a draw, 0 for a loss */
export const outcome = (me: number, them: number) => (me > them ? 1 : me === them ? 0.5 : 0)
