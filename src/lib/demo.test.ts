import { describe, expect, it } from 'vitest'
import { IDEA_CHARS, MATCHES, MAX_STEPS, PROBABILITY, SEQUENCES, STEP_CHARS, quickPool, type DemoQ } from './demo'
import { parseAnswer } from './course'
import { MODES } from './battle'

/** plays each match's question maker for a while like the hero does, each question following the one before */
function asked(): DemoQ[] {
  const out: DemoQ[] = []
  for (const m of MATCHES) {
    let prev: DemoQ | undefined
    for (let i = 0; i < 150; i++) {
      prev = m.make(prev)
      out.push(prev)
    }
  }
  return out
}

describe('hero demo match', () => {
  it('draws quick maths from real course methods at every level', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) expect(quickPool(level).length).toBeGreaterThan(0)
  })

  it('plays only modes the app has', () => {
    for (const m of MATCHES) expect(MODES.some((x) => x.id === m.mode)).toBe(true)
  })

  it('gives every question a method and working that fits the card', () => {
    for (const q of asked()) {
      expect(q.method.length).toBeGreaterThan(0)
      expect(q.steps.length).toBeGreaterThan(0)
      expect(q.steps.length).toBeLessThanOrEqual(MAX_STEPS)
      for (const line of q.steps) expect(line.length, line).toBeLessThanOrEqual(STEP_CHARS)
      expect(q.answer.length).toBeLessThanOrEqual(5)
    }
  })

  it('keeps the working inside three lines on a 360px phone', () => {
    // measured in the browser, at 360px a working line of more than 33 characters wraps onto a second line
    const PHONE_CHARS = 33
    for (const q of asked()) {
      const lines = q.steps.reduce((n, line) => n + (line.length > PHONE_CHARS ? 2 : 1), 0)
      expect(lines, q.steps.join(' / ')).toBeLessThanOrEqual(MAX_STEPS)
    }
  })

  it('takes each method and its idea from a real course, short enough for its slot', () => {
    // an empty idea means the method name no longer matches the course it was taken from
    for (const q of asked()) {
      expect(q.idea, q.method).not.toBe('')
      expect(q.idea.length, q.idea).toBeLessThanOrEqual(IDEA_CHARS)
    }
  })

  it('ends the working on the answer that gets typed', () => {
    for (const q of asked()) expect(q.steps.at(-1), q.text).toContain(q.answer)
  })

  it('types answers the app itself would accept', () => {
    for (const q of asked()) expect(parseAnswer(q.answer), q.answer).not.toBeNull()
  })

  it('never asks the same question twice in a row', () => {
    for (const m of MATCHES) {
      let prev = m.make()
      for (let i = 0; i < 100; i++) {
        const q = m.make(prev)
        expect(`${q.note} ${q.text}`).not.toBe(`${prev.note} ${prev.text}`)
        prev = q
      }
    }
  })

  it('has the right answers to the written-out sequences', () => {
    // each list continues by the rule its working names, check the typed answer against that rule
    const rule: Record<string, (xs: number[]) => number> = {
      '4, 9, 14, 19,': (x) => x.at(-1)! + 5,
      '50, 44, 38, 32,': (x) => x.at(-1)! - 6,
      '3, 6, 12, 24,': (x) => x.at(-1)! * 2,
      '1, 4, 2, 5, 3,': (x) => x[3] + 1,
      '2, 6, 12, 20,': (x) => x.at(-1)! + 10,
      '5, 7, 11, 17, 25,': (x) => x.at(-1)! + 10,
      '1, 1, 2, 3, 5,': (x) => x.at(-1)! + x.at(-2)!,
      '1, 8, 27, 64,': () => 5 ** 3,
      '2, 3, 5, 9, 17,': (x) => x.at(-1)! + 16,
      '3, 4, 8, 17, 33,': (x) => x.at(-1)! + 25,
      '1, 2, 6, 24,': (x) => x.at(-1)! * 5,
    }
    for (const q of Object.values(SEQUENCES).flat()) {
      const xs = q.text
        .split(',')
        .filter((s) => s.trim())
        .map(Number)
      expect(rule[q.text], q.text).toBeDefined()
      expect(String(rule[q.text](xs)), q.text).toBe(q.answer)
    }
  })

  it('has the right answers to the written-out probabilities', () => {
    const exact: Record<string, number> = {
      'P(two heads)': 1 / 4,
      'P(a 5 or a 6)': 2 / 6,
      'P(a heart)': 13 / 52,
      'P(sum = 7)': 6 / 36,
      'P(at least one head)': 1 - 1 / 8,
      'P(a double)': 6 / 36,
      'P(sum = 10)': 3 / 36,
      'P(at least one 6)': 1 - 25 / 36,
      'P(both aces)': (4 / 52) * (3 / 51),
      'P(all different)': (6 * 5 * 4) / 216,
    }
    for (const q of Object.values(PROBABILITY).flat()) {
      expect(exact[q.text], q.text).toBeDefined()
      expect(parseAnswer(q.answer)).toBeCloseTo(exact[q.text], 10)
    }
  })
})
