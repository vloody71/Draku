import { describe, expect, it } from 'vitest'
import { isRight, parseAnswer, zoneOpen, type Item } from './course'
import { COURSES } from './insights'
import { puzzleState } from './logic'
import { MATH } from './methods'
import { build } from './prob'
import { PUZZLES } from './puzzles'
import { dayKey, liveStreak } from './store'

/* regression tests for problems found in review */

describe('rounded decimal answers', () => {
  const q = (answer: number): Item => ({ text: '', answer, steps: [], tol: 0.005 })

  it('accepts a correctly rounded answer when the true value ends in 5', () => {
    expect(isRight('0.88', q(7 / 8))).toBe(true)
    expect(isRight('0.87', q(7 / 8))).toBe(true)
    expect(isRight('0.13', q(1 / 8))).toBe(true)
    expect(isRight('0.38', q(3 / 8))).toBe(true)
    expect(isRight('0.63', q(5 / 8))).toBe(true)
  })

  it('still rejects answers a full step away', () => {
    expect(isRight('0.89', q(7 / 8))).toBe(false)
    expect(isRight('0.86', q(7 / 8))).toBe(false)
  })

  it('a real probability question takes the rounded form', () => {
    const anyHead = build.anyHead(3) // 7/8
    expect(anyHead.answer).toBeCloseTo(0.875)
    expect(isRight('0.88', anyHead)).toBe(true)
    expect(isRight('7/8', anyHead)).toBe(true)
  })
})

describe('trillions', () => {
  it('can be typed the way the answer is printed', () => {
    expect(parseAnswer('81 trillion')).toBe(81e12)
    expect(parseAnswer('1.2tn')).toBe(1.2e12)
    expect(parseAnswer('81e12')).toBe(81e12)
  })
})

describe('streak shown to the player', () => {
  const now = new Date(2026, 11, 12, 15)
  const daysAgo = (n: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() - n)
    return dayKey(d)
  }

  it('is alive today and yesterday, and zero after a missed day', () => {
    expect(liveStreak({ streak: { day: daysAgo(0), count: 7 } }, now)).toBe(7)
    expect(liveStreak({ streak: { day: daysAgo(1), count: 7 } }, now)).toBe(7)
    expect(liveStreak({ streak: { day: daysAgo(2), count: 7 } }, now)).toBe(0)
    expect(liveStreak({ streak: { day: daysAgo(7), count: 7 } }, now)).toBe(0)
    expect(liveStreak({ streak: { day: '', count: 0 } }, now)).toBe(0)
  })
})

describe('zones and links', () => {
  it('a zone is open only when the one before it is cleared', () => {
    const none = { lessons: {}, zoneTests: [] }
    expect(zoneOpen(MATH, 'easy', none)).toBe(true)
    expect(zoneOpen(MATH, 'medium', none)).toBe(false)
    expect(zoneOpen(MATH, 'medium', { lessons: {}, zoneTests: ['math:easy'] })).toBe(true)
  })

  it('every course in Stats links to a page that opens that course', () => {
    const paths = Object.fromEntries(COURSES.map((c) => [c.name, c.path]))
    expect(paths['Patterns · Figures']).toBe('/app/patterns')
    expect(paths['Patterns · Numbers']).toBe('/app/patterns?course=numbers')
    expect(paths['Estimation']).toBe('/app/math?course=fermi')
    // two courses never share a link
    expect(new Set(COURSES.map((c) => c.path)).size).toBe(COURSES.length)
  })
})

describe('decimal commas', () => {
  it('reads a comma as a decimal point unless it groups thousands', () => {
    expect(parseAnswer('0,5')).toBe(0.5)
    expect(parseAnswer('2,4m')).toBe(2.4e6)
    expect(parseAnswer('2,4 million')).toBe(2.4e6)
    expect(parseAnswer('2,400,000')).toBe(2.4e6)
    expect(parseAnswer('12,345')).toBe(12345)
    expect(parseAnswer('1,234.5')).toBe(1234.5)
  })
})

describe('streak when the clock moves back', () => {
  it('a last session dated after today still counts as alive', () => {
    expect(liveStreak({ streak: { day: '2026-12-13', count: 4 } }, new Date(2026, 11, 12, 23))).toBe(4)
  })
})

describe('logic path', () => {
  it('both labs have a written solution, so giving up can show one', () => {
    for (const p of PUZZLES.filter((x) => x.lab)) expect(p.solution?.length).toBeGreaterThan(2)
  })

  it('a missed lab opens the puzzle after it', () => {
    const upTo = (id: string) =>
      PUZZLES.slice(
        0,
        PUZZLES.findIndex((p) => p.id === id),
      ).map((p) => p.id)
    const before = { solved: upTo('ferry'), attempted: upTo('ferry') }
    const after = PUZZLES[PUZZLES.findIndex((p) => p.id === 'ferry') + 1]
    expect(puzzleState(after, before)).toBe('locked')
    expect(puzzleState(after, { ...before, attempted: [...before.attempted, 'ferry'] })).toBe('open')
  })
})

describe('awkward fractions', () => {
  it('the printed steps lead to the required answer', () => {
    const lesson = MATH.methods.find((m) => m.make().text.includes('as a %, to 1 d.p.'))!
    for (let i = 0; i < 400; i++) {
      const it = lesson.make()
      const shown = Number(it.steps[1].match(/: ([\d.]+)%/)![1])
      expect(Math.round(shown * 10) / 10).toBeCloseTo(it.answer, 5)
    }
  })
})
