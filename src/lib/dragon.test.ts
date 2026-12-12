import { describe, expect, it } from 'vitest'
import { ENERGY, dragonStatus, energyNow, feed, missedDays, moodFor, type Energy } from './dragon'
import { hydrate } from './store'

const at = (value: number, day: string): Energy => ({ value, day })

describe('dragon energy', () => {
  it('a brand-new dragon starts content and loses nothing before its first session', () => {
    const fresh = hydrate(null).energy
    expect(fresh).toEqual({ value: ENERGY.start, day: '' })
    expect(missedDays(fresh, '2026-12-12')).toBe(0)
    expect(dragonStatus(fresh, '2026-12-12')).toEqual({ energy: ENERGY.start, mood: 'calm', missed: 0, lost: 0, fedToday: false })
  })

  it('counts only full skipped days', () => {
    const e = at(80, '2026-12-10')
    expect(missedDays(e, '2026-12-10')).toBe(0) // trained today
    expect(missedDays(e, '2026-12-11')).toBe(0) // trained yesterday: nothing skipped yet
    expect(missedDays(e, '2026-12-12')).toBe(1)
    expect(missedDays(e, '2026-12-15')).toBe(4)
  })

  it('counts across month and year ends, and ignores a clock that moved backwards', () => {
    expect(missedDays(at(80, '2026-12-30'), '2027-01-02')).toBe(2)
    expect(missedDays(at(80, '2028-02-28'), '2028-03-01')).toBe(1) // leap year
    expect(missedDays(at(80, '2026-12-12'), '2026-12-01')).toBe(0)
    expect(missedDays(at(80, 'garbage'), '2026-12-12')).toBe(0)
  })

  it('drains by a fixed amount per skipped day and never goes below zero', () => {
    const e = at(80, '2026-12-10')
    expect(energyNow(e, '2026-12-11')).toBe(80)
    expect(energyNow(e, '2026-12-12')).toBe(80 - ENERGY.decay)
    expect(energyNow(e, '2026-12-14')).toBe(80 - 3 * ENERGY.decay)
    expect(energyNow(e, '2027-06-01')).toBe(0)
  })

  it('the first session of a day feeds more than later ones, up to the cap', () => {
    let e = feed(at(ENERGY.start, ''), '2026-12-12')
    expect(e).toEqual({ value: ENERGY.start + ENERGY.first, day: '2026-12-12' })
    e = feed(e, '2026-12-12')
    expect(e.value).toBe(ENERGY.start + ENERGY.first + ENERGY.more)
    for (let i = 0; i < 20; i++) e = feed(e, '2026-12-12')
    expect(e.value).toBe(ENERGY.max)
  })

  it('feeding after a break applies the drain first', () => {
    const e = feed(at(90, '2026-12-08'), '2026-12-12') // three days skipped
    expect(e).toEqual({ value: 90 - 3 * ENERGY.decay + ENERGY.first, day: '2026-12-12' })
    // from empty, one session lifts it off the floor
    expect(feed(at(40, '2026-11-01'), '2026-12-12').value).toBe(ENERGY.first)
  })

  it('training every day keeps the dragon at full energy', () => {
    let e = at(ENERGY.start, '')
    for (let d = 1; d <= 9; d++) e = feed(e, `2026-12-0${d}`)
    expect(e.value).toBe(ENERGY.max)
    expect(moodFor(e.value)).toBe('bright')
  })

  it('mood follows energy', () => {
    expect(moodFor(100)).toBe('bright')
    expect(moodFor(70)).toBe('bright')
    expect(moodFor(69)).toBe('calm')
    expect(moodFor(35)).toBe('calm')
    expect(moodFor(34)).toBe('low')
    expect(moodFor(0)).toBe('low')
  })

  it('reports what a break cost', () => {
    const s = dragonStatus(at(100, '2026-12-07'), '2026-12-12') // four days skipped
    expect(s).toEqual({ energy: 40, mood: 'calm', missed: 4, lost: 60, fedToday: false })
    expect(dragonStatus(at(100, '2026-12-05'), '2026-12-12').mood).toBe('low')
  })

  it('saves from before energy existed are dated from their last session', () => {
    const old = hydrate(JSON.stringify({ name: 'Max', streak: { day: '2026-12-01', count: 3 } }))
    expect(old.energy).toEqual({ value: ENERGY.start, day: '2026-12-01' })
    expect(old.dragonName).toBe('')
    expect(hydrate(JSON.stringify({ energy: { value: 85, day: '2026-12-11' }, dragonName: 'Ember' })).energy.value).toBe(85)
  })
})
