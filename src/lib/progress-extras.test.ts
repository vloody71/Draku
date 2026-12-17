import { describe, expect, it } from 'vitest'
import { BONUS_PASS, LESSON_PASS, LESSON_SIZE, currentLesson, starsOf, zoneKey } from './course'
import { DEFAULT_LOOK, SKINS, THEMES, lookIn, needText, progressOf, tally, unlocked } from './looks'
import { MATH } from './methods'
import { LEVELS, PLACEABLE, keepLevel, levelStart, levelZones } from './placement'
import { store, type State } from './store'

const stat = (best: number, bonus = false) => ({ runs: 1, best, bestTime: 60, ...(bonus && { bonus }) })

describe('stars', () => {
  it('pass for one, a perfect run for two, the bonus round for the gold third', () => {
    expect(starsOf(undefined)).toBe(0)
    expect(starsOf(stat(LESSON_PASS - 1))).toBe(0)
    expect(starsOf(stat(LESSON_PASS))).toBe(1)
    expect(starsOf(stat(LESSON_SIZE))).toBe(2)
    expect(starsOf(stat(LESSON_PASS, true))).toBe(3)
    // a bonus can only be won after a pass, so a stray flag on a failed lesson earns nothing
    expect(starsOf(stat(LESSON_PASS - 1, true))).toBe(0)
    expect(BONUS_PASS).toBeLessThanOrEqual(LESSON_SIZE)
  })
})

describe('starting levels', () => {
  it('opens the zones below the level, and advanced starts at Hard', () => {
    expect(levelZones(MATH, 'beginner')).toEqual([])
    expect(levelZones(MATH, 'intermediate')).toEqual(['easy'])
    expect(levelZones(MATH, 'advanced')).toEqual(['easy', 'medium'])
    expect(levelStart(MATH, 'beginner').id).toBe('easy')
    expect(levelStart(MATH, 'advanced').id).toBe('hard')
    // no level opens the last zone, so there is always somewhere to go
    for (const p of PLACEABLE) for (const l of LEVELS) expect(levelZones(p.course, l.id).length).toBeLessThan(p.course.zones.length)
  })

  it('keeps opened zones as passed tests and lifts the rating, without counting as training', () => {
    store.reset()
    keepLevel(MATH, 'advanced', 'Quick maths')
    const s = store.get()
    expect(s.zoneTests).toEqual([zoneKey(MATH, 'easy'), zoneKey(MATH, 'medium')])
    expect(s.elo.math).toBe(1050)
    expect(s.history[0].label).toBe('Starting level · Quick maths · Advanced')
    expect(s.sessions).toBe(0)
    expect(s.streak.count).toBe(0)
    // the path starts at the level picked, while the zones before it stay open to visit
    expect(currentLesson(MATH, s)?.zone).toBe('hard')
    // a beginner, or zones already open, change nothing
    keepLevel(MATH, 'beginner', 'Quick maths')
    keepLevel(MATH, 'intermediate', 'Quick maths')
    expect(store.get().zoneTests).toHaveLength(2)
    expect(store.get().history).toHaveLength(1)
    store.reset()
  })
})

describe('skins and themes', () => {
  const base = { bestStreak: 0, peak: 800, lessons: {}, wins: 0 } satisfies Pick<State, 'bestStreak' | 'peak' | 'lessons' | 'wins'>

  it('the defaults are free and everything else starts locked', () => {
    const t = tally(base)
    expect(SKINS.filter((k) => unlocked(k.need, t)).map((k) => k.id)).toEqual([DEFAULT_LOOK.skin])
    expect(THEMES.filter((k) => unlocked(k.need, t)).map((k) => k.id)).toEqual([DEFAULT_LOOK.theme])
    for (const k of [...SKINS, ...THEMES]) expect(needText(k.need).length).toBeGreaterThan(5)
  })

  it('counts streaks, ratings, lessons, stars, gold stars and wins', () => {
    const t = tally({ bestStreak: 7, peak: 1250, wins: 5, lessons: { a: stat(10), b: stat(8, true), c: stat(3) } })
    expect(t).toEqual({ streak: 7, rating: 1250, lessons: 2, gold: 1, stars: 5, wins: 5 })
    expect(progressOf({ kind: 'stars', at: 30 }, t)).toEqual([5, 30])
    expect(progressOf({ kind: 'rating', at: 1200 }, t)).toEqual([1200, 1200])
  })

  it('falls back to the default for anything chosen but not unlocked', () => {
    expect(lookIn({ ...base, look: { skin: 'gold', theme: 'ocean' } })).toEqual(DEFAULT_LOOK)
    expect(lookIn({ ...base, peak: 1400, bestStreak: 7, look: { skin: 'gold', theme: 'ocean' } })).toEqual({ skin: 'gold', theme: 'ocean' })
  })
})
