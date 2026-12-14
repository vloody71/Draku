import { describe, expect, it } from 'vitest'
import { STAGES, nextStage, stageFor } from './dragon'
import { nextProblem, type Difficulty, type Topic } from './math'
import { nextSequence } from './patterns'
import { normCdf, percentile, sprintZ } from './stats'
import { eloDelta, expected, hydrate, overall, peak, START_ELO, store } from './store'

/** Independently work out the answer from the text the player sees. */
function solve(text: string): number {
  const pct = text.match(/^(\d+)% of (\d+)$/)
  if (pct) return (Number(pct[1]) * Number(pct[2])) / 100
  const sq = text.match(/^(\d+)²$/)
  if (sq) return Number(sq[1]) ** 2
  const m = text.match(/^(\d+) ([+−×÷]) (\d+)$/)
  if (!m) throw new Error(`unparsed problem: ${text}`)
  const a = Number(m[1])
  const b = Number(m[3])
  return m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b
}

const DIFFS: Difficulty[] = ['easy', 'medium', 'hard']
const TOPICS: Topic[] = ['mixed', 'add', 'sub', 'mul', 'div', 'pct', 'sq']

describe('quick-maths generator', () => {
  for (const d of DIFFS)
    for (const t of TOPICS)
      it(`${d}/${t}: stored answer matches the text, and is a non-negative whole number`, () => {
        for (let i = 0; i < 300; i++) {
          const p = nextProblem(d, t)
          expect(p.answer, p.text).toBe(solve(p.text))
          expect(Number.isInteger(p.answer), p.text).toBe(true)
          expect(p.answer, p.text).toBeGreaterThanOrEqual(0)
        }
      })

  it('does not repeat the previous problem', () => {
    let prev = nextProblem('easy', 'sq')
    for (let i = 0; i < 200; i++) {
      const p = nextProblem('easy', 'sq', prev)
      expect(p.text).not.toBe(prev.text)
      prev = p
    }
  })
})

describe('pattern generator', () => {
  it('gives four distinct non-negative options that include the answer', () => {
    for (let solved = 0; solved < 14; solved++)
      for (let i = 0; i < 300; i++) {
        const s = nextSequence(solved)
        expect(s.terms).toHaveLength(5)
        expect(s.options).toHaveLength(4)
        expect(new Set(s.options).size).toBe(4)
        expect(s.options).toContain(s.answer)
        expect(Math.min(...s.options)).toBeGreaterThanOrEqual(0)
        expect(s.rule.length).toBeGreaterThan(5)
      }
  })
})

describe('stats', () => {
  it('normal CDF hits the known values', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 4)
    expect(normCdf(1.96)).toBeCloseTo(0.975, 3)
    expect(normCdf(-1)).toBeCloseTo(0.1587, 3)
  })
  it('percentile stays within 1–99 and rises with the score', () => {
    expect(percentile(-9)).toBe(1)
    expect(percentile(9)).toBe(99)
    expect(sprintZ(30, 'medium', 60)).toBeGreaterThan(sprintZ(10, 'medium', 60))
  })
  it('an average 30-second run lands near the middle', () => {
    expect(percentile(sprintZ(9, 'medium', 30))).toBe(50)
  })
})

describe('rating', () => {
  it('equal players expect 50% and trade the same points', () => {
    expect(expected(1000, 1000)).toBe(0.5)
    expect(eloDelta(1000, 1000, 1)).toBe(16)
    expect(eloDelta(1000, 1000, 0)).toBe(-16)
    expect(eloDelta(1000, 1000, 0.5)).toBe(0)
  })
  it('beating a stronger opponent pays more than beating a weaker one', () => {
    expect(eloDelta(800, 1300, 1)).toBeGreaterThan(eloDelta(800, 700, 1))
  })
})

describe('saved progress', () => {
  it('starts fresh from nothing or from corrupt data', () => {
    expect(hydrate(null).elo.math).toBe(START_ELO)
    expect(hydrate('{not json').elo.memory).toBe(START_ELO)
    expect(hydrate('null').name).toBe('You')
  })
  it('keeps old saves that predate the newer skills', () => {
    const old = JSON.stringify({ name: 'Max', elo: { math: 1210, logic: 990 }, wins: 3 })
    const s = hydrate(old)
    expect(s.name).toBe('Max')
    expect(s.elo).toEqual({ math: 1210, prob: START_ELO, logic: 990, patterns: START_ELO, memory: START_ELO })
    expect(s.wins).toBe(3)
    expect(s.daily.done).toEqual([])
  })
})

describe('dragon stages', () => {
  it('a new player has an egg and the thresholds are ordered', () => {
    expect(stageFor(START_ELO).name).toBe('Egg')
    expect(stageFor(805).name).toBe('Hatchling')
    expect(stageFor(804).name).toBe('Egg')
    expect(stageFor(5000).id).toBe(STAGES.length - 1)
    expect(nextStage(5000)).toBeNull()
    expect(nextStage(START_ELO)?.from).toBe(805)
  })
})

describe('dragon stage keeps its peak', () => {
  it('follows the best rating ever reached, not the current one', () => {
    store.reset()
    store.record('math', 10, { kind: 'lesson', label: 'up' })
    expect(stageFor(peak(store.get())).name).toBe('Hatchling')
    store.record('math', -13, { kind: 'battle', label: 'down' })
    expect(store.get().elo.math).toBe(START_ELO - 3)
    expect(overall(store.get())).toBe(START_ELO)
    expect(stageFor(peak(store.get())).name).toBe('Hatchling')
    store.reset()
    expect(peak(store.get())).toBe(START_ELO)
    expect(store.get().goal).toBeNull()
  })
  it('a save from before the peak was tracked starts from its best current rating', () => {
    expect(hydrate(JSON.stringify({ elo: { logic: 950 } })).peak).toBe(950)
    expect(hydrate(JSON.stringify({ elo: { logic: 700 }, peak: 990 })).peak).toBe(990)
  })
})
