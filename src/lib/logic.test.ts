import { describe, expect, it } from 'vitest'
import { LOGIC_ZONES, TOOLS, TOOL_EXAMPLES, currentPuzzle, logicZoneOpen, puzzleOfTheDay, puzzleState, puzzlesIn, zoneOf, type LogicProgress } from './logic'
import { PUZZLES } from './puzzles'

const none: LogicProgress = { solved: [], attempted: [] }
const byId = (id: string) => PUZZLES.find((p) => p.id === id)!

describe('logic path', () => {
  it('puts every puzzle in exactly one zone, and no zone is empty', () => {
    const sizes = LOGIC_ZONES.map((z) => puzzlesIn(z.id).length)
    expect(sizes.every((n) => n >= 4)).toBe(true)
    expect(sizes.reduce((a, b) => a + b)).toBe(PUZZLES.length)
    // zones follow the rating order of the list
    expect(PUZZLES.map((p) => LOGIC_ZONES.indexOf(zoneOf(p)))).toEqual([...PUZZLES.map((p) => LOGIC_ZONES.indexOf(zoneOf(p)))].sort())
  })

  it('starts with only the first puzzle open', () => {
    expect(PUZZLES.filter((p) => puzzleState(p, none) === 'open').map((p) => p.id)).toEqual([PUZZLES[0].id])
    expect(currentPuzzle(none)?.id).toBe(PUZZLES[0].id)
    expect(logicZoneOpen('medium', none)).toBe(false)
  })

  it('a miss still opens the next puzzle, and stays replayable', () => {
    const [a, b, c] = puzzlesIn('easy')
    const s: LogicProgress = { solved: [], attempted: [a.id] }
    expect(puzzleState(a, s)).toBe('missed')
    expect(puzzleState(b, s)).toBe('open')
    expect(puzzleState(c, s)).toBe('locked')
    expect(currentPuzzle(s)?.id).toBe(b.id)
    // solving it later on a replay turns it into done
    expect(puzzleState(a, { solved: [a.id], attempted: [a.id] })).toBe('done')
  })

  it('a zone opens when every puzzle before it has been tried', () => {
    const easy = puzzlesIn('easy').map((p) => p.id)
    const allButOne: LogicProgress = { solved: easy.slice(1), attempted: easy.slice(1) }
    expect(logicZoneOpen('medium', allButOne)).toBe(false)
    const all: LogicProgress = { solved: easy.slice(0, 2), attempted: easy }
    expect(logicZoneOpen('medium', all)).toBe(true)
    expect(puzzleState(puzzlesIn('medium')[0], all)).toBe('open')
    expect(logicZoneOpen('hard', all)).toBe(false)
  })

  it('saves from the old flat list keep working', () => {
    // someone who had solved a hard puzzle before the path existed
    const s: LogicProgress = { solved: ['caves'], attempted: ['caves'] }
    expect(puzzleState(byId('caves'), s)).toBe('done')
    expect(currentPuzzle(s)?.id).toBe(PUZZLES[0].id)
  })

  it('the puzzle of the day is stable for a day and prefers unsolved, open puzzles', () => {
    expect(puzzleOfTheDay(none, 20000).id).toBe(puzzleOfTheDay(none, 20000).id)
    expect(puzzleOfTheDay(none, 20000).id).toBe(PUZZLES[0].id)
    const everything: LogicProgress = { solved: PUZZLES.map((p) => p.id), attempted: PUZZLES.map((p) => p.id) }
    expect(PUZZLES).toContain(puzzleOfTheDay(everything, 20003))
  })
})

describe('thinking tools', () => {
  it('each has two worked examples and points at real puzzles', () => {
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length)
    for (const t of TOOLS) {
      expect(TOOL_EXAMPLES[t.id]).toHaveLength(2)
      for (const e of TOOL_EXAMPLES[t.id]) expect(e.steps.length).toBeGreaterThanOrEqual(3)
      expect(t.puzzles.length).toBeGreaterThanOrEqual(1)
      for (const id of t.puzzles) expect(byId(id), id).toBeDefined()
      // "Another example" really changes the card
      expect(t.make().text).not.toBe(t.make().text)
    }
  })

  it('no puzzle is claimed by two tools', () => {
    const claimed = TOOLS.flatMap((t) => t.puzzles)
    expect(new Set(claimed).size).toBe(claimed.length)
  })

  it('worked examples are right, checked by brute force', () => {
    const ans = (tool: string, i: number) => TOOL_EXAMPLES[tool][i].answer

    // marbles: 3 colours of 5
    expect(ans('worst-case', 0)).toBe(3 + 1)
    expect(ans('worst-case', 1)).toBe(10 + 1)

    for (let x = 0; x < 50; x++) if (x * 2 + 6 === 20) expect(ans('backwards', 0)).toBe(x)
    expect(ans('backwards', 1) / 2 / 2 / 2).toBe(5)

    // matches between 5 teams; diagonals of a hexagon (pairs of corners that are not neighbours)
    let matches = 0
    let diagonals = 0
    for (let a = 0; a < 6; a++)
      for (let b = a + 1; b < 6; b++) {
        if (b < 5) matches++
        if (b - a !== 1 && b - a !== 5) diagonals++
      }
    expect(ans('double-count', 0)).toBe(matches)
    expect(ans('double-count', 1)).toBe(diagonals)

    // knights: A says "B is a liar", B says "we are the same kind"
    const worlds: number[] = []
    for (const a of [true, false]) for (const b of [true, false]) if (a === !b && b === (a === b)) worlds.push(Number(a) + Number(b))
    expect(worlds).toEqual([ans('assume-test', 0)])
    // vase: Ann "Bea did it", Bea "not me", Cy "not me"; exactly one true
    const culprits = [1, 2, 3].filter((c) => [c === 2, c !== 2, c !== 3].filter(Boolean).length === 1)
    expect(culprits).toEqual([ans('assume-test', 1)])

    expect(ans('list-outcomes', 0)).toBe(['HH', 'HT', 'TH', 'TT'].filter((o) => o.split('H').length === 2).length / 4)
    expect(ans('list-outcomes', 1)).toBeCloseTo(6 / 36)

    // guessing 1..100: g guesses can cover 2^g − 1 numbers; weighing: 3^w coins
    let g = 0
    while (2 ** g - 1 < 100) g++
    expect(ans('split-tests', 0)).toBe(g)
    let w = 0
    while (3 ** w < 27) w++
    expect(ans('split-tests', 1)).toBe(w)

    expect(ans('concrete', 0)).toBe(100 * 1.5 * 0.5)
    expect(ans('concrete', 1)).toBe(12 / (6 / 2 + 6 / 6))

    // jugs: fewest moves to leave `target` litres in either jug
    const fewest = (x: number, y: number, target: number) => {
      const seen = new Map<string, number>([['0,0', 0]])
      const queue: [number, number][] = [[0, 0]]
      while (queue.length) {
        const [a, b] = queue.shift()!
        const d = seen.get(`${a},${b}`)!
        const toB = Math.min(a, y - b)
        const toA = Math.min(b, x - a)
        for (const [p, q] of [[x, b], [a, y], [0, b], [a, 0], [a - toB, b + toB], [a + toA, b - toA]] as [number, number][]) {
          if (seen.has(`${p},${q}`)) continue
          if (p === target || q === target) return d + 1
          seen.set(`${p},${q}`, d + 1)
          queue.push([p, q])
        }
      }
      return -1
    }
    expect(ans('states', 0)).toBe(fewest(9, 4, 1))
    expect(ans('states', 1)).toBe(fewest(3, 5, 1))
  })
})
