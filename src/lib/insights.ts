/** numbers for the Stats page, worked out from saved progress and kept pure so they can be tested with fixed dates */
import { findMethod } from './catalog'
import { LESSON_PASS, LESSON_SIZE, lessonDone, methodsIn, passedCount, type Course, type Item, type Method } from './course'
import { STAGES } from './dragon'
import { FERMI } from './fermi'
import { FIGURES } from './figures'
import { puzzleFrom } from './logic'
import { MEMORY } from './memory'
import { MATH } from './methods'
import { PROB } from './prob'
import { PUZZLES } from './puzzles'
import { NUMBERS } from './sequences'
import { isCleared, isDue, type Mistake } from './mistakes'
import { SKILLS, START_ELO, type HistoryItem, type Skill, type State } from './store'
import { TRICKS } from './tricks'

export const COURSES: { name: string; path: string; course: Course }[] = [
  { name: 'Quick maths', path: '/app/math', course: MATH },
  { name: 'Estimation', path: '/app/math?course=fermi', course: FERMI },
  { name: 'Probability', path: '/app/probability', course: PROB },
  { name: 'Patterns · Figures', path: '/app/patterns', course: FIGURES },
  { name: 'Patterns · Numbers', path: '/app/patterns?course=numbers', course: NUMBERS },
  { name: 'Memory', path: '/app/memory', course: MEMORY },
  { name: 'Olympiad tricks', path: '/app/tricks', course: TRICKS },
]

const pad = (n: number) => String(n).padStart(2, '0')
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/** a day key as a local date at noon, which keeps day arithmetic clear of daylight-saving shifts */
const dateOf = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}
const shift = (key: string, by: number) => {
  const d = dateOf(key)
  d.setDate(d.getDate() + by)
  return keyOf(d)
}

export interface DayCell {
  day: string
  /** sessions that day, null for days after today */
  n: number | null
}

/** the last `weeks` weeks as columns of seven days, Monday first, ending with the week that contains today */
export function calendar(days: Record<string, number>, today: string, weeks = 12): DayCell[][] {
  const monday = shift(today, -((dateOf(today).getDay() + 6) % 7))
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = shift(monday, (w - weeks + 1) * 7 + d)
      return { day, n: day > today ? null : (days[day] ?? 0) }
    }),
  )
}

/** shade step for a day's sessions, 0 none, 1 light, 2 medium, 3 strong */
export const heat = (n: number) => (n <= 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : 3)

export const activeDays = (days: Record<string, number>) => Object.values(days).filter((n) => n > 0).length

/** sessions in the `span` days ending today */
export function sessionsIn(days: Record<string, number>, today: string, span: number) {
  let total = 0
  for (let i = 0; i < span; i++) total += days[shift(today, -i)] ?? 0
  return total
}

/** "Tue 8 Dec" */
export function dayLabel(key: string) {
  const d = dateOf(key)
  return `${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getDay()]} ${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]}`
}

export interface ProgressRow {
  name: string
  path: string
  done: number
  total: number
  unit: string
}

/** lessons passed in each course, plus puzzles solved in Logic */
export function progressRows(s: Pick<State, 'lessons' | 'zoneTests' | 'solved'>): ProgressRow[] {
  const rows = COURSES.map((c) => ({ name: c.name, path: c.path, done: passedCount(c.course, s), total: c.course.methods.length, unit: 'lessons' }))
  rows.splice(3, 0, {
    name: 'Logic',
    path: '/app/logic',
    done: s.solved.filter((id) => PUZZLES.some((p) => p.id === id)).length,
    total: PUZZLES.length,
    unit: 'puzzles',
  })
  return rows
}

export interface LessonRow {
  method: Method
  course: string
  path: string
  best: number
  runs: number
}

/** every lesson that has been tried, weakest first */
export function triedLessons(s: Pick<State, 'lessons'>): LessonRow[] {
  return COURSES.flatMap((c) =>
    c.course.methods
      .filter((m) => s.lessons[m.id])
      .map((m) => ({ method: m, course: c.name, path: c.path, best: s.lessons[m.id].best, runs: s.lessons[m.id].runs })),
  ).sort((a, b) => a.best - b.best || b.runs - a.runs)
}

/** what to practise next, lessons tried but not passed yet or passed without a clean score */
export const toPractise = (s: Pick<State, 'lessons'>, n = 4) =>
  triedLessons(s)
    .filter((r) => r.best < LESSON_SIZE)
    .slice(0, n)
export const isPassed = (r: LessonRow) => r.best >= LESSON_PASS

export interface TrailStats {
  points: number[]
  first: number
  last: number
  peak: number
  low: number
  /** rating change across the tracked sessions */
  change: number
}

export function trailStats(points: number[] | undefined, current: number): TrailStats {
  const p = points && points.length ? points : [current]
  return { points: p, first: p[0], last: p[p.length - 1], peak: Math.max(...p), low: Math.min(...p), change: p[p.length - 1] - p[0] }
}

/* ------------------------------- ratings by subject ------------------------------- */

const HOUR = 60 * 60 * 1000
const WEEK = 7 * 24 * HOUR
/** the store keeps this many history items, newest first */
export const HISTORY_KEPT = 30

/** the skill a history item moved, items saved by older builds carry no skill but the logic, patterns and memory kinds still name theirs */
export function skillOfHistory(h: Pick<HistoryItem, 'skill' | 'kind'>): Skill | null {
  if (h.skill) return h.skill
  return h.kind === 'logic' || h.kind === 'patterns' || h.kind === 'memory' ? h.kind : null
}

export interface WeekChange {
  delta: number
  /** set when the history is full and its oldest item is less than a week old, as the change then only covers the time since */
  since: number | null
}

/** how far a skill's rating moved in the last seven days, added up from the saved history */
export function weekChange(history: HistoryItem[], skill: Skill, now: number): WeekChange {
  const from = now - WEEK
  const delta = history.filter((h) => h.t >= from && skillOfHistory(h) === skill).reduce((n, h) => n + h.delta, 0)
  const oldest = history.length ? Math.min(...history.map((h) => h.t)) : null
  return { delta, since: history.length >= HISTORY_KEPT && oldest !== null && oldest > from ? oldest : null }
}

/** the latest history items that moved a rating or were rated without moving it, leaving out notes such as a mock or a solved-puzzle marker */
export const ratingMoves = (history: HistoryItem[], n = 6) =>
  history.filter((h) => skillOfHistory(h) !== null && (h.delta !== 0 || (h.parts?.length ?? 0) > 0)).slice(0, n)

/** the ends of the distance-from-start scale on the rating cards, 800 sits a quarter of the way along */
export const SCALE_LO = 500
export const SCALE_HI = 1700
/** where a rating sits on that scale, 0 to 1 */
export const scaleAt = (rating: number) => Math.min(1, Math.max(0, (rating - SCALE_LO) / (SCALE_HI - SCALE_LO)))

/** "just now", "5 min ago", "3 h ago", "yesterday" or a date */
export function agoLabel(t: number, now: number) {
  const ms = now - t
  if (ms < 60_000) return 'just now'
  if (ms < HOUR) return `${Math.floor(ms / 60_000)} min ago`
  const day = keyOf(new Date(t))
  const today = keyOf(new Date(now))
  if (day === today) return `${Math.floor(ms / HOUR)} h ago`
  if (day === shift(today, -1)) return 'yesterday'
  return dayLabel(day)
}

/* ------------------------------- the mistake bank by subject ------------------------------- */

export interface ReviewSubject {
  /** null for a question whose kind is no longer in the app */
  skill: Skill | null
  /** the level a right answer is rated against, the zone's rating or the puzzle's */
  level: number
  title: string
}

/** which subject a saved question belongs to, how hard it is and what to call it */
export function subjectOf(item: Pick<Item, 'from' | 'text'>): ReviewSubject {
  const puzzle = puzzleFrom(item.from)
  if (puzzle) return { skill: 'logic', level: puzzle.rating, title: puzzle.title }
  const found = findMethod(item.from)
  if (found) {
    // the numerical-test kinds sit outside the courses, they count as quick maths at the zone they name
    const zone = (found.course ?? MATH).zones.find((z) => z.id === found.method.zone)
    return { skill: found.course?.skill ?? 'math', level: zone?.rating ?? START_ELO, title: found.method.title }
  }
  const text = item.text.replace(/\s+/g, ' ').trim()
  return { skill: null, level: START_ELO, title: text.length > 48 ? `${text.slice(0, 47)}…` : text }
}

export interface ReviewEntry {
  m: Mistake
  title: string
  due: boolean
}

export interface ReviewGroup {
  skill: Skill | null
  entries: ReviewEntry[]
  /** wrong answers ready now */
  due: number
  /** skipped questions ready now */
  skipped: number
  /** answered right once, back after a day */
  resting: number
}

/**
 * Open entries of the bank by subject, in the menu's order. What is ready comes first with repeated mistakes
 * ahead, then what is resting, soonest back first.
 */
export function reviewGroups(list: Mistake[], now: number): ReviewGroup[] {
  const groups = new Map<Skill | null, ReviewEntry[]>()
  for (const m of list) {
    if (isCleared(m)) continue
    const sub = subjectOf(m.item)
    const entries = groups.get(sub.skill) ?? []
    entries.push({ m, title: sub.title, due: isDue(m, now) })
    groups.set(sub.skill, entries)
  }
  const order: (Skill | null)[] = [...SKILLS.map((k) => k.id), null]
  return order
    .filter((k) => groups.has(k))
    .map((skill) => {
      const entries = groups
        .get(skill)!
        .sort((a, b) => Number(b.due) - Number(a.due) || (a.due ? (b.m.lapses ?? 1) - (a.m.lapses ?? 1) || a.m.at - b.m.at : a.m.nextAt - b.m.nextAt))
      return {
        skill,
        entries,
        due: entries.filter((e) => e.due && e.m.kind === 'wrong').length,
        skipped: entries.filter((e) => e.due && e.m.kind === 'skipped').length,
        resting: entries.filter((e) => !e.due).length,
      }
    })
}

/** "today 18:40", "tomorrow 09:05" or a date, for when a resting entry comes back */
export function backLabel(at: number, now: number) {
  const d = new Date(at)
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
  const day = keyOf(d)
  const today = keyOf(new Date(now))
  if (day <= today) return `today ${time}`
  if (day === shift(today, 1)) return `tomorrow ${time}`
  return dayLabel(day)
}

/* ------------------------------- badges ------------------------------- */

export interface Badge {
  id: string
  name: string
  /** how to earn it, said plainly */
  how: string
  earned: boolean
  /** progress toward a counted badge */
  have?: number
  need?: number
}

type BadgeState = Pick<State, 'lessons' | 'zoneTests' | 'solved' | 'wins' | 'mocks' | 'bestStreak' | 'practised' | 'trail' | 'peak' | 'elo' | 'days'>

const counted = (id: string, name: string, how: string, have: number, need: number): Badge => ({
  id,
  name,
  how,
  earned: have >= need,
  have: Math.min(have, need),
  need,
})

/** badges worked out from saved progress, so they need no storage of their own and come back by themselves after a reset */
export function badges(s: BadgeState): Badge[] {
  const passed = COURSES.reduce((n, c) => n + passedCount(c.course, s), 0)
  const clean = Object.values(s.lessons).some((l) => l.best >= LESSON_SIZE)
  const zone =
    s.zoneTests.length > 0 ||
    COURSES.some((c) =>
      c.course.zones.some((z) => {
        const ms = methodsIn(c.course, z.id)
        return ms.length > 0 && ms.every((m) => lessonDone(m.id, s))
      }),
    )
  const puzzles = s.solved.filter((id) => PUZZLES.some((p) => p.id === id)).length
  const subjects = SKILLS.filter((k) => (s.practised[k.id] ?? 0) > 0 || (s.trail[k.id]?.length ?? 0) > 1).length
  const best = Math.max(s.peak ?? 0, ...Object.values(s.elo))
  const [, hatchling, drake] = STAGES
  return [
    counted('lesson', 'First lesson', `Pass any lesson: ${LESSON_PASS} of ${LESSON_SIZE} right first time.`, passed, 1),
    counted('lessons10', 'Ten lessons', 'Pass ten lessons, in any course.', passed, 10),
    { id: 'clean', name: 'Clean sheet', how: `Get ${LESSON_SIZE} out of ${LESSON_SIZE} in a lesson.`, earned: clean },
    { id: 'zone', name: 'Zone cleared', how: 'Pass every lesson in a zone, or pass its test-out.', earned: zone },
    counted('puzzle', 'First puzzle', 'Solve a logic puzzle.', puzzles, 1),
    counted('battle', 'First win', 'Beat a bot in a battle.', s.wins, 1),
    counted('mock', 'First mock', 'Finish a mock assessment in Test prep.', Object.keys(s.mocks).length, 1),
    counted('streak7', 'Seven days running', 'Train seven days in a row.', s.bestStreak, 7),
    counted('all5', 'All five', 'Finish a session in every subject.', subjects, 5),
    { id: 'hatched', name: 'Hatched', how: `Get any rating to ${hatchling.from}.`, earned: best >= hatchling.from },
    { id: 'drake', name: 'Drake', how: `Get any rating to ${drake.from}.`, earned: best >= drake.from },
    counted('days30', 'Thirty days', 'Train on thirty different days.', activeDays(s.days), 30),
  ]
}
