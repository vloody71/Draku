import { describe, expect, it } from 'vitest'
import { PUZZLES, PUZZLE_TAGS } from './puzzles'

/** the answer each multiple-choice puzzle must point at, worked out here independently of the data file */
const EXPECTED: Record<string, string> = {
  overtake: 'Second',
  socks: '3',
  sequence: '42',
  handshakes: String((6 * 5) / 2),
  egg: String((110 - 100) / 2),
  knights: 'A liar, B knight',
  wildfire: 'Day 29',
  chests: 'Chest B',
  flips: '7/8',
  dice: '5/36',
  clock: '7.5°',
  speed: '40 km/h',
  coins: '2',
  caves: '2/3',
  doors: '10',
  potions: '10',
  races: '7', // the standard result, this test doesn't brute-force it
  towers: '14',
}

describe('logic puzzles', () => {
  it('has unique ids and known tags', () => {
    expect(new Set(PUZZLES.map((p) => p.id)).size).toBe(PUZZLES.length)
    for (const p of PUZZLES) expect(PUZZLE_TAGS).toContain(p.tag)
  })

  it('is listed in rating order', () => {
    const ratings = PUZZLES.map((p) => p.rating)
    expect(ratings).toEqual([...ratings].sort((a, b) => a - b))
  })

  it('every tag filter shows at least one puzzle', () => {
    for (const t of PUZZLE_TAGS) expect(PUZZLES.some((p) => p.tag === t)).toBe(true)
  })

  it.each(PUZZLES.map((p) => [p.id, p] as const))('%s is well formed', (_id, p) => {
    expect(p.hints.length).toBeGreaterThanOrEqual(2)
    if (p.lab) {
      expect(p.options).toBeUndefined()
      return
    }
    if (p.solution) expect(p.solution.length).toBeGreaterThanOrEqual(3)
    else expect(p.explain).toBeTypeOf('function')
    expect(p.options!.length).toBeGreaterThanOrEqual(3)
    expect(new Set(p.options).size).toBe(p.options!.length)
    expect(p.options![p.answer!]).toBe(EXPECTED[p.id])
  })

  it('checks some answers by brute force', () => {
    let eight = 0
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === 8) eight++
    expect(`${eight}/36`).toBe(EXPECTED.dice)

    let heads = 0
    for (let i = 0; i < 8; i++) if (i !== 7) heads++ // 7 = TTT
    expect(`${heads}/8`).toBe(EXPECTED.flips)

    // chests, exactly one true label only when the gold is in B
    const fits = ['A', 'B', 'C'].filter((g) => [g === 'A', g !== 'B', g !== 'A'].filter(Boolean).length === 1)
    expect(fits).toEqual(['B'])

    // knights, A says "both liars", keep only the consistent worlds
    const worlds: string[] = []
    for (const a of [true, false]) for (const b of [true, false]) if (a === (!a && !b)) worlds.push(`${a ? 'knight' : 'liar'},${b ? 'knight' : 'liar'}`)
    expect(worlds).toEqual(['liar,knight'])

    // clock at 3:15 and average speed over equal distances
    expect(Math.abs(90 + 15 * 0.5 - 15 * 6)).toBe(7.5)
    expect((2 * 60) / (60 / 30 + 60 / 60)).toBe(40)

    // jugs, shortest path to 4 litres with 3 and 5 is six moves
    const seen = new Map<string, number>([['0,0', 0]])
    const queue: [number, number][] = [[0, 0]]
    let best = -1
    while (queue.length && best < 0) {
      const [a, b] = queue.shift()!
      const d = seen.get(`${a},${b}`)!
      const toB = Math.min(a, 5 - b)
      const toA = Math.min(b, 3 - a)
      for (const [x, y] of [
        [3, b],
        [a, 5],
        [0, b],
        [a, 0],
        [a - toB, b + toB],
        [a + toA, b - toA],
      ] as [number, number][]) {
        if (seen.has(`${x},${y}`)) continue
        seen.set(`${x},${y}`, d + 1)
        if (x === 4 || y === 4) best = d + 1
        queue.push([x, y])
      }
    }
    expect(best).toBe(6)
  })

  it('checks the interview brainteasers by brute force', () => {
    // doors, simulate all 100 walks
    const open = Array<boolean>(101).fill(false)
    for (let walk = 1; walk <= 100; walk++) for (let d = walk; d <= 100; d += walk) open[d] = !open[d]
    expect(String(open.filter(Boolean).length)).toBe(EXPECTED.doors)

    // potions, fewest tasters whose asleep/awake patterns can tell 1,000 potions apart
    let tasters = 0
    while (2 ** tasters < 1000) tasters++
    expect(String(tasters)).toBe(EXPECTED.potions)

    // towers, floors[e][d] = most floors that e eggs and d drops can always resolve
    let drops = 0
    let one = 0
    let two = 0
    while (two < 100) {
      drops++
      two = two + one + 1
      one = one + 1
    }
    expect(String(drops)).toBe(EXPECTED.towers)
  })
})
