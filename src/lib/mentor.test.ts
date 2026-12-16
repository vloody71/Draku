import { describe, expect, it } from 'vitest'
import { withAttempt, previousAttempt, ATTEMPTS_KEPT, type Attempt } from './attempts'
import { findMethod, COURSES } from './catalog'
import { made, nextItem, type Item, type Tile } from './course'
import { puzzleFrom, puzzleItem } from './logic'
import { PUZZLES } from './puzzles'
import { MISTAKES_KEPT, dueMistakes, dueOf, isCleared, reviewQueue, settled, withMiss, type Mistake } from './mistakes'
import { LIMITS, builtIn, hintsIn, messages, tileWords, tutorContext, validate } from './tutor'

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
    expect(
      previousAttempt(
        list,
        list.find((v) => v.id === 'x-8')!,
      )?.id,
    ).toBe('x-7')
    expect(
      previousAttempt(
        list,
        list.find((v) => v.id === 'y-100')!,
      ),
    ).toBeUndefined()
  })
})

describe('mistake bank', () => {
  it('keeps one open entry per method, and a skip never replaces a wrong answer', () => {
    let list = withMiss([], { item: item('a', 'm1'), given: '100' }, 1000)
    list = settled(list, list[0].id, true, 2000)
    list = withMiss(list, { item: item('b', 'm1'), given: 'skipped' }, 3000)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ wins: 1, kind: 'wrong' })
    // a second wrong answer restarts it and counts as a repeat
    list = withMiss(list, { item: item('c', 'm1'), given: '7' }, 4000)
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ wins: 0, kind: 'wrong', nextAt: 4000, lapses: 2 })
    // a wrong answer does replace an earlier skip of the same kind
    let other = withMiss([], { item: item('a', 'm2'), given: 'skipped' }, 0)
    other = withMiss(other, { item: item('b', 'm2'), given: '5' }, 10)
    expect(other).toHaveLength(1)
    expect(other[0].kind).toBe('wrong')
  })
  it('counts skips apart from mistakes and clears a skip after one right answer', () => {
    let list = withMiss([], { item: item('a', 'm1'), given: '100' }, 0)
    list = withMiss(list, { item: item('b', 'm2'), given: 'skipped' }, 1)
    expect(dueOf(list, 'wrong', 5)).toHaveLength(1)
    expect(dueOf(list, 'skipped', 5)).toHaveLength(1)
    const skip = list.find((m) => m.kind === 'skipped')!
    expect(isCleared(settled(list, skip.id, true, 9).find((m) => m.id === skip.id)!)).toBe(true)
    // got wrong in practice, so from then on it is a mistake
    expect(settled(list, skip.id, false, 9).find((m) => m.id === skip.id)).toMatchObject({ kind: 'wrong', wins: 0 })
  })
  it('a full bank drops skips before wrong answers', () => {
    let list: Mistake[] = []
    for (let i = 0; i < MISTAKES_KEPT; i++) list = withMiss(list, { item: item(`s${i}`), given: 'skipped' }, i)
    list = withMiss(list, { item: item('w0'), given: '1' }, 1)
    for (let i = 0; i < 5; i++) list = withMiss(list, { item: item(`t${i}`), given: 'skipped' }, 1000 + i)
    expect(list).toHaveLength(MISTAKES_KEPT)
    expect(list.filter((m) => m.kind === 'wrong')).toHaveLength(1)
  })
  it('reviews repeated mistakes first, then half-cleared ones, then new ones', () => {
    const m = (id: string, at: number, wins: number, lapses: number): Mistake => ({
      id,
      at,
      item: item(id, id),
      given: '1',
      kind: 'wrong',
      wins,
      nextAt: 0,
      lapses,
    })
    const q = reviewQueue([m('new-late', 30, 0, 1), m('half', 20, 1, 1), m('repeat', 40, 0, 3), m('new-early', 10, 0, 1)], 3)
    expect(q.map((x) => x.id)).toEqual(['repeat', 'half', 'new-early'])
  })
  it('a missed numerical-test question comes back as a different one of the same kind', () => {
    for (const id of ['firm-div', 'firm-pct', 'firm-add']) {
      const found = findMethod(id)!
      const missed = made(found.method)
      expect(missed.from).toBe(id)
      expect(nextItem(() => made(found.method), missed).text).not.toBe(missed.text)
    }
  })
  it('a logic puzzle is banked with its wording, options and reasoning', () => {
    const p = PUZZLES.find((x) => x.id === 'overtake')!
    const it = puzzleItem(p)
    expect(it.text).toContain('overtake the runner')
    expect(it.choices).toEqual(p.options)
    expect(it.steps.length).toBeGreaterThan(0)
    expect(puzzleFrom(it.from)).toBe(p)
    expect(puzzleFrom('add-ltr')).toBeUndefined()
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
  it('hints walk the steps one at a time and stop before the answer', () => {
    const three = { ...ctx, steps: ['a = 1', 'b = 2', 'so 96'] }
    expect(hintsIn(three.steps)).toBe(2)
    expect(builtIn({ ...three, level: 2 }, 'hint')).toContain('b = 2')
    expect(builtIn({ ...three, level: 9 }, 'hint')).not.toContain('96')
    expect(validate({ action: 'hint', ...ctx, level: 2 })?.ctx.level).toBe(2)
    expect(validate({ action: 'hint', ...ctx, level: 0 })).toBeNull()
    expect(validate({ action: 'hint', ...ctx, level: 'x' })).toBeNull()
  })
  it('explaining a mistake before the retry never gives the answer', () => {
    expect(builtIn(ctx, 'mistake')).toContain('You answered 100')
    expect(builtIn(ctx, 'mistake')).not.toContain('96')
    expect(messages(ctx, 'mistake')[1].content).toContain('Do NOT state the final answer')
  })
  it('describes a picture question tile by tile', () => {
    const t = (n: number): Tile => ({ kind: 'shape', shape: 'triangle', n, rot: 90, fill: 'solid' })
    const fig: Item = {
      text: 'Which tile fills the gap?',
      answer: 1,
      steps: ['The count goes up by one'],
      figure: { cols: 2, tiles: [t(1), t(2), t(3), null] },
      options: [t(1), t(4)],
    }
    const c = tutorContext(fig, 0)
    expect(c.question).toContain('Row 2: 3 solid triangles turned 90° | ?')
    expect(c.question).toContain('2) 4 solid triangles turned 90°')
    expect(c.given).toBe('tile 1 (1 solid triangle turned 90°)')
    expect(c.answer).toContain('tile 2 (4 solid triangles')
    expect(tileWords({ kind: 'dots', side: 3, on: [1, 8] })).toBe('3×3 board, dots at r1c2, r3c3')
    expect(validate({ action: 'why', ...c })).not.toBeNull()
  })
  it('includes what a memory question showed', () => {
    const mem: Item = { text: 'Type the number', answer: 205649, steps: ['Read it as 205 and 649'], study: { seconds: 4, style: 'digits', lines: ['205649'] } }
    expect(tutorContext(mem, '000000').question).toContain('shown this to memorise, and it was then hidden: 205649')
  })
  it('tells the model the answer is verified and the hint must not reveal it', () => {
    const [system, user] = messages(ctx, 'hint')
    expect(system.content).toContain('VERIFIED')
    expect(user.content).toContain('Verified answer: 96')
    expect(user.content).toContain('Do NOT state the final answer')
  })
})
