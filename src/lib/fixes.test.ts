import { describe, expect, it } from 'vitest'
import { isRight, parseAnswer, zoneOpen, type Item } from './course'
import { COURSES } from './insights'
import { MATH } from './methods'
import { build } from './prob'
import { dayKey, liveStreak } from './store'

/* Regression tests for problems found in review. */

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
