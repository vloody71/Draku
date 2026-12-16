/**
 * What happened to each question in a finished session, and the review built from it: a mark per question
 * (quick, right, slow, fixed, missed), the accuracy, a few lines from Alden on the session and the moments worth
 * a second look. Pure, so the marks follow fixed rules and can be tested.
 */
import type { Item } from './course'
import { diagnose, diagnosisWords } from './slips'

export interface QuestionLog {
  item: Item
  /** the first answer given: typed text, the option picked or 'skipped' */
  given: string | number
  /** right at the first answer */
  right: boolean
  /** wrong answers before it was right or the session moved on */
  wrongs: number
  /** seconds from the question appearing to the first answer */
  seconds: number
  /** the steps were open before the first answer, on a guided question */
  peeked: boolean
  /** got right in the end without hints, an explanation or the solution */
  fixedAlone: boolean
}

export type Mark = 'quick' | 'clean' | 'slow' | 'guided' | 'fixed' | 'missed' | 'skipped'

export const MARKS: Record<Mark, { label: string; sign: string; tone: 'good' | 'ok' | 'bad' }> = {
  quick: { label: 'Quick', sign: '!!', tone: 'good' },
  clean: { label: 'Right', sign: '✓', tone: 'good' },
  slow: { label: 'Slow', sign: '?!', tone: 'ok' },
  guided: { label: 'With the steps', sign: '✓', tone: 'ok' },
  fixed: { label: 'Fixed', sign: '↻', tone: 'ok' },
  missed: { label: 'Missed', sign: '?', tone: 'bad' },
  skipped: { label: 'Skipped', sign: '–', tone: 'bad' },
}
export const MARK_ORDER: Mark[] = ['quick', 'clean', 'slow', 'guided', 'fixed', 'missed', 'skipped']

/** the usual time for one question, from the right first answers in the session when no target is given */
export function parOf(log: QuestionLog[], given?: number): number {
  if (given && given > 0) return given
  const times = log
    .filter((q) => q.right && !q.peeked)
    .map((q) => q.seconds)
    .sort((a, b) => a - b)
  return times.length ? Math.max(3, times[Math.floor(times.length / 2)]) : 10
}

/**
 * One question's mark. Right first time is quick when well under the usual time, slow when well over it.
 * A wrong first answer is fixed when the student got there alone, missed otherwise.
 */
export function markOf(q: QuestionLog, par: number): Mark {
  if (q.given === 'skipped') return 'skipped'
  if (q.right) {
    if (q.peeked) return 'guided'
    if (q.seconds <= par * 0.6) return 'quick'
    if (q.seconds > par * 1.6) return 'slow'
    return 'clean'
  }
  return q.fixedAlone ? 'fixed' : 'missed'
}

export interface Moment {
  /** position in the session, from 0 */
  at: number
  q: QuestionLog
  mark: Mark
  /** what the app's rules say went wrong, when one fits */
  slip: string | null
}

export interface SessionReview {
  marks: Mark[]
  counts: Partial<Record<Mark, number>>
  /** right first time, in per cent */
  accuracy: number
  par: number
  /** Alden on the session, two or three plain sentences */
  coach: string
  /** the questions worth a second look, misses first, at most three */
  moments: Moment[]
}

const secs = (n: number) => `${Math.round(n)}s`
const ordinal = (i: number) => `Question ${i + 1}`

export function reviewOf(log: QuestionLog[], parGiven?: number): SessionReview {
  const par = parOf(log, parGiven)
  const marks = log.map((q) => markOf(q, par))
  const counts: Partial<Record<Mark, number>> = {}
  for (const m of marks) counts[m] = (counts[m] ?? 0) + 1
  const right = log.filter((q) => q.right).length
  const accuracy = log.length ? Math.round((right / log.length) * 100) : 0

  const weight: Record<Mark, number> = { missed: 0, skipped: 1, fixed: 2, slow: 3, guided: 9, clean: 9, quick: 9 }
  const moments = log
    .map((q, at): Moment => ({ at, q, mark: marks[at], slip: null }))
    .filter((m) => weight[m.mark] < 9)
    .sort((a, b) => weight[a.mark] - weight[b.mark] || a.at - b.at)
    .slice(0, 3)
    .map((m) => {
      const d = m.mark === 'missed' || m.mark === 'fixed' ? diagnose(m.q.item, m.q.given) : null
      return { ...m, slip: d ? diagnosisWords(d) : null }
    })

  return { marks, counts, accuracy, par, coach: coachLine(log, marks, moments), moments }
}

/** two or three flat sentences: the score, the best moment, the one thing to look at */
function coachLine(log: QuestionLog[], marks: Mark[], moments: Moment[]): string {
  if (!log.length) return 'Nothing was answered, so there is nothing to review yet.'
  const right = log.filter((q) => q.right).length
  const lines = [`${right} of ${log.length} right first time.`]
  const quick = marks.filter((m) => m === 'quick').length
  const best = log
    .map((q, i) => ({ q, i }))
    .filter(({ i }) => marks[i] === 'quick' || marks[i] === 'clean')
    .sort((a, b) => a.q.seconds - b.q.seconds)[0]
  if (quick >= 2) lines.push(`${quick} of them came well under the usual time.`)
  else if (best) lines.push(`Your quickest was ${ordinal(best.i).toLowerCase()} in ${secs(best.q.seconds)}.`)
  const top = moments[0]
  if (!top) lines.push(right === log.length ? 'Nothing to fix in this one.' : '')
  else if (top.mark === 'missed') lines.push(`${ordinal(top.at)} is the one to look at.${top.slip ? ` ${top.slip}` : ''}`)
  else if (top.mark === 'skipped') lines.push(`${ordinal(top.at)} was skipped. Try it below.`)
  else if (top.mark === 'fixed') lines.push(`You fixed ${ordinal(top.at).toLowerCase()} on your own after a wrong first answer.`)
  else if (top.mark === 'slow') lines.push(`${ordinal(top.at)} took ${secs(top.q.seconds)}, the slowest. Go over its method before the next run.`)
  return lines.filter(Boolean).join(' ')
}
