/**
 * The mistake bank: questions answered wrongly or skipped, kept until the same kind of question has been
 * answered right twice, the second time at least a day after the first.
 * Kept under its own storage key, like the mock reports, because each entry holds a whole question.
 */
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
}

const KEY = 'draku:mistakes:v1'
export const MISTAKES_KEPT = 100
/** right answers in review that clear a mistake */
export const WINS_TO_CLEAR = 2
const DAY = 24 * 60 * 60 * 1000

export const isCleared = (m: Mistake) => m.wins >= WINS_TO_CLEAR
export const isDue = (m: Mistake, now: number) => !isCleared(m) && m.nextAt <= now
export const dueMistakes = (list: Mistake[], now: number) => list.filter((m) => isDue(m, now))

/** One open entry per kind of question: the method it came from, or the exact text when it has none. */
const sameKind = (m: Mistake, item: Item) => (item.from ? m.item.from === item.from : !m.item.from && m.item.text === item.text)

/** A new miss. Missing the same kind again restarts it rather than adding a second entry. */
export function withMiss(list: Mistake[], miss: Miss, now: number): Mistake[] {
  // a memory question with no method behind it cannot be asked again in any useful way
  if (miss.item.study && !miss.item.from) return list
  const fresh: Mistake = {
    id: `${now}-${Math.random().toString(36).slice(2, 8)}`,
    at: now,
    item: miss.item,
    given: miss.given,
    kind: miss.given === 'skipped' ? 'skipped' : 'wrong',
    wins: 0,
    nextAt: now,
  }
  const rest = list.filter((m) => isCleared(m) || !sameKind(m, miss.item))
  const open = [fresh, ...rest.filter((m) => !isCleared(m))]
  const cleared = rest.filter(isCleared)
  // open mistakes are kept ahead of cleared ones when the bank is full
  return [...open, ...cleared].slice(0, MISTAKES_KEPT)
}

/** The outcome of one review question. Right: one step closer, and it rests for a day. Wrong: back to the start. */
export function settled(list: Mistake[], id: string, right: boolean, now: number): Mistake[] {
  return list.map((m) => (m.id !== id ? m : right ? { ...m, wins: m.wins + 1, nextAt: now + DAY } : { ...m, wins: 0, at: now, nextAt: now }))
}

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
    /* storage full or blocked: the bank simply does not grow */
  }
}

export const addMistake = (miss: Miss) => saveMistakes(withMiss(loadMistakes(), miss, Date.now()))
