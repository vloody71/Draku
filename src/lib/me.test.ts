import { describe, expect, it } from 'vitest'
import { FIRM_METHODS, MATH } from './methods'
import { FERMI } from './fermi'
import { FIGURES } from './figures'
import { puzzleItem } from './logic'
import { PROB } from './prob'
import { PUZZLES } from './puzzles'
import { made, type Item } from './course'
import { HISTORY_KEPT, agoLabel, backLabel, badges, ratingMoves, reviewGroups, scaleAt, skillOfHistory, subjectOf, weekChange } from './insights'
import { nextBack, restingOf, settled, withMiss, type Mistake } from './mistakes'
import { START_ELO, hydrate, type HistoryItem } from './store'

const HOUR = 3600_000
const DAY = 24 * HOUR
// a fixed local time, so day boundaries do not depend on when the tests run
const NOW = new Date(2026, 11, 14, 18, 0).getTime()

const h = (over: Partial<HistoryItem>): HistoryItem => ({ t: NOW, kind: 'lesson', label: 'x', delta: 0, ...over })

describe('ratings by subject', () => {
  it('knows the skill of a history item, from the skill or from older kinds', () => {
    expect(skillOfHistory(h({ skill: 'prob', kind: 'lesson' }))).toBe('prob')
    expect(skillOfHistory(h({ kind: 'memory' }))).toBe('memory')
    expect(skillOfHistory(h({ kind: 'logic' }))).toBe('logic')
    // a sprint saved before skills were recorded could be any subject
    expect(skillOfHistory(h({ kind: 'sprint' }))).toBeNull()
    expect(skillOfHistory(h({ kind: 'test' }))).toBeNull()
  })

  it('adds up one skill over the last seven days', () => {
    const history = [
      h({ t: NOW - HOUR, skill: 'math', delta: 12 }),
      h({ t: NOW - 2 * DAY, skill: 'math', delta: -4 }),
      h({ t: NOW - 3 * DAY, skill: 'prob', delta: 9 }),
      h({ t: NOW - 8 * DAY, skill: 'math', delta: 30 }),
    ]
    expect(weekChange(history, 'math', NOW)).toEqual({ delta: 8, since: null })
    expect(weekChange(history, 'prob', NOW)).toEqual({ delta: 9, since: null })
    expect(weekChange(history, 'logic', NOW)).toEqual({ delta: 0, since: null })
  })

  it('says when a full history does not reach back a whole week', () => {
    const full = Array.from({ length: HISTORY_KEPT }, (_, i) => h({ t: NOW - i * HOUR, skill: 'math', delta: 1 }))
    expect(weekChange(full, 'math', NOW)).toEqual({ delta: HISTORY_KEPT, since: NOW - (HISTORY_KEPT - 1) * HOUR })
    // full, but its oldest item is older than a week, so the window is covered
    const old = [...full.slice(0, -1), h({ t: NOW - 9 * DAY, skill: 'math', delta: 5 })]
    expect(weekChange(old, 'math', NOW).since).toBeNull()
  })

  it('lists rated sessions with their reasons and leaves out plain notes', () => {
    const history = [
      h({
        t: 5,
        skill: 'math',
        delta: 14,
        parts: [
          { label: 'Result against the level', value: 6 },
          { label: 'New method learned', value: 8 },
        ],
      }),
      h({ t: 4, kind: 'test', label: 'Mock', delta: 0 }),
      h({ t: 3, skill: 'logic', kind: 'logic', label: 'solved', delta: 0 }),
      h({ t: 2, skill: 'prob', delta: 0, parts: [{ label: 'Result against the level', value: 0 }] }),
      h({ t: 1, kind: 'battle', skill: 'patterns', delta: -6 }),
    ]
    expect(ratingMoves(history).map((x) => x.t)).toEqual([5, 2, 1])
    expect(ratingMoves(history, 2).map((x) => x.t)).toEqual([5, 2])
  })

  it('puts the 800 start a quarter of the way along the scale and clamps the ends', () => {
    expect(scaleAt(START_ELO)).toBeCloseTo(0.25)
    expect(scaleAt(1100)).toBeCloseTo(0.5)
    expect(scaleAt(100)).toBe(0)
    expect(scaleAt(2400)).toBe(1)
  })

  it('says how long ago something happened', () => {
    expect(agoLabel(NOW - 20_000, NOW)).toBe('just now')
    expect(agoLabel(NOW - 5 * 60_000, NOW)).toBe('5 min ago')
    expect(agoLabel(NOW - 3 * HOUR, NOW)).toBe('3 h ago')
    expect(agoLabel(NOW - 20 * HOUR, NOW)).toBe('yesterday')
    expect(agoLabel(new Date(2026, 11, 8, 9).getTime(), NOW)).toBe('Tue 8 Dec')
  })
})

describe('the mistake bank by subject', () => {
  it('finds the subject, level and name of a saved question', () => {
    const m = MATH.methods.find((x) => x.zone === 'medium')!
    expect(subjectOf(made(m))).toEqual({ skill: 'math', level: 1050, title: m.title })
    const easy = MATH.methods[0]
    expect(subjectOf(made(easy))).toMatchObject({ skill: 'math', level: 800 })
    // estimation shares the quick maths rating, figures belong to patterns
    expect(subjectOf(made(FERMI.methods[0])).skill).toBe('math')
    expect(subjectOf(made(FIGURES.methods[0])).skill).toBe('patterns')
    // the numerical-test kinds sit outside the courses
    const firm = FIRM_METHODS[0]
    expect(subjectOf({ ...firm.make(), from: firm.id })).toEqual({ skill: 'math', level: 1050, title: firm.title })
    // a logic puzzle is rated against the puzzle itself
    const p = PUZZLES[3]
    expect(subjectOf(puzzleItem(p))).toEqual({ skill: 'logic', level: p.rating, title: p.title })
  })

  it('falls back to the question text for a kind the app no longer has', () => {
    const long = 'What is   the answer to a question that was written a long time ago and is quite long?'
    const sub = subjectOf({ text: long, from: 'gone' })
    expect(sub.skill).toBeNull()
    expect(sub.level).toBe(START_ELO)
    expect(sub.title.length).toBeLessThanOrEqual(48)
    expect(sub.title).toMatch(/^What is the answer/)
  })

  const item = (from: string): Item => ({ text: from, answer: 1, steps: [], from })

  it('groups open entries by subject, ready ones first and repeats ahead', () => {
    const [a, b, c] = MATH.methods
    const p = PROB.methods[0].id
    let list: Mistake[] = []
    list = withMiss(list, { item: item(a.id), given: '1' }, NOW - 5 * HOUR)
    list = withMiss(list, { item: item(b.id), given: '1' }, NOW - 4 * HOUR)
    list = withMiss(list, { item: item(b.id), given: '2' }, NOW - 3 * HOUR) // b missed twice
    list = withMiss(list, { item: item(c.id), given: 'skipped' }, NOW - 2 * HOUR)
    list = withMiss(list, { item: item(p), given: '1' }, NOW - HOUR)
    // a answered right once, resting until tomorrow
    list = settled(list, list.find((m) => m.item.from === a.id)!.id, true, NOW - 30 * 60_000)
    // a cleared entry is not shown
    list = withMiss(list, { item: puzzleItem(PUZZLES[0]), given: 0 }, NOW - 50 * HOUR)
    const z = list.find((m) => m.item.from === puzzleItem(PUZZLES[0]).from)!
    list = list.map((m) => (m === z ? { ...m, wins: 2 } : m))

    const groups = reviewGroups(list, NOW)
    expect(groups.map((g) => g.skill)).toEqual(['math', 'prob'])
    const math = groups[0]
    expect(math.entries.map((e) => e.m.item.from)).toEqual([b.id, c.id, a.id])
    expect(math.entries.map((e) => e.due)).toEqual([true, true, false])
    expect(math).toMatchObject({ due: 1, skipped: 1, resting: 1 })
    expect(groups[1]).toMatchObject({ due: 1, skipped: 0, resting: 0 })
    expect(math.entries[0].title).toBe(b.title)
  })

  it('knows what is resting and when the first of it is back', () => {
    let list = withMiss([], { item: item('m1'), given: '1' }, NOW - DAY)
    list = withMiss(list, { item: item('m2'), given: '1' }, NOW - DAY)
    expect(restingOf(list, NOW)).toHaveLength(0)
    expect(nextBack(list, NOW)).toBeNull()
    list = settled(list, list[0].id, true, NOW - 2 * HOUR)
    list = settled(list, list[1].id, true, NOW - HOUR)
    expect(restingOf(list, NOW)).toHaveLength(2)
    expect(nextBack(list, NOW)).toBe(NOW - 2 * HOUR + DAY)
  })

  it('says when a resting entry is back', () => {
    expect(backLabel(new Date(2026, 11, 14, 21, 5).getTime(), NOW)).toBe('today 21:05')
    expect(backLabel(new Date(2026, 11, 15, 9, 30).getTime(), NOW)).toBe('tomorrow 09:30')
    expect(backLabel(new Date(2026, 11, 17, 9, 30).getTime(), NOW)).toBe('Thu 17 Dec')
  })
})

describe('badges', () => {
  it('a fresh start has none', () => {
    const list = badges(hydrate(null))
    expect(list.length).toBeGreaterThanOrEqual(10)
    expect(list.filter((b) => b.earned)).toEqual([])
    expect(new Set(list.map((b) => b.id)).size).toBe(list.length)
    // every badge says how to get it
    expect(list.every((b) => b.how.length > 10)).toBe(true)
  })

  it('come from saved progress', () => {
    const s = hydrate(null)
    const [a, b] = MATH.methods
    const got = (over: Partial<typeof s>) =>
      badges({ ...s, ...over })
        .filter((x) => x.earned)
        .map((x) => x.id)
    expect(got({ lessons: { [a.id]: { runs: 1, best: 7, bestTime: 50 } } })).toEqual(['lesson'])
    expect(got({ lessons: { [a.id]: { runs: 1, best: 10, bestTime: 50 }, [b.id]: { runs: 1, best: 6, bestTime: null } } })).toEqual(['lesson', 'clean'])
    expect(got({ zoneTests: ['math:easy'] })).toEqual(['zone'])
    expect(got({ solved: ['overtake'] })).toEqual(['puzzle'])
    expect(got({ solved: ['a-puzzle-that-was-removed'] })).toEqual([])
    expect(got({ wins: 1 })).toEqual(['battle'])
    expect(got({ mocks: { trading: 62 } })).toEqual(['mock'])
    expect(got({ bestStreak: 7 })).toEqual(['streak7'])
    expect(got({ practised: { math: 1, prob: 2, logic: 1, patterns: 1, memory: 3 } })).toEqual(['all5'])
    expect(got({ peak: 1100 })).toEqual(['hatched', 'drake'])
    expect(got({ elo: { ...s.elo, logic: 810 } })).toEqual(['hatched'])
  })

  it('count progress toward the counted ones, never past the goal', () => {
    const s = hydrate(null)
    const ten = Object.fromEntries(MATH.methods.slice(0, 12).map((m) => [m.id, { runs: 1, best: 8, bestTime: 40 }]))
    const list = badges({ ...s, lessons: ten, bestStreak: 3 })
    expect(list.find((b) => b.id === 'lessons10')).toMatchObject({ earned: true, have: 10, need: 10 })
    expect(list.find((b) => b.id === 'streak7')).toMatchObject({ earned: false, have: 3, need: 7 })
  })
})
