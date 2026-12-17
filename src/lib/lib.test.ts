import { describe, expect, it } from 'vitest'
import { STAGES, nextStage, stageFor } from './dragon'
import { nextProblem, type Difficulty, type Topic } from './math'
import { nextSequence } from './patterns'
import { normCdf, percentile, sprintZ } from './stats'
import { eloDelta, expected, hydrate, overall, peak, START_ELO, store } from './store'

/** work out the answer independently from the text the player sees */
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
  it('falls back to the default for each saved value of the wrong type and keeps the valid ones', () => {
    const bad = JSON.stringify({
      name: 42,
      elo: { math: '1210', logic: 990 },
      wins: 3,
      losses: 'many',
      solved: 'socks',
      attempted: ['a', 7, 'b'],
      streak: { day: '2026-12-01', count: 'x' },
      history: [null, { t: 1, kind: 'sprint', label: 'Sprint', delta: 4, parts: 'oops' }, { t: 'no' }],
      lessons: { add: { runs: 2, best: 7, bestTime: 'slow' }, broken: 5 },
      days: { '2026-12-01': 2, '2026-12-02': 'two' },
      trail: { math: [800, 'x', 810], nope: [1] },
      bestFirm: '50',
      goal: 'astronaut',
      profile: { bio: ['x'], socials: { x: '@me', github: 9 }, accent: 'cooking', since: '2026-01-01' },
      about: { stage: 3 },
      look: 7,
      energy: 'full',
    })
    const s = hydrate(bad)
    expect(s.name).toBe('You')
    expect(s.elo.math).toBe(START_ELO)
    expect(s.elo.logic).toBe(990)
    expect(s.wins).toBe(3)
    expect(s.losses).toBe(0)
    expect(s.solved).toEqual([])
    expect(s.attempted).toEqual(['a', 'b'])
    expect(s.streak).toEqual({ day: '2026-12-01', count: 0 })
    expect(s.history).toEqual([{ t: 1, kind: 'sprint', label: 'Sprint', delta: 4 }])
    expect(s.lessons).toEqual({ add: { runs: 2, best: 7, bestTime: null } })
    expect(s.days).toEqual({ '2026-12-01': 2 })
    expect(s.trail).toEqual({ math: [800, 810, START_ELO] })
    expect(s.bestFirm).toBeNull()
    expect(s.goal).toBeNull()
    expect(s.profile).toEqual({ bio: '', socials: { x: '@me' }, accent: null, since: '2026-01-01' })
    expect(s.about).toBeNull()
    expect(s.look).toEqual(hydrate(null).look)
    expect(s).not.toHaveProperty('energy')
  })
  it('drops a part of the daily set whose saved questions are broken and keeps the answers and the good parts', () => {
    const good = { text: '2+2', answer: 4, steps: ['add'] }
    const s = hydrate(
      JSON.stringify({
        daily: {
          day: '2026-12-17',
          done: ['logic'],
          answers: { math: [{ given: 4, right: true }] },
          items: { math: [{}], logic: [good], prob: [{ ...good, figure: { cols: 2 } }] },
        },
      }),
    )
    expect(s.daily.items).toEqual({ logic: [good] })
    expect(s.daily.answers).toEqual({ math: [{ given: 4, right: true }] })
    expect(s.daily.done).toEqual(['logic'])
  })
  it('keeps several goals, reads a save that holds just one, and drops unknown ones', () => {
    const goal = (g: unknown) => hydrate(JSON.stringify({ goal: g })).goal
    expect(goal(['abstract', 'numerical', 'astronaut', 'abstract'])).toEqual(['numerical', 'abstract'])
    expect(goal('quant')).toEqual(['quant'])
    expect(goal('skipped')).toBe('skipped')
    expect(goal([])).toBeNull()
  })
  it('starts fresh when the saved data is not an object', () => {
    expect(hydrate('[1,2]').name).toBe('You')
    expect(hydrate('"text"').elo.math).toBe(START_ELO)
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
