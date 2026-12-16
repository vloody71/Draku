import { describe, expect, it } from 'vitest'
import { BONUS_PASS, LESSON_PASS, LESSON_SIZE, starsOf, zoneKey } from './course'
import { DEFAULT_LOOK, SKINS, THEMES, lookIn, needText, progressOf, tally, unlocked } from './looks'
import { MATH } from './methods'
import { PLACEABLE, PLACE_PASS, PLACE_SIZE, clearedBy, keepPlacement, placeItem, suggested } from './placement'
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

describe('placement', () => {
  it('clears zones in order up to the first one below the pass mark', () => {
    expect(clearedBy(MATH, [])).toEqual([])
    expect(clearedBy(MATH, [PLACE_PASS - 1])).toEqual([])
    expect(clearedBy(MATH, [PLACE_SIZE, PLACE_PASS, PLACE_PASS - 1])).toEqual(['easy', 'medium'])
    expect(clearedBy(MATH, [3, 3, 3, 3])).toEqual(['easy', 'medium', 'hard', 'insane'])
    // a later pass after a miss does not count, the climb stops at the miss
    expect(clearedBy(MATH, [3, 0, 3])).toEqual(['easy'])
  })

  it('suggests subjects from the goal, and adds probability for maths-heavy students', () => {
    expect(suggested('numerical', null)).toEqual(['math'])
    expect(suggested('abstract', null)).toEqual(['numbers', 'figures'])
    expect(suggested('numerical', { field: 'stem' })).toEqual(['math', 'prob'])
    expect(suggested(null, { field: 'humanities' })).toEqual(['math'])
  })

  it('deals questions from the zone asked for', () => {
    for (const p of PLACEABLE)
      for (const z of p.course.zones)
        for (let i = 0; i < 20; i++) {
          const it = placeItem(p.course, z.id)
          expect(p.course.methods.find((m) => m.id === it.from)?.zone, `${p.name} ${z.id}`).toBe(z.id)
        }
  })

  it('keeps cleared zones as passed tests and lifts the rating to the last one', () => {
    store.reset()
    keepPlacement(MATH, ['easy', 'medium'], 'Quick maths')
    const s = store.get()
    expect(s.zoneTests).toEqual([zoneKey(MATH, 'easy'), zoneKey(MATH, 'medium')])
    expect(s.elo.math).toBe(1050)
    // nothing cleared changes nothing
    keepPlacement(MATH, [], 'Quick maths')
    expect(store.get().zoneTests).toHaveLength(2)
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
