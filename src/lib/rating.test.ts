import { describe, expect, it } from 'vitest'
import { PASS, expectedScore, rate, theoryBonus, type Performance, type Player } from './rating'

const me: Player = { rating: 800, sessions: 30, streak: 0 }
const lesson = (score: number, extra: Partial<Performance> = {}): Performance => ({ activity: 'lesson', level: 800, score, questions: 10, ...extra })

describe('rating engine', () => {
  it('expects half the points between equals', () => {
    expect(expectedScore(800, 800)).toBeCloseTo(0.5)
    expect(expectedScore(1200, 800)).toBeGreaterThan(0.9)
  })

  it('pays more for a better result', () => {
    const scores = [0, 0.3, 0.5, 0.7, 0.9, 1]
    const deltas = scores.map((x) => rate(lesson(x), me).delta)
    for (let i = 1; i < deltas.length; i++) expect(deltas[i]).toBeGreaterThanOrEqual(deltas[i - 1])
    expect(deltas[0]).toBeLessThan(0)
    expect(deltas[5]).toBeGreaterThan(0)
  })

  it('pays more for the same result on harder material', () => {
    expect(rate(lesson(0.8, { level: 1300 }), me).delta).toBeGreaterThan(rate(lesson(0.8, { level: 800 }), me).delta)
  })

  it('never costs rating for a pass', () => {
    const strong: Player = { rating: 1800, sessions: 50, streak: 0 }
    expect(rate(lesson(PASS), strong).delta).toBeGreaterThanOrEqual(1)
  })

  it('adds a bonus for a method learned for the first time, larger for harder methods', () => {
    const plain = rate(lesson(0.9), me)
    const learned = rate(lesson(0.9, { newTheory: true }), me)
    expect(learned.delta - plain.delta).toBe(theoryBonus(800))
    expect(learned.parts.map((p) => p.label)).toContain('New method learned')
    expect(theoryBonus(1550)).toBeGreaterThan(theoryBonus(800))
  })

  it('pays less each time the same activity is repeated', () => {
    const first = rate(lesson(1, { repeats: 0 }), me).delta
    const fifth = rate(lesson(1, { repeats: 4 }), me).delta
    expect(fifth).toBeLessThan(first)
    expect(fifth).toBeGreaterThan(0)
  })

  it('moves new players faster than settled ones', () => {
    const fresh: Player = { rating: 800, sessions: 0, streak: 0 }
    expect(rate(lesson(1), fresh).delta).toBeGreaterThan(rate(lesson(1), me).delta)
  })

  it('caps how much one bad session can cost', () => {
    const d = rate({ activity: 'mock', level: 1600, score: 0, questions: 40 }, { rating: 1500, sessions: 50, streak: 0 }).delta
    expect(d).toBeGreaterThanOrEqual(-Math.ceil(26 * 0.6))
  })

  it('counts hints against the result', () => {
    expect(rate(lesson(0.6, { helps: 3 }), me).delta).toBeLessThan(rate(lesson(0.6), me).delta)
  })

  it('rewards a fast run a little', () => {
    expect(rate(lesson(0.8, { seconds: 60, par: 120 }), me).delta).toBeGreaterThan(rate(lesson(0.8, { seconds: 120, par: 120 }), me).delta)
  })

  it('pays for skipped lessons on a passed jump, and not on a failed one', () => {
    const pass = rate({ activity: 'jump', level: 1050, score: 0.9, questions: 15, unlocks: 6 }, me)
    expect(pass.parts.find((p) => p.label.includes('skipped'))?.value).toBe(12)
    const fail = rate({ activity: 'jump', level: 1050, score: 0.4, questions: 15, unlocks: 6 }, me)
    expect(fail.parts.some((p) => p.label.includes('skipped'))).toBe(false)
  })

  it('adds the daily and streak bonuses only to a gain', () => {
    const daily = rate(lesson(0.9, { daily: true }), { ...me, streak: 6 })
    expect(daily.parts.map((p) => p.label)).toEqual(['Result against the level', 'Daily challenge', '6-day streak'])
    const loss = rate(lesson(0.1), { ...me, streak: 9 })
    expect(loss.parts.some((p) => p.label.includes('streak'))).toBe(false)
  })

  it('keeps review small and never negative on a right answer', () => {
    const d = rate({ activity: 'review', level: 800, score: 1, questions: 1 }, me).delta
    expect(d).toBeGreaterThanOrEqual(0)
    expect(d).toBeLessThanOrEqual(3)
  })

  it('adds up its parts', () => {
    const c = rate(lesson(1, { newTheory: true, daily: true }), { ...me, streak: 4 })
    expect(c.delta).toBe(c.parts.reduce((n, p) => n + p.value, 0))
  })
})
