import { describe, expect, it } from 'vitest'
import { COURSES } from './catalog'
import { LESSON_SIZE, itemKey, nextItem, type Item } from './course'

const methods = COURSES.flatMap((c) => c.methods.map((m) => [`${c.id ?? c.skill}/${m.id}`, m] as const))

describe('question variety', () => {
  it.each(methods)('%s can make more different questions than a lesson asks', (_id, m) => {
    const seen = new Set<string>()
    for (let i = 0; i < 1500; i++) seen.add(itemKey(m.make()))
    expect(seen.size).toBeGreaterThanOrEqual(LESSON_SIZE + 2)
  })

  it.each(methods)('%s: a lesson never asks the same question twice', (_id, m) => {
    for (let run = 0; run < 20; run++) {
      const asked: Item[] = []
      for (let i = 0; i < LESSON_SIZE; i++) asked.push(nextItem(m.make, asked))
      expect(new Set(asked.map(itemKey)).size).toBe(LESSON_SIZE)
    }
  })
})

describe('nextItem', () => {
  const pool = ['a', 'b', 'c'].map((text): Item => ({ text, answer: 1, steps: [] }))
  let i = 0
  const cycle = () => pool[i++ % pool.length]

  it('skips anything already asked while there is something new', () => {
    expect(nextItem(cycle, [pool[0], pool[1]]).text).toBe('c')
    expect(nextItem(cycle, pool[2]).text).not.toBe('c')
  })

  it('once the pool is used up, still avoids the question just asked', () => {
    for (let k = 0; k < 10; k++) expect(nextItem(cycle, [pool[0], pool[1], pool[2]]).text).not.toBe('c')
  })

  it('takes the first question as it comes', () => {
    expect(nextItem(() => pool[1]).text).toBe('b')
    expect(nextItem(() => pool[1], []).text).toBe('b')
  })
})
