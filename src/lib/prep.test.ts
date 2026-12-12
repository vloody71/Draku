import { describe, expect, it } from 'vitest'
import { isRight } from './course'
import { FIGURES } from './figures'
import { MOCKS, clock, deck, mockScore, mockSeconds, sectionPoints } from './prep'
import { hydrate } from './store'

const trading = MOCKS.find((m) => m.id === 'trading')!
const aptitude = MOCKS.find((m) => m.id === 'aptitude')!
const r = (correct: number, wrong: number, seen = correct + wrong) => ({ correct, wrong, seen, seconds: 60 })

describe('mock assessments', () => {
  it('each mock has three timed sections and unique ids', () => {
    expect(new Set(MOCKS.map((m) => m.id)).size).toBe(MOCKS.length)
    for (const m of MOCKS) {
      expect(m.sections).toHaveLength(3)
      expect(new Set(m.sections.map((s) => s.id)).size).toBe(3)
      for (const s of m.sections) {
        expect(s.count).toBeGreaterThan(0)
        expect(s.seconds).toBeGreaterThanOrEqual(120)
      }
    }
    expect(mockSeconds(trading)).toBe(240 + 300 + 480)
    expect(clock(240)).toBe('4:00')
    expect(clock(65)).toBe('1:05')
  })

  it('every section deals answerable questions for a whole sitting', () => {
    for (const m of MOCKS)
      for (const s of m.sections)
        for (let sitting = 0; sitting < 20; sitting++) {
          const make = s.maker()
          for (let i = 0; i < s.count; i++) {
            const it = make()
            expect(it.text.length).toBeGreaterThan(0)
            if (it.options) expect(it.options[it.answer]).toBeDefined()
            else expect(isRight(String(it.answer), it)).toBe(true) // `show` is display text and may read "5/36 ≈ 0.139"
          }
        }
  })

  it('the sequence section leaves out the easy rules', () => {
    const make = trading.sections[1].maker()
    const seen = new Set<string>()
    for (let i = 0; i < 9; i++) seen.add(make().steps.join('|'))
    expect(seen.size).toBe(9) // nine non-easy methods, each dealt once before any repeats
  })

  it('a deck uses every method once before repeating one', () => {
    const make = deck(FIGURES.methods)
    const first = Array.from({ length: FIGURES.methods.length }, () => make().text)
    expect(first.length).toBe(12)
    // marking each method: wrap them so the deal order is visible
    const order: string[] = []
    const marked = deck(FIGURES.methods.map((m) => ({ ...m, make: () => (order.push(m.id), m.make()) })))
    for (let i = 0; i < 24; i++) marked()
    expect(new Set(order.slice(0, 12)).size).toBe(12)
    expect(new Set(order.slice(12)).size).toBe(12)
  })

  it('negative marking takes a point per wrong answer and never goes below zero', () => {
    const [numerical, sequences] = trading.sections
    expect(sectionPoints(numerical, r(30, 4))).toBe(26)
    expect(sectionPoints(numerical, r(2, 9))).toBe(0)
    expect(sectionPoints(sequences, r(6, 4))).toBe(6)
    expect(sectionPoints(aptitude.sections[0], r(20, 5))).toBe(20) // no negative marking in the aptitude screen
  })

  it('the overall score is the average of the section percentages', () => {
    expect(mockScore(trading, [r(40, 0), r(10, 0), r(6, 0)])).toBe(100)
    expect(mockScore(trading, [r(0, 0, 1), r(0, 0, 1), r(0, 0, 1)])).toBe(0)
    // 20/40, 5/10, 3/6 are each a half
    expect(mockScore(trading, [r(20, 0), r(5, 5), r(3, 3)])).toBe(50)
    // (26/40 + 7/10 + 2/6) / 3 = 0.5611
    expect(mockScore(trading, [r(30, 4), r(7, 3), r(2, 4)])).toBe(56)
    // sections not reached count as zero
    expect(mockScore(trading, [r(40, 0)])).toBe(33)
  })

  it('old saves load with no mock scores', () => {
    expect(hydrate(JSON.stringify({ name: 'Max' })).mocks).toEqual({})
    expect(hydrate(JSON.stringify({ mocks: { trading: 61 } })).mocks).toEqual({ trading: 61 })
  })
})
