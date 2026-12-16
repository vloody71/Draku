import { afterEach, describe, expect, it, vi } from 'vitest'
import { DAILY_PARTS, dailyPuzzle, dailySet, dayNumber, nextPart, rightCount, type DailySet } from './daily'
import { MATH } from './methods'
import { PUZZLES } from './puzzles'
import { random, seeded, withRandom } from './rng'
import { dailyAnswers, dailyDone, hydrate, store, utcDay } from './store'

/** everything a player sees in a set, as plain data (puzzles carry markup, so only their id is kept) */
const seen = (set: DailySet) =>
  JSON.stringify(
    set.parts.map((p) => ({
      id: p.id,
      level: p.level,
      count: p.count,
      puzzle: p.puzzle?.id,
      items: p.items.map((i) => [i.text, i.answer, i.figure, i.options, i.choices, i.study, i.from]),
    })),
  )

/** the UTC day `n` days after `day` */
const plus = (day: string, n: number) => utcDay(new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000))

afterEach(() => {
  vi.restoreAllMocks()
})

describe('seeded randomness', () => {
  it('a seed always gives the same stream, and another seed a different one', () => {
    const a = seeded('2026-12-15')
    const b = seeded('2026-12-15')
    const c = seeded('2026-12-16')
    const first = Array.from({ length: 20 }, a)
    expect(Array.from({ length: 20 }, b)).toEqual(first)
    expect(Array.from({ length: 20 }, c)).not.toEqual(first)
    expect(first.every((x) => x >= 0 && x < 1)).toBe(true)
  })

  it('withRandom swaps the source only for its own call, even when that call throws', () => {
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.25)
    expect(
      withRandom(
        () => 0.75,
        () => random(),
      ),
    ).toBe(0.75)
    expect(() =>
      withRandom(
        () => 0.5,
        () => {
          throw new Error('boom')
        },
      ),
    ).toThrow('boom')
    expect(random()).toBe(0.25)
    expect(spy).toHaveBeenCalled()
  })

  it('outside the daily set the generators still draw from Math.random', () => {
    dailySet('2026-12-15')
    const spy = vi.spyOn(Math, 'random')
    MATH.methods[0].make()
    expect(spy).toHaveBeenCalled()
  })
})

describe('the daily set', () => {
  it('the same date gives the same questions, whatever Math.random does in between', () => {
    const once = seen(dailySet('2026-12-15'))
    for (let i = 0; i < 50; i++) Math.random()
    expect(seen(dailySet('2026-12-15'))).toBe(once)
    // and it never draws on Math.random at all, so no other device's state can change it
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.999)
    expect(seen(dailySet('2026-12-15'))).toBe(once)
    expect(spy).not.toHaveBeenCalled()
  })

  it('the next date gives different questions, day after day', () => {
    let prev = seen(dailySet('2026-12-15'))
    for (let n = 1; n <= 60; n++) {
      const next = seen(dailySet(plus('2026-12-15', n)))
      expect(next).not.toBe(prev)
      prev = next
    }
    // part by part too, apart from a puzzle that may come round again in a later cycle
    const a = dailySet('2026-12-15').parts
    const b = dailySet('2026-12-16').parts
    for (const i of [0, 1, 3, 4]) expect(JSON.stringify(a[i].items.map((x) => x.text))).not.toBe(JSON.stringify(b[i].items.map((x) => x.text)))
    expect(a[2].puzzle?.id).not.toBe(b[2].puzzle?.id)
  })

  it('has one part per skill with the stated number of questions, each one answerable', () => {
    const set = dailySet('2026-12-15')
    expect(set.parts.map((p) => p.id)).toEqual(['math', 'prob', 'logic', 'patterns', 'memory'])
    expect(set.parts.map((p) => p.count)).toEqual(DAILY_PARTS.map((p) => p.count))
    expect(set.parts.map((p) => p.count)).toEqual([5, 3, 1, 4, 3])
    for (const p of set.parts) {
      if (p.id === 'logic') {
        expect(p.items).toEqual([])
        expect(p.level).toBe(p.puzzle!.rating)
        continue
      }
      expect(p.items).toHaveLength(p.count)
      // no method twice in one part
      expect(new Set(p.items.map((i) => i.from)).size).toBe(p.count)
      for (const i of p.items) expect(Number.isFinite(i.answer)).toBe(true)
      expect(p.level).toBeGreaterThanOrEqual(800)
    }
    // patterns has two typed sequences, then two figures to pick from
    const pat = set.parts[3].items
    expect(pat.map((i) => !!i.options)).toEqual([false, false, true, true])
  })

  it('every puzzle comes up once in each cycle, and never two days running', () => {
    const start = '2026-01-01'
    const cycleStart = plus(start, (PUZZLES.length - (dayNumber(start) % PUZZLES.length)) % PUZZLES.length)
    const cycle = Array.from({ length: PUZZLES.length }, (_, n) => dailyPuzzle(plus(cycleStart, n)).id)
    expect(new Set(cycle).size).toBe(PUZZLES.length)
    for (let n = 0; n < 400; n++) expect(dailyPuzzle(plus(start, n + 1)).id).not.toBe(dailyPuzzle(plus(start, n)).id)
  })

  it('points at the next part left to play', () => {
    const set = dailySet('2026-12-15')
    expect(nextPart(set, [])?.id).toBe('math')
    expect(nextPart(set, ['math'], 'math')?.id).toBe('prob')
    expect(nextPart(set, ['math', 'prob', 'logic', 'patterns'], 'patterns')?.id).toBe('memory')
    expect(nextPart(set, ['prob', 'logic', 'patterns', 'memory'], 'memory')?.id).toBe('math')
    expect(nextPart(set, ['math', 'prob', 'logic', 'patterns', 'memory'], 'memory')).toBeUndefined()
  })
})

describe('daily progress in the store', () => {
  const day = '2026-12-15'
  const rateMath = () =>
    store.rate(
      'math',
      { activity: 'daily', level: 1000, score: 0.8, questions: 5 },
      { kind: 'daily', label: 'Daily set · Quick maths · 4/5' },
      {},
      { day, part: 'math' },
    )

  it('keeps each answer as it is given and pays the daily bonus once', () => {
    store.reset()
    for (const right of [true, true, false, true, true]) store.dailyAnswer(day, 'math', { given: right ? '1' : '2', right })
    expect(rightCount(dailyAnswers(store.get(), 'math', day))).toBe(4)
    const first = rateMath()
    expect(first.parts.map((p) => p.label)).toContain('Daily challenge')
    expect(dailyDone(store.get(), day)).toEqual(['math'])
    // a finished part takes no more answers, and doing it again pays no second bonus
    store.dailyAnswer(day, 'math', { given: '3', right: true })
    expect(dailyAnswers(store.get(), 'math', day)).toHaveLength(5)
    expect(rateMath().parts.map((p) => p.label)).not.toContain('Daily challenge')
    expect(dailyDone(store.get(), day)).toEqual(['math'])
  })

  it('starts each day clean and ignores a page left open from an earlier day', () => {
    store.reset()
    store.dailyAnswer(day, 'prob', { given: '1/6', right: true })
    store.dailyAnswer('2026-12-16', 'prob', { given: '1/2', right: false })
    expect(dailyAnswers(store.get(), 'prob', '2026-12-16')).toHaveLength(1)
    expect(dailyAnswers(store.get(), 'prob', day)).toHaveLength(0)
    store.dailyAnswer(day, 'prob', { given: '1/6', right: true })
    store.markDaily(day, 'prob')
    expect(dailyAnswers(store.get(), 'prob', '2026-12-16')).toHaveLength(1)
    expect(dailyDone(store.get(), '2026-12-16')).toEqual([])
    store.reset()
  })

  it('loads old saves: ticks from the old daily challenges and the local puzzle of the day are dropped', () => {
    const old = hydrate(JSON.stringify({ name: 'Max', daily: { day: utcDay(), done: ['math', 'battle'] }, dailyPuzzle: { day: utcDay(), id: 'socks' } }))
    expect(old.name).toBe('Max')
    expect(old.daily).toEqual({ day: '', done: [], answers: {} })
    expect('dailyPuzzle' in old).toBe(false)
    const now = hydrate(JSON.stringify({ daily: { day, done: ['logic'], answers: { logic: [{ given: 1, right: true }] } } }))
    expect(dailyDone(now, day)).toEqual(['logic'])
    expect(dailyAnswers(now, 'logic', day)).toEqual([{ given: 1, right: true }])
  })
})
