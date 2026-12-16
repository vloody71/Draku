import { describe, expect, it } from 'vitest'
import { activeDays, calendar, dayLabel, heat, progressRows, sessionsIn, toPractise, trailStats, triedLessons } from './insights'
import { MATH } from './methods'
import { PUZZLES } from './puzzles'
import { DAYS_KEPT, TRAIL_KEPT, dayKey, hydrate, store } from './store'

describe('activity calendar', () => {
  // 2026-12-12 is a Saturday
  const today = '2026-12-12'
  const days = { '2026-12-12': 3, '2026-12-11': 1, '2026-12-07': 5, '2026-11-30': 2, '2026-09-01': 9 }

  it('lays out whole weeks, Monday first, ending with the current week', () => {
    const cal = calendar(days, today, 12)
    expect(cal).toHaveLength(12)
    expect(cal.every((w) => w.length === 7)).toBe(true)
    const thisWeek = cal[11]
    expect(thisWeek.map((c) => c.day)).toEqual(['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13'])
    expect(thisWeek.map((c) => c.n)).toEqual([5, 0, 0, 0, 1, 3, null]) // Sunday has not happened yet
    expect(cal[10][0]).toEqual({ day: '2026-11-30', n: 2 })
    expect(cal[0][0].day).toBe('2026-09-21')
  })

  it('every day appears once, in order, with no gaps', () => {
    const flat = calendar(days, today, 12)
      .flat()
      .map((c) => c.day)
    expect(new Set(flat).size).toBe(84)
    expect(flat).toEqual([...flat].sort())
    // across the October clock change too
    expect(flat).toContain('2026-10-25')
    expect(flat).toContain('2026-10-26')
  })

  it('works when today is a Monday or a Sunday', () => {
    expect(calendar({}, '2026-12-07', 2)[1][0].day).toBe('2026-12-07')
    expect(calendar({}, '2026-12-13', 2)[1][6]).toEqual({ day: '2026-12-13', n: 0 })
  })

  it('counts active days and recent sessions', () => {
    expect(activeDays(days)).toBe(5)
    expect(sessionsIn(days, today, 1)).toBe(3)
    expect(sessionsIn(days, today, 7)).toBe(3 + 1 + 5)
    expect(sessionsIn(days, today, 30)).toBe(3 + 1 + 5 + 2)
  })

  it('shades by session count and labels days', () => {
    expect([0, 1, 2, 3, 4, 20].map(heat)).toEqual([0, 1, 2, 2, 3, 3])
    expect(dayLabel('2026-12-12')).toBe('Sat 12 Dec')
    expect(dayLabel('2027-01-01')).toBe('Fri 1 Jan')
  })
})

describe('progress and practice lists', () => {
  const [a, b, c] = MATH.methods
  const s = {
    lessons: { [a.id]: { runs: 2, best: 10, bestTime: 40 }, [b.id]: { runs: 3, best: 5, bestTime: null }, [c.id]: { runs: 1, best: 8, bestTime: 70 } },
    zoneTests: [],
    solved: [PUZZLES[0].id, PUZZLES[1].id, 'a-puzzle-that-was-removed'],
  }

  it('counts lessons per course and puzzles in Logic', () => {
    const rows = progressRows(s)
    expect(rows.map((r) => r.name)).toEqual([
      'Quick maths',
      'Estimation',
      'Probability',
      'Logic',
      'Patterns · Figures',
      'Patterns · Numbers',
      'Memory',
      'Olympiad tricks',
    ])
    expect(rows[0]).toMatchObject({ done: 2, total: 38 }) // 10/10 and 8/10 pass, 5/10 does not
    expect(rows[3]).toMatchObject({ done: 2, total: PUZZLES.length, unit: 'puzzles' })
    expect(rows.every((r) => r.done <= r.total)).toBe(true)
  })

  it('lists tried lessons weakest first and leaves clean scores out of the practice list', () => {
    expect(triedLessons(s).map((r) => r.method.id)).toEqual([b.id, c.id, a.id])
    expect(toPractise(s).map((r) => r.method.id)).toEqual([b.id, c.id])
    expect(toPractise({ lessons: {} })).toEqual([])
  })
})

describe('rating trail', () => {
  it('summarises the tracked sessions', () => {
    expect(trailStats([800, 812, 805, 840], 840)).toMatchObject({ first: 800, last: 840, peak: 840, low: 800, change: 40 })
    expect(trailStats(undefined, 950)).toMatchObject({ points: [950], change: 0 })
    expect(trailStats([], 950).points).toEqual([950])
  })

  it('the store records a day count, a trail, a session total and the best streak', () => {
    store.reset()
    store.record('math', 12, { kind: 'sprint', label: 'a' })
    store.record('math', -5, { kind: 'sprint', label: 'b' })
    store.record('logic', 20, { kind: 'logic', label: 'c' })
    const s = store.get()
    expect(s.days).toEqual({ [dayKey()]: 3 })
    expect(s.trail.math).toEqual([800, 812, 807]) // starts from the rating held before tracking
    expect(s.trail.logic).toEqual([800, 820])
    expect(s.trail.memory).toBeUndefined()
    expect(s.sessions).toBe(3)
    expect(s.bestStreak).toBe(1)
    store.reset()
  })

  it('keeps the trail and the day log bounded', () => {
    store.reset()
    for (let i = 0; i < TRAIL_KEPT + 25; i++) store.record('math', 1, { kind: 'sprint', label: 'x' })
    expect(store.get().trail.math).toHaveLength(TRAIL_KEPT)
    expect(store.get().trail.math!.at(-1)).toBe(800 + TRAIL_KEPT + 25)
    expect(Object.keys(store.get().days).length).toBeLessThanOrEqual(DAYS_KEPT)
    store.reset()
  })

  it('old saves load with empty tracking and keep their streak as the best so far', () => {
    const old = hydrate(JSON.stringify({ name: 'Max', streak: { day: '2026-12-01', count: 6 }, elo: { math: 1100 } }))
    expect(old.days).toEqual({})
    expect(old.trail).toEqual({})
    expect(old.sessions).toBe(0)
    expect(old.bestStreak).toBe(6)
  })
})
