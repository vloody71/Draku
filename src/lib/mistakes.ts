/**
 * Mistake bank. Questions answered wrongly, and separately questions skipped, stay until the same kind of
 * question has been answered right. A wrong answer needs two right answers, the second at least a day after
 * the first. A skipped question was never got wrong, so one right answer clears it.
 * Kept under its own storage key, like the mock reports, because each entry holds a whole question.
 */
import { useSyncExternalStore } from 'react'
import type { Item, Miss } from './course'

export interface Mistake {
  id: string
  /** when it was last missed, ms since epoch */
  at: number
  item: Item
  given: string | number
  kind: 'wrong' | 'skipped'
  /** right answers in review since the last miss */
  wins: number
  /** not offered for review before this time */
  nextAt: number
  /** how many times this kind has been got wrong in all, missing on entries from older builds */
  lapses?: number
  /** earlier questions of this kind that were missed or skipped, newest first, missing on entries from older builds */
  past?: PastMiss[]
}

export interface PastMiss {
  at: number
  text: string
  given: string | number
}

const KEY = 'draku:mistakes:v1'
export const MISTAKES_KEPT = 100
/** right answers in review that clear a wrong answer */
export const WINS_TO_CLEAR = 2
/** how long a right answer rests */
export const DAY = 24 * 60 * 60 * 1000
/** earlier misses kept on one entry */
export const PAST_KEPT = 5

/** an entry's history with the question it holds now put on top, for when a new miss takes its place */
const pastOf = (m: Mistake): PastMiss[] => [{ at: m.at, text: m.item.text, given: m.given }, ...(m.past ?? [])].slice(0, PAST_KEPT)

export const winsNeeded = (m: Pick<Mistake, 'kind'>) => (m.kind === 'skipped' ? 1 : WINS_TO_CLEAR)
export const isCleared = (m: Mistake) => m.wins >= winsNeeded(m)
export const isDue = (m: Mistake, now: number) => !isCleared(m) && m.nextAt <= now
export const dueMistakes = (list: Mistake[], now: number) => list.filter((m) => isDue(m, now))
/** due entries of one kind, where "mistakes" in the app means only the wrong ones and never skips */
export const dueOf = (list: Mistake[], kind: Mistake['kind'], now: number) => list.filter((m) => m.kind === kind && isDue(m, now))

/** answered right once and resting, so not cleared and not due yet */
export const restingOf = (list: Mistake[], now: number) => list.filter((m) => !isCleared(m) && m.nextAt > now)
/** when the next resting entry is ready again, or null when nothing is resting */
export function nextBack(list: Mistake[], now: number): number | null {
  const rest = restingOf(list, now)
  return rest.length ? Math.min(...rest.map((m) => m.nextAt)) : null
}

/** one open entry per kind of question, matched by the method it came from or by the exact text when it has none */
const sameKind = (m: Mistake, item: Item) => (item.from ? m.item.from === item.from : !m.item.from && m.item.text === item.text)

/**
 * A new miss. Missing the same kind again restarts its open entry without adding a second one.
 * A skip never replaces an open wrong answer of the same kind, as the wrong answer is the stronger signal.
 */
export function withMiss(list: Mistake[], miss: Miss, now: number): Mistake[] {
  // a memory question with no method behind it cannot be asked again in any useful way
  if (miss.item.study && !miss.item.from) return list
  const kind = miss.given === 'skipped' ? 'skipped' : 'wrong'
  const before = list.find((m) => !isCleared(m) && sameKind(m, miss.item))
  if (kind === 'skipped' && before?.kind === 'wrong') return list
  const fresh: Mistake = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    at: now,
    item: miss.item,
    given: miss.given,
    kind,
    wins: 0,
    nextAt: now,
    lapses: (before?.lapses ?? (before?.kind === 'wrong' ? 1 : 0)) + (kind === 'wrong' ? 1 : 0),
    ...(before && { past: pastOf(before) }),
  }
  const rest = list.filter((m) => isCleared(m) || !sameKind(m, miss.item))
  const open = [fresh, ...rest.filter((m) => !isCleared(m))]
  // when the bank is full, wrong answers are kept ahead of skips, and both ahead of cleared entries
  const order = [...open.filter((m) => m.kind === 'wrong'), ...open.filter((m) => m.kind === 'skipped'), ...rest.filter(isCleared)].slice(0, MISTAKES_KEPT)
  // newest first, as before, among what survived
  return order.sort((a, b) => Number(isCleared(a)) - Number(isCleared(b)) || b.at - a.at)
}

/**
 * The outcome of one review question. A right answer moves it one step closer and it rests for a day.
 * A wrong one sends it back to the start, and from then on it is a mistake even if it began as a skip.
 * `miss` is the question just got wrong. It takes the place of the one saved before, so the entry always shows
 * the latest question with the answer given to it, and the earlier one moves into its history.
 */
export function settled(list: Mistake[], id: string, right: boolean, now: number, miss?: Miss): Mistake[] {
  return list.map((m) =>
    m.id !== id
      ? m
      : right
        ? { ...m, wins: m.wins + 1, nextAt: now + DAY }
        : {
            ...m,
            ...(miss && { item: miss.item, given: miss.given, past: pastOf(m) }),
            kind: 'wrong' as const,
            wins: 0,
            at: now,
            nextAt: now,
            lapses: (m.lapses ?? (m.kind === 'wrong' ? 1 : 0)) + 1,
          },
  )
}

/**
 * The order of a review sitting. Kinds missed more than once come first, then those already half cleared and
 * due again, then new ones, oldest first within each group.
 */
export function reviewQueue(due: Mistake[], size: number): Mistake[] {
  const rank = (m: Mistake) => ((m.lapses ?? 1) > 1 ? 0 : m.wins > 0 ? 1 : 2)
  return [...due].sort((a, b) => rank(a) - rank(b) || a.at - b.at).slice(0, size)
}

export interface Learning {
  /** kinds of question got wrong, whatever became of them */
  found: number
  /** of those, answered right in review since the last miss */
  corrected: number
  /** of those, answered right twice, a day apart */
  mastered: number
  /** wrong answers ready for review now */
  ready: number
}

/** what became of the mistakes still in the bank, each kind of question counted once and skips left out */
export function learningProgress(list: Mistake[], now: number): Learning {
  const kinds = new Map<string, Mistake>()
  for (const m of list) {
    if (m.kind !== 'wrong') continue
    const key = m.item.from ?? m.item.text
    const had = kinds.get(key)
    // a kind mastered once and missed again is open again
    if (!had || (isCleared(had) && !isCleared(m))) kinds.set(key, m)
  }
  const all = [...kinds.values()]
  return { found: all.length, corrected: all.filter((m) => m.wins > 0).length, mastered: all.filter(isCleared).length, ready: dueOf(list, 'wrong', now).length }
}

const subs = new Set<() => void>()
const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f))

/** wrong answers ready for review right now, kept up to date as the bank changes, for the menu badge */
export const useDueMistakes = () => useSyncExternalStore(subscribe, () => dueOf(loadMistakes(), 'wrong', Date.now()).length)

export function loadMistakes(): Mistake[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]') as Mistake[]
    return Array.isArray(list) ? list.filter((m) => m && m.item && typeof m.item.text === 'string') : []
  } catch {
    return []
  }
}

export function saveMistakes(list: Mistake[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list))
  } catch {
    /* storage full or blocked, so the bank does not grow */
  }
  subs.forEach((f) => f())
}

export const addMistake = (miss: Miss) => saveMistakes(withMiss(loadMistakes(), miss, Date.now()))

export function clearMistakes() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* nothing to clear */
  }
  subs.forEach((f) => f())
}
