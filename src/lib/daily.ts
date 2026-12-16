/**
 * Daily set with a few questions in each of the five skills, the same for every player on a given day.
 *
 * There is no server. Every question comes from the app's own generators, fed by a random stream seeded with the
 * UTC date (see rng.ts), so every device running this build makes the same set, and a new one starts at 00:00 UTC.
 */
import { made, zoneInfo, type Course, type Item, type Zone } from './course'
import { FIGURES } from './figures'
import { puzzleFrom } from './logic'
import { MEMORY } from './memory'
import { MATH } from './methods'
import { PROB } from './prob'
import { PUZZLES, type Puzzle } from './puzzles'
import { seeded, withRandom } from './rng'
import { NUMBERS } from './sequences'
import { dailyItems, type DailyAnswer, type DailyId, type Skill, type State } from './store'

/** where a part's questions come from, one course and the zone of each question in order */
interface Source {
  course: Course
  zones: Zone[]
}

interface PartSpec {
  id: DailyId
  name: string
  /** what the part asks, in a few words */
  blurb: string
  /** shown under the answer box */
  hint?: string
  /** the logic part is the day's puzzle instead */
  from?: Source[]
}

const SPECS: PartSpec[] = [
  { id: 'math', name: 'Quick maths', blurb: 'Five sums, from easy to hard.', from: [{ course: MATH, zones: ['easy', 'easy', 'medium', 'medium', 'hard'] }] },
  {
    id: 'prob',
    name: 'Probability',
    blurb: 'Three questions, each harder than the last.',
    hint: PROB.entryHint,
    from: [{ course: PROB, zones: ['easy', 'medium', 'hard'] }],
  },
  { id: 'logic', name: 'Logic', blurb: `One rated puzzle. Each of the ${PUZZLES.length} comes up once every ${PUZZLES.length} days.` },
  {
    id: 'patterns',
    name: 'Patterns',
    blurb: 'Two number sequences, then two figures.',
    from: [
      { course: NUMBERS, zones: ['medium', 'hard'] },
      { course: FIGURES, zones: ['easy', 'medium'] },
    ],
  },
  {
    id: 'memory',
    name: 'Memory',
    blurb: 'Three things to remember, an easy one first and a hard one last.',
    from: [{ course: MEMORY, zones: ['easy', 'medium', 'hard'] }],
  },
]

/** what each part holds without making the questions, for pages that only describe the set */
export const DAILY_PARTS: { id: DailyId; name: string; count: number }[] = SPECS.map((s) => ({
  id: s.id,
  name: s.name,
  count: s.from ? s.from.reduce((n, src) => n + src.zones.length, 0) : 1,
}))

export interface DailyPart {
  id: DailyId
  skill: Skill
  name: string
  blurb: string
  hint?: string
  /** the questions in order, empty for the logic part */
  items: Item[]
  /** the logic part's puzzle */
  puzzle?: Puzzle
  /** questions in the part */
  count: number
  /** how hard the part is on the rating scale, the average of its questions' zones or the puzzle's rating */
  level: number
}

export interface DailySet {
  /** the UTC day, YYYY-MM-DD */
  day: string
  parts: DailyPart[]
}

const DAY_MS = 86_400_000
/** days since 1 January 1970 for a YYYY-MM-DD day */
export const dayNumber = (day: string) => Math.round(Date.parse(`${day}T00:00:00Z`) / DAY_MS)

/** the puzzles in one cycle's order, a seeded shuffle so each puzzle comes up once per cycle of PUZZLES.length days */
function cycleOrder(cycle: number): Puzzle[] {
  const rnd = seeded(`puzzles/${cycle}`)
  const order = [...PUZZLES]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

/** the day's logic puzzle, no puzzle runs two days as a cycle never opens on the one the cycle before closed on */
export function dailyPuzzle(day: string): Puzzle {
  const n = dayNumber(day)
  const len = PUZZLES.length
  const cycle = Math.floor(n / len)
  const order = cycleOrder(cycle)
  const last = cycleOrder(cycle - 1)[len - 1]
  if (order[0] === last) [order[0], order[1]] = [order[1], order[0]]
  return order[n - cycle * len]
}

/** a part's questions, from distinct methods for the zones asked, each made from its own seeded stream */
function questions(day: string, spec: PartSpec): { items: Item[]; level: number } {
  const pickFrom = seeded(`${day}/${spec.id}`)
  const items: Item[] = []
  const levels: number[] = []
  for (const src of spec.from ?? []) {
    const used = new Set<string>()
    for (const zone of src.zones) {
      const pool = src.course.methods.filter((m) => m.zone === zone && !used.has(m.id))
      const method = pool[Math.floor(pickFrom() * pool.length)]
      used.add(method.id)
      // one stream per question, so a change to one generator cannot shift the questions after it
      items.push(withRandom(seeded(`${day}/${spec.id}/${items.length}`), () => made(method)))
      levels.push(zoneInfo(src.course, zone).rating)
    }
  }
  return { items, level: Math.round(levels.reduce((a, b) => a + b, 0) / Math.max(1, levels.length)) }
}

/** the set for a UTC day, the same day always gives the same set */
export function dailySet(day: string): DailySet {
  return {
    day,
    parts: SPECS.map((spec) => {
      const base = { id: spec.id, skill: spec.id, name: spec.name, blurb: spec.blurb, hint: spec.hint }
      if (!spec.from) {
        const puzzle = dailyPuzzle(day)
        return { ...base, items: [], puzzle, count: 1, level: puzzle.rating }
      }
      const { items, level } = questions(day, spec)
      return { ...base, items, count: items.length, level }
    }),
  }
}

/** the set as this player is playing it, a part already started keeps the questions it was started with */
export function playedSet(day: string, s: Pick<State, 'daily'>): DailySet {
  const set = dailySet(day)
  return {
    ...set,
    parts: set.parts.map((p) => {
      const items = dailyItems(s, p.id, day)
      if (!items?.length) return p
      if (!p.puzzle) return { ...p, items, count: items.length }
      const puzzle = puzzleFrom(items[0].from) ?? p.puzzle
      return { ...p, puzzle, level: puzzle.rating }
    }),
  }
}

/** right answers among those given */
export const rightCount = (answers: DailyAnswer[]) => answers.filter((a) => a.right).length

/** the next part to play after `from` (or from the start), the first one not finished, going round */
export function nextPart(set: DailySet, done: DailyId[], from?: DailyId): DailyPart | undefined {
  const at = from ? set.parts.findIndex((p) => p.id === from) : -1
  for (let k = 1; k <= set.parts.length; k++) {
    const p = set.parts[(at + k) % set.parts.length]
    if (!done.includes(p.id)) return p
  }
  return undefined
}
