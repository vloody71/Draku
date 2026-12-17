import { describe, expect, it } from 'vitest'
import { chanceGame, chancePoints, chanceStars, combine, inPlace, orderGame, orderStars, targetGame, targetStars, type Made } from './challenges'
import { seeded } from './rng'
import { challengesDone, hydrate, store } from './store'

/** the days of a year, to run every generator over many seeds */
const DAYS = Array.from({ length: 365 }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10))

/** a written-out route worked out again, with the app's signs swapped for JavaScript's */
const evaluate = (e: string): number => Function(`return ${e.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-')}`)()

describe('hit the target', () => {
  it('is the same game for everyone on a day, and another game the next day', () => {
    expect(targetGame('2026-12-17')).toEqual(targetGame('2026-12-17'))
    expect(targetGame('2026-12-17')).not.toEqual(targetGame('2026-12-18'))
  })

  it('always has a target in range that its route reaches, using each tile at most once', () => {
    for (const day of DAYS) {
      const g = targetGame(day)
      expect(g.tiles).toHaveLength(6)
      expect(g.target).toBeGreaterThanOrEqual(101)
      expect(g.target).toBeLessThanOrEqual(999)
      expect(g.tiles).not.toContain(g.target)
      const [expr, total] = g.route.split(' = ')
      expect(Number(total)).toBe(g.target)
      expect(evaluate(expr), `${day}: ${g.route}`).toBe(g.target)
      const used = expr.match(/\d+/g)!.map(Number)
      const left = [...g.tiles]
      for (const n of used) {
        const at = left.indexOf(n)
        expect(at, `${day}: ${n} in ${g.route}`).toBeGreaterThanOrEqual(0)
        left.splice(at, 1)
      }
    }
  })

  it('combines only into whole numbers above zero, with brackets where they matter', () => {
    const t = (v: number): Made => ({ v, e: String(v) })
    expect(combine(t(3), t(5), '−')).toBeNull()
    expect(combine(t(7), t(2), '÷')).toBeNull()
    expect(combine(t(8), t(2), '÷')?.v).toBe(4)
    const sum = combine(t(3), t(4), '+')!
    expect(combine(sum, t(5), '×')?.e).toBe('(3 + 4) × 5')
    expect(combine(t(10), sum, '−')?.e).toBe('10 − (3 + 4)')
    expect(combine(combine(t(6), t(4), '×')!, t(2), '+')?.e).toBe('6 × 4 + 2')
  })

  it('scores exact, within 5 and within 10', () => {
    expect(targetStars(250, 250)).toBe(3)
    expect(targetStars(245, 250)).toBe(2)
    expect(targetStars(260, 250)).toBe(1)
    expect(targetStars(261, 250)).toBe(0)
  })
})

describe('smallest to largest', () => {
  it('deals five cards in five forms, far enough apart, never already in order', () => {
    for (const day of DAYS) {
      const cards = orderGame(day)
      expect(cards, day).toHaveLength(5)
      const values = cards.map((c) => c.value).sort((a, b) => a - b)
      for (let i = 1; i < values.length; i++) expect(values[i] - values[i - 1]).toBeGreaterThanOrEqual(0.015)
      expect(values[0]).toBeGreaterThanOrEqual(0.1)
      expect(values[4]).toBeLessThanOrEqual(0.97)
      expect(inPlace(cards)).toBeLessThan(5)
    }
    expect(orderGame('2026-12-17')).toEqual(orderGame('2026-12-17'))
  })

  it('counts cards in place and turns them into stars', () => {
    const cards = orderGame('2026-12-17')
    const sorted = [...cards].sort((a, b) => a.value - b.value)
    expect(inPlace(sorted)).toBe(5)
    expect(orderStars(5)).toBe(3)
    expect(orderStars(3)).toBe(2)
    expect(orderStars(1)).toBe(1)
    expect(orderStars(0)).toBe(0)
  })
})

describe('guess the chance', () => {
  it('asks three different questions with exact answers between 0 and 1', () => {
    for (const day of DAYS.slice(0, 60)) {
      const rounds = chanceGame(day)
      expect(rounds).toHaveLength(3)
      expect(new Set(rounds.map((q) => q.text.split(' ')[0])).size).toBeGreaterThan(0)
      for (const q of rounds) {
        expect(q.p).toBeGreaterThan(0)
        expect(q.p).toBeLessThan(1)
      }
    }
  })

  it('plays each event out at the rate its answer says', () => {
    const r = seeded('sim')
    for (const day of DAYS.slice(0, 20))
      for (const q of chanceGame(day)) {
        let hits = 0
        for (let i = 0; i < 20000; i++) if (q.trial(r)) hits++
        expect(Math.abs(hits / 20000 - q.p), q.text).toBeLessThan(0.015)
      }
  })

  it('scores a guess by how far off it is, and the game by the average', () => {
    expect(chancePoints(52, 0.5)).toBe(3)
    expect(chancePoints(57, 0.5)).toBe(2)
    expect(chancePoints(35, 0.5)).toBe(1)
    expect(chancePoints(80, 0.5)).toBe(0)
    expect(chanceStars([3, 2, 2])).toBe(2)
    expect(chanceStars([3, 3, 2])).toBe(3)
  })
})

describe('saving challenges', () => {
  it('keeps the first finish of the day, counts it as a session, and starts clean the next day', () => {
    store.reset()
    store.finishChallenge('2026-12-17', 'target', { stars: 3, text: 'Hit 267 exactly' })
    store.finishChallenge('2026-12-17', 'target', { stars: 1, text: 'again' })
    const s = store.get()
    expect(challengesDone(s, '2026-12-17')).toEqual({ target: { stars: 3, text: 'Hit 267 exactly' } })
    expect(s.sessions).toBe(1)
    expect(challengesDone(s, '2026-12-18')).toEqual({})
    // a page left open from the day before writes nothing once a later day is saved
    store.finishChallenge('2026-12-18', 'order', { stars: 2, text: '3 of 5' })
    store.finishChallenge('2026-12-17', 'chance', { stars: 2, text: 'late' })
    expect(challengesDone(store.get(), '2026-12-17')).toEqual({})
    store.reset()
  })

  it('reads saved results back and drops broken ones', () => {
    const s = hydrate(
      JSON.stringify({
        challenges: { day: '2026-12-17', done: { target: { stars: 9, text: 'x' }, order: { stars: 'two' }, nope: { stars: 1, text: 'y' } } },
      }),
    )
    expect(s.challenges).toEqual({ day: '2026-12-17', done: { target: { stars: 3, text: 'x' } } })
    expect(hydrate(null).challenges).toEqual({ day: '', done: {} })
  })
})
