/**
 * Finished mock assessments, kept in full so a report can be opened again later.
 * They get their own storage key because a report with every missed question is far bigger than the rest of
 * the save, and the main save is rewritten after every session.
 */
import type { Miss } from './course'

export interface SectionRecord {
  correct: number
  wrong: number
  seen: number
  seconds: number
  misses: Miss[]
}

export interface Attempt {
  id: string
  mockId: string
  /** when it was finished, ms since epoch */
  at: number
  score: number
  sections: SectionRecord[]
}

const KEY = 'draku:mocks:v1'
/** sittings kept for each mock, newest first */
export const ATTEMPTS_KEPT = 10

export function clearAttempts() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* nothing to clear */
  }
}

export function loadAttempts(): Attempt[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Attempt[]
    return Array.isArray(list) ? list.filter((a) => a && Array.isArray(a.sections)) : []
  } catch {
    return []
  }
}

/** newest first, with only the last few of each mock */
export function withAttempt(list: Attempt[], next: Attempt): Attempt[] {
  const all = [next, ...list]
  return all.filter((a) => all.filter((b) => b.mockId === a.mockId).indexOf(a) < ATTEMPTS_KEPT)
}

export function saveAttempt(next: Attempt): Attempt[] {
  const list = withAttempt(loadAttempts(), next)
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* storage full or blocked, the report is still on screen for this sitting */
  }
  return list
}

/** the sitting of the same mock just before this one, for "compared with last time" */
export const previousAttempt = (list: Attempt[], a: Attempt) => list.filter((b) => b.mockId === a.mockId && b.at < a.at).sort((x, y) => y.at - x.at)[0]

/** skips are kept apart from wrong answers because tests with negative marking reward leaving a question */
export const isSkipped = (m: Miss) => m.given === 'skipped'
