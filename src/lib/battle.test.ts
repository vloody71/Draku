import { describe, expect, it } from 'vitest'
import { MODES, RD_FLOOR, RD_SETTLED, RD_START, afterWrong, botPar, botSeconds, botWait, glicko, outcome, stakes } from './battle'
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

describe('battle rating: Glicko-1, as on chess sites', () => {
  it('equals trade about 10 points at first and about 7 once settled', () => {
    expect(stakes(1000, 1000, RD_START)).toEqual({ win: 10, draw: 0, loss: -10 })
    expect(stakes(1000, 1000, RD_FLOOR)).toEqual({ win: 7, draw: 0, loss: -7 })
  })

  it('every battle makes the rating more settled, down to the floor', () => {
    let rd = RD_START
    for (let i = 0; i < 40; i++) {
      const next = glicko(1000, rd, 1000, i % 2).rd
      expect(next).toBeLessThanOrEqual(rd)
      rd = next
    }
    expect(rd).toBe(RD_FLOOR)
    // the "?" goes away after a handful of battles, not dozens
    let n = 0
    for (rd = RD_START; rd > RD_SETTLED; n++) rd = glicko(1000, rd, 1000, 1).rd
    expect(n).toBeGreaterThan(2)
    expect(n).toBeLessThan(12)
  })

  it('a win always gains and a loss always costs, whatever the gap', () => {
    for (const rd of [RD_START, RD_FLOOR])
      for (const [me, them] of [
        [800, 1900],
        [1900, 700],
        [800, 800],
      ]) {
        const at = stakes(me, them, rd)
        expect(at.win).toBeGreaterThanOrEqual(1)
        expect(at.loss).toBeLessThanOrEqual(-1)
        expect(at.win).toBeGreaterThanOrEqual(at.draw)
        expect(at.draw).toBeGreaterThanOrEqual(at.loss)
        // nothing like the old ±26 swings
        expect(at.win).toBeLessThanOrEqual(21)
        expect(at.loss).toBeGreaterThanOrEqual(-21)
      }
    expect(glicko(800, RD_START, 1900, 0).delta).toBe(-1)
  })

  it('beating a stronger bot is worth more than beating a weaker one', () => {
    expect(stakes(1000, 1300, RD_FLOOR).win).toBeGreaterThan(stakes(1000, 700, RD_FLOOR).win)
    expect(stakes(1000, 700, RD_FLOOR).loss).toBeLessThan(stakes(1000, 1300, RD_FLOOR).loss)
  })

  it('a wrong pick costs a point, a wrong typed answer does not', () => {
    expect(afterWrong(3, { options: [] })).toBe(2)
    expect(afterWrong(3, { choices: ['a', 'b'] })).toBe(2)
    expect(afterWrong(0, { options: [] })).toBe(0)
    expect(afterWrong(3, {})).toBe(3)
  })
})