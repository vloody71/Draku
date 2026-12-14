/** Numbers for the Stats page, derived from saved progress. Pure, so they can be tested with fixed dates. */
import { LESSON_PASS, LESSON_SIZE, passedCount, type Course, type Method } from './course'
import { FERMI } from './fermi'
import { FIGURES } from './figures'
import { MEMORY } from './memory'
import { MATH } from './methods'
import { PROB } from './prob'
import { PUZZLES } from './puzzles'
import { NUMBERS } from './sequences'
import type { State } from './store'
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
/** A day key as a local date at noon, which keeps day arithmetic clear of daylight-saving shifts. */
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
  /** sessions that day; null for days after today */
  n: number | null
}

/** The last `weeks` weeks as columns of seven days, Monday first, ending with the week that contains today. */
export function calendar(days: Record<string, number>, today: string, weeks = 12): DayCell[][] {
  const monday = shift(today, -((dateOf(today).getDay() + 6) % 7))
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = shift(monday, (w - weeks + 1) * 7 + d)
      return { day, n: day > today ? null : (days[day] ?? 0) }
    }),
  )
}

/** Shade step for a day's sessions: 0 none, 1 light, 2 medium, 3 strong. */
export const heat = (n: number) => (n <= 0 ? 0 : n === 1 ? 1 : n <= 3 ? 2 : 3)

export const activeDays = (days: Record<string, number>) => Object.values(days).filter((n) => n > 0).length

/** Sessions in the `span` days ending today. */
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

/** Lessons passed in each course, plus puzzles solved in Logic. */
export function progressRows(s: Pick<State, 'lessons' | 'zoneTests' | 'solved'>): ProgressRow[] {
  const rows = COURSES.map((c) => ({ name: c.name, path: c.path, done: passedCount(c.course, s), total: c.course.methods.length, unit: 'lessons' }))
  rows.splice(3, 0, { name: 'Logic', path: '/app/logic', done: s.solved.filter((id) => PUZZLES.some((p) => p.id === id)).length, total: PUZZLES.length, unit: 'puzzles' })
  return rows
}

export interface LessonRow {
  method: Method
  course: string
  path: string
  best: number
  runs: number
}

/** Every lesson that has been tried, weakest first. */
export function triedLessons(s: Pick<State, 'lessons'>): LessonRow[] {
  return COURSES.flatMap((c) =>
    c.course.methods.filter((m) => s.lessons[m.id]).map((m) => ({ method: m, course: c.name, path: c.path, best: s.lessons[m.id].best, runs: s.lessons[m.id].runs })),
  ).sort((a, b) => a.best - b.best || b.runs - a.runs)
}

/** Lessons tried but not yet passed, or passed without a clean score: what to practise next. */
export const toPractise = (s: Pick<State, 'lessons'>, n = 4) => triedLessons(s).filter((r) => r.best < LESSON_SIZE).slice(0, n)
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
