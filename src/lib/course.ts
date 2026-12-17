/** shared code for a skill taught as a path, zones of lessons with one method per lesson */
import type { Skill } from './store'

export type Zone = 'easy' | 'medium' | 'hard' | 'insane'

export interface ZoneInfo {
  id: Zone
  name: string
  /** rating a lesson in this zone is played against */
  rating: number
  blurb: string
}

/** the four zones every course has, a course only supplies its own blurbs */
export function zones(blurbs: Record<Zone, string>): ZoneInfo[] {
  return [
    { id: 'easy', name: 'Easy', rating: 800, blurb: blurbs.easy },
    { id: 'medium', name: 'Medium', rating: 1050, blurb: blurbs.medium },
    { id: 'hard', name: 'Hard', rating: 1300, blurb: blurbs.hard },
    { id: 'insane', name: 'Insane', rating: 1550, blurb: blurbs.insane },
  ]
}

export type Shape = 'circle' | 'square' | 'triangle' | 'diamond' | 'arrow'
export type Fill = 'solid' | 'line' | 'half'

/** one picture in a figure question, either a few copies of a shape or a small board of dots, as plain data drawn by FigureView */
export type Tile =
  | { kind: 'shape'; shape: Shape; n: number; /** degrees clockwise from pointing up */ rot: number; fill: Fill }
  | { kind: 'dots'; side: number; /** lit cells, row by row from the top left, sorted */ on: number[] }

/** tiles laid out in rows of `cols`, the null tile is the gap to fill */
export interface Figure {
  cols: number
  tiles: (Tile | null)[]
}

/** something to memorise before the question appears, shown for a few seconds and then hidden */
export interface Study {
  seconds: number
  /** digits: one spaced number, list: one entry per line, story: sentences read as a paragraph, board: a dot tile */
  style: 'digits' | 'list' | 'story' | 'board'
  lines?: string[]
  tile?: Tile
}

/** a question answered wrongly in a test, with what was given (the typed text or the index of the option picked) */
export interface Miss {
  item: Item
  given: string | number
}

export interface Item {
  text: string
  /** the number to type or, for a picture question, the index of the right option */
  answer: number
  /** the method applied to this exact problem, one line per step */
  steps: string[]
  /** how the answer is written out, when the bare number is not the natural form (e.g. "5/36 ≈ 0.139") */
  show?: string
  /** accepted distance from the answer, exact unless set */
  tol?: number
  /** for a picture question, the figure with its gap and the tiles to choose from */
  figure?: Figure
  options?: Tile[]
  /** for an estimate, right when within this factor of `answer` either way, e.g. 3 accepts a third to three times */
  within?: number
  /** for worded multiple choice, `answer` is the index of the right one */
  choices?: string[]
  /** for a memory question, shown first and hidden before `text` is asked */
  study?: Study
  /** wrong answers that known slips lead to on these exact numbers, see slips.ts */
  traps?: { value: number; say: string }[]
  /** id of the method that made it, so a missed question can come back as a fresh one of the same kind */
  from?: string
}

export interface Method {
  id: string
  zone: Zone
  title: string
  /** what the trick is, in one sentence */
  idea: string
  make: () => Item
}

export interface Course {
  /** key for saved progress when one skill has several courses, defaults to the skill */
  id?: string
  skill: Skill
  zones: ZoneInfo[]
  methods: Method[]
  /** shown under the answer box, e.g. which formats are accepted */
  entryHint?: string
}

/* ------------------------------- answers ------------------------------- */

const SCALE: Record<string, number> = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9, bn: 1e9, billion: 1e9, t: 1e12, tn: 1e12, trillion: 1e12 }

/**
 * Reads "37.5", "-2", a fraction such as "5/36", and large numbers the way people write them
 * ("2,400,000", "3e8", "40k", "2.4m", "8 billion"). Null when it is not a number yet.
 */
export function parseAnswer(raw: string): number | null {
  const t = raw.trim().toLowerCase()
  // "2,400,000" groups thousands, any other comma is a decimal comma ("0,5", "2,4m")
  const s = /^-?\d{1,3}(,\d{3})+(?!\d)/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.')
  if (s === '') return null
  const scaled = s.match(/^(-?\d+(?:\.\d+)?)\s*(k|thousand|m|million|b|bn|billion|t|tn|trillion)$/)
  if (scaled) return Number(scaled[1]) * SCALE[scaled[2]]
  if (/[a-df-z\s]/.test(s)) return null
  const frac = s.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/)
  if (frac) return Number(frac[2]) === 0 ? null : Number(frac[1]) / Number(frac[2])
  const n = Number(s)
  return Number.isNaN(n) ? null : n
}

export const isRight = (raw: string, item: Item) => {
  const n = parseAnswer(raw)
  if (n === null) return false
  if (item.within) return n > 0 && n >= item.answer / item.within && n <= item.answer * item.within
  // the small allowance keeps a correctly rounded answer (0.88 for 0.875) from failing on floating-point error
  return Math.abs(n - item.answer) <= (item.tol ?? 1e-6) + 1e-9
}

/** a question from a method, marked with where it came from */
export const made = (m: Method): Item => ({ ...m.make(), from: m.id })

/** two items with the same key ask the same question */
export const itemKey = (it: Item) => JSON.stringify([it.text, it.figure, it.study, it.choices])

/**
 * A fresh item that has not been asked yet in this set. When the generator runs out of new
 * questions it settles for one that at least differs from the last, so a small pool repeats
 * as late as possible but never back to back.
 */
export function nextItem(make: () => Item, asked?: Item | Item[]): Item {
  const before = asked === undefined ? [] : Array.isArray(asked) ? asked : [asked]
  if (before.length === 0) return make()
  const seen = new Set(before.map(itemKey))
  const last = itemKey(before[before.length - 1])
  let fallback: Item | undefined
  for (let i = 0; i < 40; i++) {
    const it = make()
    const key = itemKey(it)
    if (!seen.has(key)) return it
    if (!fallback && key !== last) fallback = it
  }
  return fallback ?? make()
}

/* ------------------------------- progress ------------------------------- */

export const LESSON_SIZE = 10
/** first-try answers needed out of LESSON_SIZE to pass a lesson */
export const LESSON_PASS = 7
export const TEST_SIZE = 12
export const TEST_PASS = 10

export interface LessonStat {
  runs: number
  /** best first-try score out of LESSON_SIZE */
  best: number
  /** fastest passing run, in seconds */
  bestTime: number | null
  /** the bonus round was won, which is the lesson's gold star */
  bonus?: boolean
}

/** the bonus round, open once a lesson is passed: the lesson's questions against the clock with no help, BONUS_PASS to win */
export const BONUS_PASS = 9

/**
 * Stars on a lesson, like levels in a language app: one for passing, two for a perfect run, and the third, gold,
 * for winning the bonus round.
 */
export function starsOf(stat: LessonStat | undefined): 0 | 1 | 2 | 3 {
  if (!stat || stat.best < LESSON_PASS) return 0
  if (stat.bonus) return 3
  return stat.best >= LESSON_SIZE ? 2 : 1
}

export interface Progress {
  /** keyed by method id, ids are unique across courses */
  lessons: Record<string, LessonStat>
  /** zones cleared by their test-out, as "<skill>:<zone>" */
  zoneTests: string[]
}

export const zoneKey = (c: Course, zone: Zone) => `${c.id ?? c.skill}:${zone}`
export const methodsIn = (c: Course, zone: Zone) => c.methods.filter((m) => m.zone === zone)
export const zoneInfo = (c: Course, zone: Zone) => c.zones.find((z) => z.id === zone)!

/** mixed questions from one zone, for its test-out */
export function zoneItem(c: Course, zone: Zone): Item {
  const list = methodsIn(c, zone)
  return made(list[Math.floor(Math.random() * list.length)])
}

export const lessonDone = (id: string, p: Progress) => (p.lessons[id]?.best ?? 0) >= LESSON_PASS

export const zoneCleared = (c: Course, zone: Zone, p: Progress) =>
  p.zoneTests.includes(zoneKey(c, zone)) || methodsIn(c, zone).every((m) => lessonDone(m.id, p))

/** a zone opens once the one before it is cleared, by lessons or by its test, and stays open once a lesson in it is passed, so a lesson added to an earlier zone locks nobody out */
export function zoneOpen(c: Course, zone: Zone, p: Progress) {
  const i = c.zones.findIndex((z) => z.id === zone)
  return i === 0 || zoneCleared(c, c.zones[i - 1].id, p) || methodsIn(c, zone).some((m) => lessonDone(m.id, p))
}

export type LessonState = 'done' | 'open' | 'locked'

export function lessonState(c: Course, m: Method, p: Progress): LessonState {
  if (lessonDone(m.id, p)) return 'done'
  if (!zoneOpen(c, m.zone, p)) return 'locked'
  if (p.zoneTests.includes(zoneKey(c, m.zone))) return 'open'
  const zone = methodsIn(c, m.zone)
  const i = zone.indexOf(m)
  return i === 0 || lessonDone(zone[i - 1].id, p) ? 'open' : 'locked'
}

/**
 * The lesson the path points at, the first one that is open and not yet passed. A zone skipped by its test or a
 * starting level stays open to visit, but the path starts after it.
 */
export function currentLesson(c: Course, p: Progress) {
  const open = c.methods.filter((m) => lessonState(c, m, p) === 'open')
  return open.find((m) => !p.zoneTests.includes(zoneKey(c, m.zone))) ?? open[0]
}

export const passedCount = (c: Course, p: Progress) => c.methods.filter((m) => lessonDone(m.id, p)).length
