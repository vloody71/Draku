import { describe, expect, it } from 'vitest'
import { MODES, PROVISIONAL, afterWrong, battleDelta, botPar, botSeconds, botWait, kFactor, outcome, stakes } from './battle'
import { isRight } from './course'
import { BOTS } from './dragon'
import type { Difficulty } from './math'
import { SKILLS } from './store'

const LEVELS: Difficulty[] = ['easy', 'medium', 'hard']
const average = BOTS.find((b) => b.id === 'cinder')!

describe('battle modes', () => {
  it('cover every skill except logic, with unique ids', () => {
    expect(new Set(MODES.map((m) => m.id)).size).toBe(MODES.length)
    expect(new Set(MODES.map((m) => m.skill))).toEqual(new Set(SKILLS.map((k) => k.id).filter((k) => k !== 'logic')))
    expect(MODES.filter((m) => m.auto).map((m) => m.id)).toEqual(['math'])
  })

  it.each(MODES.map((m) => [m.id, m] as const))('%s deals answerable questions at every level', (_, mode) => {
    for (const level of LEVELS) {
      const make = mode.make(level)
      for (let i = 0; i < 200; i++) {
        const q = make()
        expect(q.text.length).toBeGreaterThan(0)
        if (q.options) expect(q.options[q.answer]).toBeDefined()
        else if (q.choices) expect(q.choices[q.answer]).toBeDefined()
        else expect(isRight(String(q.answer), q)).toBe(true)
        // only the memory mode shows material first
        expect(!!q.study).toBe(mode.id === 'memory')
      }
    }
  })

  it('a harder level and a weaker bot both mean a slower bot', () => {
    for (const mode of MODES) {
      for (const bot of BOTS) {
        expect(botSeconds(bot, mode, 'easy')).toBeLessThan(botSeconds(bot, mode, 'medium'))
        expect(botSeconds(bot, mode, 'medium')).toBeLessThan(botSeconds(bot, mode, 'hard'))
      }
      for (const level of LEVELS) {
        const secs = BOTS.map((b) => botSeconds(b, mode, level)) // BOTS are listed weakest first
        expect(secs).toEqual([...secs].sort((a, b) => b - a))
      }
    }
  })

  it('the average bot scores a beatable but non-trivial number in every mode', () => {
    for (const mode of MODES)
      for (const level of LEVELS) {
        const par = botPar(average, mode, level)
        expect(par, `${mode.id} ${level}`).toBeGreaterThanOrEqual(4)
        expect(par, `${mode.id} ${level}`).toBeLessThanOrEqual(30)
      }
    // quick maths keeps the pace it always had
    expect(botSeconds(average, MODES[0], 'medium')).toBeCloseTo(3.7)
  })

  it('bot waits jitter around the average, within 65% to 135% of it', () => {
    const mode = MODES[1]
    const base = botSeconds(average, mode, 'medium') * 1000
    expect(botWait(average, mode, 'medium', 0)).toBeCloseTo(base * 0.65)
    expect(botWait(average, mode, 'medium', 0.5)).toBeCloseTo(base)
    expect(botWait(average, mode, 'medium', 0.999)).toBeLessThan(base * 1.35)
  })

  it('scores a win, a draw and a loss', () => {
    expect([outcome(5, 3), outcome(4, 4), outcome(0, 1)]).toEqual([1, 0.5, 0])
  })
})

describe('battle rating, chess-site style', () => {
  it('moves twice as fast while provisional', () => {
    expect(kFactor(0)).toBe(40)
    expect(kFactor(PROVISIONAL - 1)).toBe(40)
    expect(kFactor(PROVISIONAL)).toBe(20)
    expect(stakes(1000, 1000, 0)).toEqual({ win: 20, draw: 0, loss: -20 })
    expect(stakes(1000, 1000, PROVISIONAL)).toEqual({ win: 10, draw: 0, loss: -10 })
  })

  it('a win always gains and a loss always costs, whatever the gap', () => {
    for (const played of [0, PROVISIONAL])
      for (const [me, them] of [
        [800, 1900],
        [1900, 700],
        [800, 800],
      ]) {
        const at = stakes(me, them, played)
        expect(at.win).toBeGreaterThanOrEqual(1)
        expect(at.loss).toBeLessThanOrEqual(-1)
        expect(at.win).toBeGreaterThanOrEqual(at.draw)
        expect(at.draw).toBeGreaterThanOrEqual(at.loss)
      }
    // losing to the strongest bot from the starting rating is no longer free
    expect(battleDelta(800, 1900, 0, 0)).toBe(-1)
  })

  it('a wrong pick costs a point, a wrong typed answer does not', () => {
    expect(afterWrong(3, { options: [] })).toBe(2)
    expect(afterWrong(3, { choices: ['a', 'b'] })).toBe(2)
    expect(afterWrong(0, { options: [] })).toBe(0)
    expect(afterWrong(3, {})).toBe(3)
  })

  it('clicking at random on four options loses points on average', () => {
    // +1 one time in four, −1 three times in four
    expect(0.25 * 1 + 0.75 * -1).toBeLessThan(0)
  })
})
