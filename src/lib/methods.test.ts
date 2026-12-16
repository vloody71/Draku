import { describe, expect, it } from 'vitest'
import * as course from './course'
import { LESSON_PASS, type Method, type Progress, type Zone } from './course'
import { FIRM_METHODS, MATH, firmItem } from './methods'
import { hydrate } from './store'

const METHODS = MATH.methods
const ZONES = MATH.zones
const methodsIn = (z: Zone) => course.methodsIn(MATH, z)
const lessonState = (m: Method, p: Progress) => course.lessonState(MATH, m, p)
const currentLesson = (p: Progress) => course.currentLesson(MATH, p)
const zoneCleared = (z: Zone, p: Progress) => course.zoneCleared(MATH, z, p)
const zoneOpen = (z: Zone, p: Progress) => course.zoneOpen(MATH, z, p)
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
const unsup = (s: string) => Number([...s].map((c) => SUP.indexOf(c)).join(''))
const round = (x: number, dp: number) => Number(x.toFixed(dp))

/** work the answer out from the question text alone, independently of the generator */
function solve(text: string): number {
  let m: RegExpMatchArray | null
  if ((m = text.match(/^([\d.]+) ([+−×÷]) ([\d.]+)$/))) {
    const a = Number(m[1])
    const b = Number(m[3])
    return round({ '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]]!, 4)
  }
  if ((m = text.match(/^(\d+(?:\.\d+)?)([⁰¹²³⁴⁵⁶⁷⁸⁹]+)$/))) return round(Number(m[1]) ** unsup(m[2]), 4)
  if ((m = text.match(/^(\d+)% of (\d+)$/))) return round((Number(m[1]) * Number(m[2])) / 100, 4)
  if ((m = text.match(/^(\d+)\/(\d+) as a %$/))) return round((100 * Number(m[1])) / Number(m[2]), 4)
  if ((m = text.match(/^(\d+)\/(\d+) as a %, to 1 d\.p\.$/))) return round((100 * Number(m[1])) / Number(m[2]), 1)
  if ((m = text.match(/^√(\d+), to 1 d\.p\.$/))) return round(Math.sqrt(Number(m[1])), 1)
  if ((m = text.match(/^Rule of 72: years to double at (\d+)% a year$/))) return 72 / Number(m[1])
  if ((m = text.match(/^Rule of 72: yearly growth, in %, that doubles money in (\d+) years$/))) return 72 / Number(m[1])
  if ((m = text.match(/^Rule of 72: years to grow (\d+) times over at (\d+)% a year$/))) return (Math.log2(Number(m[1])) * 72) / Number(m[2])
  if ((m = text.match(/^∛(\d+)$/))) return Math.round(Math.cbrt(Number(m[1])))
  if ((m = text.match(/^Up (\d+)%, then down (\d+)%: final value as a % of the start$/))) return round((100 + Number(m[1])) * (1 - Number(m[2]) / 100), 4)
  throw new Error(`no solver for "${text}"`)
}

describe('quick-maths methods', () => {
  it('has lessons in each of four zones, with unique ids', () => {
    expect(ZONES.map((z) => methodsIn(z.id).length)).toEqual([10, 10, 10, 8])
    expect(new Set(METHODS.map((m) => m.id)).size).toBe(METHODS.length)
  })

  it.each(METHODS.map((m) => [m.id, m] as const))('%s: answers match the question and the steps reach them', (_id, m) => {
    for (let i = 0; i < 300; i++) {
      const it = m.make()
      expect(it.answer, it.text).toBeCloseTo(solve(it.text), 6)
      expect(Number.isFinite(it.answer)).toBe(true)
      expect(it.steps.length).toBeGreaterThanOrEqual(2)
      // the worked steps must actually arrive at the answer
      expect(
        it.steps.some((s) => s.includes(String(it.answer))),
        `${it.text} → ${it.steps.join(' | ')}`,
      ).toBe(true)
      // nothing a player cannot type, so at most two decimals
      expect(round(it.answer, 2)).toBe(it.answer)
    }
  })

  it('numerical-test questions are solvable from their text', () => {
    for (let i = 0; i < 500; i++) {
      const it = firmItem()
      expect(it.answer, it.text).toBeCloseTo(solve(it.text), 6)
    }
  })

  it.each(FIRM_METHODS.map((m) => [m.id, m] as const))('%s: has written steps that reach the answer', (id, m) => {
    for (let i = 0; i < 300; i++) {
      const it = m.make()
      expect(it.answer, it.text).toBeCloseTo(solve(it.text), 6)
      expect(it.steps.length).toBeGreaterThanOrEqual(2)
      expect(it.steps[it.steps.length - 1].includes(String(it.answer)), `${it.text} → ${it.steps.join(' | ')}`).toBe(true)
      // every number written in the steps is tidy, with no floating-point tails
      expect(/\d\.\d{3,}/.test(it.steps.join(' ')), it.steps.join(' | ')).toBe(false)
    }
    expect(firmItem().from).toMatch(/^firm-/)
    expect(id).toMatch(/^firm-/)
  })
})

describe('path progress', () => {
  const empty: Progress = { lessons: {}, zoneTests: [] }
  const pass = (...ids: string[]): Progress['lessons'] => Object.fromEntries(ids.map((id) => [id, { runs: 1, best: LESSON_PASS, bestTime: 60 }]))

  it('starts with only the first lesson open', () => {
    expect(METHODS.map((m) => lessonState(m, empty)).filter((s) => s === 'open')).toHaveLength(1)
    expect(currentLesson(empty)?.id).toBe(METHODS[0].id)
    expect(zoneOpen('medium', empty)).toBe(false)
  })

  it('a pass opens the next lesson, a fail does not', () => {
    const [first, second, third] = methodsIn('easy')
    const failed: Progress = { lessons: { [first.id]: { runs: 3, best: LESSON_PASS - 1, bestTime: null } }, zoneTests: [] }
    expect(lessonState(second, failed)).toBe('locked')
    const passed: Progress = { lessons: pass(first.id), zoneTests: [] }
    expect(lessonState(first, passed)).toBe('done')
    expect(lessonState(second, passed)).toBe('open')
    expect(lessonState(third, passed)).toBe('locked')
  })

  it('clearing a zone by lessons opens the next zone', () => {
    const p: Progress = { lessons: pass(...methodsIn('easy').map((m) => m.id)), zoneTests: [] }
    expect(zoneCleared('easy', p)).toBe(true)
    expect(zoneOpen('medium', p)).toBe(true)
    expect(currentLesson(p)?.id).toBe(methodsIn('medium')[0].id)
  })

  it('a test-out opens every lesson in the zone and the zone after it', () => {
    const p: Progress = { lessons: {}, zoneTests: ['math:hard'] }
    expect(zoneOpen('insane', p)).toBe(true)
    expect(lessonState(methodsIn('insane')[0], p)).toBe('open')
    expect(lessonState(methodsIn('insane')[1], p)).toBe('locked')
    // the hard zone itself is still shut until medium is cleared
    expect(lessonState(methodsIn('hard')[3], p)).toBe('locked')
    const q: Progress = { lessons: {}, zoneTests: ['math:easy'] }
    expect(methodsIn('easy').every((m) => lessonState(m, q) === 'open')).toBe(true)
  })

  it('a zone with a passed lesson stays open when an earlier zone gains a new lesson', () => {
    const easy = methodsIn('easy')
      .map((m) => m.id)
      .filter((id) => id !== 'pct-zeros')
    const [m1, m2, m3] = methodsIn('medium')
    const p: Progress = { lessons: pass(...easy, m1.id), zoneTests: [] }
    expect(zoneOpen('medium', p)).toBe(true)
    expect(lessonState(m2, p)).toBe('open')
    expect(lessonState(m3, p)).toBe('locked')
    expect(currentLesson(p)?.id).toBe('pct-zeros')
  })

  it('saves from before the course existed load with empty progress', () => {
    const old = hydrate(JSON.stringify({ name: 'Max', elo: { math: 1200 } }))
    expect(old.lessons).toEqual({})
    expect(old.zoneTests).toEqual([])
    expect(old.bestFirm).toBeNull()
    expect(currentLesson(old)?.id).toBe(METHODS[0].id)
  })
})
