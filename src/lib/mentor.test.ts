import { describe, expect, it } from 'vitest'
import { withAttempt, previousAttempt, ATTEMPTS_KEPT, type Attempt } from './attempts'
import { findMethod, COURSES } from './catalog'
import { made, type Item } from './course'
import { MISTAKES_KEPT, dueMistakes, isCleared, settled, withMiss, type Mistake } from './mistakes'
import { LIMITS, builtIn, messages, tutorContext, validate } from './tutor'

const item = (text: string, from?: string): Item => ({ text, answer: 96, steps: ['100 x 1.2 = 120', '120 x 0.8 = 96'], from })
const DAY = 86400000

describe('saved mock reports', () => {
  const a = (mockId: string, at: number): Attempt => ({ id: `${mockId}-${at}`, mockId, at, score: at, sections: [] })
  it('keeps the newest few of each mock and finds the one before', () => {
    let list: Attempt[] = []
    for (let i = 1; i <= ATTEMPTS_KEPT + 3; i++) list = withAttempt(list, a('x', i))
    list = withAttempt(list, a('y', 100))
    expect(list.filter((v) => v.mockId === 'x')).toHaveLength(ATTEMPTS_KEPT)
    expect(list.filter((v) => v.mockId === 'y')).toHaveLength(1)
    expect(previousAttempt(list, list.find((v) => v.id === 'x-8')!)?.id).toBe('x-7')
    expect(previousAttempt(list, list.find((v) => v.id === 'y-100')!)).toBeUndefined()
  })
})

describe('mistake bank', () => {
  it('keeps one open entry per method and restarts it on a repeat miss', () => {
    let list = withMiss([], { item: item('a', 'm1'), given: '100' }, 1000)
    list = settled(list, list[0].id, true, 2000)
    list = withMiss(list, { item: item('b', 'm1'), given: 'skipped' }, 3000)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ wins: 0, kind: 'skipped', nextAt: 3000 })
  })
  it('clears after two right answers and rests a day between them', () => {
    let list = withMiss([], { item: item('a', 'm1'), given: '100' }, 0)
    const id = list[0].id
    list = settled(list, id, true, 10)
    expect(dueMistakes(list, 20)).toHaveLength(0)
    expect(dueMistakes(list, 10 + DAY)).toHaveLength(1)
    list = settled(list, id, true, 10 + DAY)
    expect(isCleared(list[0])).toBe(true)
    expect(dueMistakes(list, 10 * DAY)).toHaveLength(0)
  })
  it('a wrong review answer sends it back to the start', () => {
    let list = withMiss([], { item: item('a', 'm1'), given: '100' }, 0)
    list = settled(settled(list, list[0].id, true, 10), list[0].id, false, 20)
    expect(list[0]).toMatchObject({ wins: 0, nextAt: 20 })
  })
  it('is capped, and open mistakes outlive cleared ones', () => {
    let list: Mistake[] = []
    for (let i = 0; i < MISTAKES_KEPT; i++) list = withMiss(list, { item: item(`q${i}`), given: '1' }, i)
    const first = list[list.length - 1].id
    list = settled(settled(list, first, true, 0), first, true, DAY)
    list = withMiss(list, { item: item('new'), given: '1' }, 5 * DAY)
    expect(list).toHaveLength(MISTAKES_KEPT)
    expect(list.some((m) => m.id === first)).toBe(false)
  })
  it('skips memory questions that have no method to ask again', () => {
    const study = { ...item('grid'), study: { seconds: 3 } } as unknown as Item
    expect(withMiss([], { item: study, given: '1' }, 0)).toHaveLength(0)
  })
  it('every method can be found again by the id its questions carry', () => {
    const all = COURSES.flatMap((c) => c.methods)
    expect(new Set(all.map((m) => m.id)).size).toBe(all.length)
    for (const m of all) expect(findMethod(made(m).from)?.method).toBe(m)
  })
})

describe('Alden', () => {
  const ctx = tutorContext(item('Increase 100 by 20%, then decrease by 20%'), '100')
  it('sends only the problem, within the limits', () => {
    expect(Object.keys(ctx).sort()).toEqual(['answer', 'given', 'question', 'steps'])
    const long = tutorContext({ ...item('x'.repeat(5000)), steps: Array(20).fill('s'.repeat(999)) }, 'y'.repeat(500))
    expect(long.question.length).toBe(LIMITS.question)
    expect(long.steps).toHaveLength(LIMITS.steps)
    expect(validate({ action: 'why', ...long })).not.toBeNull()
  })
  it('names a choice or a tile instead of an option index', () => {
    const c = tutorContext({ text: 'Which?', answer: 1, steps: [], choices: ['red', 'blue'] }, 0)
    expect(c).toMatchObject({ given: 'red', answer: 'blue' })
    expect(tutorContext({ text: 'Which?', answer: 1, steps: [], choices: ['red', 'blue'] }, 'skipped').given).toBe('skipped')
  })
  it('rejects anything that is not the fixed request shape', () => {
    expect(validate({ action: 'why', ...ctx })).toMatchObject({ action: 'why' })
    expect(validate({ action: 'essay', ...ctx })).toBeNull()
    expect(validate({ action: 'why', ...ctx, question: 'x'.repeat(LIMITS.question + 1) })).toBeNull()
    expect(validate({ action: 'why', ...ctx, steps: 'no' })).toBeNull()
    expect(validate({ action: 'why', ...ctx, steps: Array(LIMITS.steps + 1).fill('s') })).toBeNull()
    expect(validate(null)).toBeNull()
  })
  it('a built-in hint gives the first step and never the answer', () => {
    const hint = builtIn(ctx, 'hint')
    expect(hint).toContain('100 x 1.2 = 120')
    expect(hint).not.toContain('96')
    expect(builtIn(ctx, 'why')).toContain('You answered 100')
    expect(builtIn(ctx, 'simpler')).toContain('96')
  })
  it('tells the model the answer is verified and the hint must not reveal it', () => {
    const [system, user] = messages(ctx, 'hint')
    expect(system.content).toContain('VERIFIED')
    expect(user.content).toContain('Verified answer: 96')
    expect(user.content).toContain('Do NOT state the final answer')
  })
})
