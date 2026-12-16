import { describe, expect, test } from 'vitest'
import { zones, type Course, type Method, type Zone } from './course'
import { COURSES } from './catalog'
import { BOTS } from './dragon'
import {
  JUMP_PASS,
  JUMP_SIZE,
  botFor,
  botPace,
  botStakes,
  buildPath,
  clock,
  currentNode,
  jumpCleared,
  jumpMethods,
  jumpSkips,
  mixLevel,
  nodeAfter,
  nodeState,
  parFor,
  raceSeconds,
  speedAfter,
  unpassedIn,
  type PathProgress,
} from './path'

const method = (id: string, zone: Zone): Method => ({ id, zone, title: id, idea: '', make: () => ({ text: '1+1', answer: 2, steps: [] }) })

/** 7 easy lessons, 3 medium, none hard, 1 insane */
const COURSE: Course = {
  id: 'demo',
  skill: 'math',
  zones: zones({ easy: '', medium: '', hard: '', insane: '' }),
  methods: [
    ...['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7'].map((id) => method(id, 'easy')),
    ...['m1', 'm2', 'm3'].map((id) => method(id, 'medium')),
    method('i1', 'insane'),
  ],
}

const fresh = (): PathProgress => ({ lessons: {}, zoneTests: [], nodes: {} })
const passed = (p: PathProgress, ...ids: string[]): PathProgress => ({
  ...p,
  lessons: { ...p.lessons, ...Object.fromEntries(ids.map((id) => [id, { runs: 1, best: 8, bestTime: 60 }])) },
})
const find = (id: string) => buildPath(COURSE).find((n) => n.id === id)!

describe('layout', () => {
  test('practice after every third lesson, speed drill near the middle of a 6+ zone, bot match and checkpoint at the end', () => {
    const order = buildPath(COURSE).map((n) => (n.kind === 'lesson' ? n.method.id : n.kind))
    expect(order).toEqual([
      'e1',
      'e2',
      'e3',
      'practice',
      'speed',
      'e4',
      'e5',
      'e6',
      'practice',
      'e7',
      'bot',
      'checkpoint',
      'm1',
      'm2',
      'm3',
      'practice',
      'bot',
      'checkpoint',
      // the empty hard zone has no nodes at all
      'i1',
      'bot',
      'checkpoint',
    ])
  })

  test('ids are stable and readable', () => {
    const ids = buildPath(COURSE).map((n) => n.id)
    expect(ids).toContain('demo:easy:practice:1')
    expect(ids).toContain('demo:easy:practice:2')
    expect(ids).toContain('demo:easy:speed')
    expect(ids).toContain('demo:medium:bot')
    expect(ids).toContain('demo:insane:checkpoint')
    expect(ids).toContain('demo:easy:lesson:e4')
    expect(buildPath(COURSE).map((n) => n.id)).toEqual(ids)
  })

  test('a practice node goes over the three lessons just before it; the speed drill over the zone so far', () => {
    expect(find('demo:easy:practice:2').methods.map((m) => m.id)).toEqual(['e4', 'e5', 'e6'])
    expect(find('demo:easy:speed').methods.map((m) => m.id)).toEqual(['e1', 'e2', 'e3'])
    expect(find('demo:easy:bot').methods).toHaveLength(7)
  })

  test('speed drill position', () => {
    expect(speedAfter(5)).toBe(-1)
    expect(speedAfter(6)).toBe(3)
    expect(speedAfter(8)).toBe(3)
    expect(speedAfter(9)).toBe(6)
    expect(speedAfter(10)).toBe(6)
  })

  test.each(COURSES.map((c) => [c.id ?? c.skill, c] as const))('%s: every lesson once, unique ids, one checkpoint per zone', (_, c) => {
    const nodes = buildPath(c)
    expect(new Set(nodes.map((n) => n.id)).size).toBe(nodes.length)
    expect(nodes.filter((n) => n.kind === 'lesson')).toHaveLength(c.methods.length)
    expect(nodes.filter((n) => n.kind === 'checkpoint')).toHaveLength(c.zones.length)
    expect(nodes.filter((n) => n.kind === 'bot')).toHaveLength(c.zones.length)
    for (const z of c.zones) {
      const lessons = c.methods.filter((m) => m.zone === z.id).length
      expect(nodes.filter((n) => n.zone === z.id && n.kind === 'practice')).toHaveLength(Math.floor(lessons / 3))
      expect(nodes.filter((n) => n.zone === z.id && n.kind === 'speed')).toHaveLength(lessons >= 6 ? 1 : 0)
    }
  })
})

describe('state', () => {
  test('a special node opens once the lessons before it are passed', () => {
    const p1 = find('demo:easy:practice:1')
    expect(nodeState(COURSE, p1, fresh())).toBe('locked')
    expect(nodeState(COURSE, p1, passed(fresh(), 'e1', 'e2'))).toBe('locked')
    expect(nodeState(COURSE, p1, passed(fresh(), 'e1', 'e2', 'e3'))).toBe('open')
    // the second practice needs all six lessons before it passed, even though it reviews only three
    expect(nodeState(COURSE, find('demo:easy:practice:2'), passed(fresh(), 'e4', 'e5', 'e6'))).toBe('locked')
  })

  test('practice and speed are done at 70%, a bot match once it is won', () => {
    const p = passed(fresh(), 'e1', 'e2', 'e3')
    const prac = find('demo:easy:practice:1')
    expect(nodeState(COURSE, prac, { ...p, nodes: { [prac.id]: { runs: 1, best: 0.625 } } })).toBe('open')
    expect(nodeState(COURSE, prac, { ...p, nodes: { [prac.id]: { runs: 2, best: 0.75 } } })).toBe('done')
    const bot = find('demo:easy:bot')
    const all = passed(fresh(), 'e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7')
    expect(nodeState(COURSE, bot, { ...all, nodes: { [bot.id]: { runs: 1, best: 0.5 } } })).toBe('open')
    expect(nodeState(COURSE, bot, { ...all, nodes: { [bot.id]: { runs: 2, best: 1 } } })).toBe('done')
  })

  test('the checkpoint is open on any open zone and done once the test is passed', () => {
    expect(nodeState(COURSE, find('demo:easy:checkpoint'), fresh())).toBe('open')
    expect(nodeState(COURSE, find('demo:medium:checkpoint'), fresh())).toBe('locked')
    expect(nodeState(COURSE, find('demo:easy:checkpoint'), { ...fresh(), zoneTests: ['demo:easy'] })).toBe('done')
  })

  test('a zone cleared by a test opens its special nodes', () => {
    const p = { ...fresh(), zoneTests: ['demo:easy'] }
    expect(nodeState(COURSE, find('demo:easy:bot'), p)).toBe('open')
    expect(nodeState(COURSE, find('demo:medium:practice:1'), p)).toBe('locked')
  })

  test('the pointer stays in the frontier zone and prefers an open special node before the next lesson', () => {
    expect(currentNode(COURSE, fresh())?.id).toBe('demo:easy:lesson:e1')
    expect(currentNode(COURSE, passed(fresh(), 'e1', 'e2', 'e3'))?.id).toBe('demo:easy:practice:1')
    // after a jump past the easy zone the pointer moves to medium, even though easy lessons are still open
    expect(currentNode(COURSE, { ...fresh(), zoneTests: ['demo:easy'] })?.id).toBe('demo:medium:lesson:m1')
  })

  test('nodeAfter', () => {
    const nodes = buildPath(COURSE)
    expect(nodeAfter(nodes, 'demo:easy:lesson:e3')?.id).toBe('demo:easy:practice:1')
    expect(nodeAfter(nodes, 'demo:insane:checkpoint')).toBeUndefined()
  })
})

describe('jumping ahead', () => {
  test('a jump skips every zone before the target that is not cleared, and draws on their methods', () => {
    const p = fresh()
    expect(jumpSkips(COURSE, 'medium', p)).toEqual(['easy'])
    // the empty hard zone has nothing to clear, so it is never skipped
    expect(jumpSkips(COURSE, 'insane', p)).toEqual(['easy', 'medium'])
    const cleared = { ...p, zoneTests: ['demo:easy'] }
    expect(jumpSkips(COURSE, 'insane', cleared)).toEqual(['medium'])
    expect(jumpMethods(COURSE, ['easy', 'medium']).map((m) => m.id)).toEqual(['e1', 'e2', 'e3', 'e4', 'e5', 'e6', 'e7', 'm1', 'm2', 'm3'])
  })

  test('a passed jump clears the skipped zones and opens the target', () => {
    const p = passed(fresh(), 'e1')
    const skips = jumpSkips(COURSE, 'insane', p)
    const after = { ...p, zoneTests: jumpCleared(COURSE, skips, p) }
    expect(after.zoneTests).toEqual(['demo:easy', 'demo:medium'])
    expect(nodeState(COURSE, find('demo:insane:lesson:i1'), after)).toBe('open')
    // unlocks count only lessons not passed yet
    expect(unpassedIn(COURSE, skips, p)).toBe(9)
    // clearing twice adds nothing twice
    expect(jumpCleared(COURSE, ['easy'], after)).toEqual(after.zoneTests)
  })

  test('the jump test is 15 questions and needs 12', () => {
    expect(JUMP_SIZE).toBe(15)
    expect(JUMP_PASS).toBe(12)
  })

  test('the level of a mixed test is the average zone rating of its methods', () => {
    expect(mixLevel(COURSE, jumpMethods(COURSE, ['easy']))).toBe(800)
    // 7 at 800 and 3 at 1050
    expect(mixLevel(COURSE, jumpMethods(COURSE, ['easy', 'medium']))).toBe(875)
  })
})

describe('timing and bots', () => {
  test('par grows with the zone, and taught sets get longer', () => {
    const [math] = COURSES
    expect(parFor(math, 'easy', 10)).toBe(80)
    expect(parFor(math, 'insane', 10)).toBeGreaterThan(parFor(math, 'easy', 10))
    expect(parFor(math, 'easy', 10, true)).toBe(120)
  })

  test('races last between 90 seconds and 3 minutes', () => {
    for (const c of COURSES)
      for (const z of c.zones) {
        const s = raceSeconds(c, z.id)
        expect(s).toBeGreaterThanOrEqual(90)
        expect(s).toBeLessThanOrEqual(180)
        expect(s % 15).toBe(0)
      }
  })

  test('the bot is the one rated nearest the zone, and a stronger bot answers faster', () => {
    expect(botFor(800).id).toBe('ember')
    expect(botFor(1050).id).toBe('cinder')
    expect(botFor(1300).id).toBe('pyra')
    expect(botFor(1550).id).toBe('obsidian')
    const [math] = COURSES
    const pyra = BOTS.find((b) => b.id === 'pyra')!
    const obsidian = BOTS.find((b) => b.id === 'obsidian')!
    expect(botPace(math, 'hard', pyra)).toBeCloseTo(12)
    expect(botPace(math, 'hard', obsidian)).toBeLessThan(botPace(math, 'hard', pyra))
  })

  test('stakes: a win gains, a loss costs, and a repeat win earns less', () => {
    const me = { rating: 800, sessions: 20, streak: 0 }
    const bot = botFor(800)
    const s = botStakes(me, bot, 0)
    expect(s.win).toBeGreaterThan(0)
    expect(s.loss).toBeLessThan(0)
    expect(s.draw).toBeLessThan(s.win)
    expect(botStakes(me, bot, 3).win).toBeLessThan(s.win)
  })

  test('clock', () => {
    expect(clock(80)).toBe('1:20')
    expect(clock(9)).toBe('0:09')
    expect(clock(-3)).toBe('0:00')
  })
})
