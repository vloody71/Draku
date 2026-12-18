import { describe, expect, it } from 'vitest'
import { lessonState, methodsIn, zoneKey, type Figure, type Item, type Progress, type Tile } from './course'
import { FIGURES, RING, tileKey, tileLabel } from './figures'
import { MATH } from './methods'
import { PROB } from './prob'
import { NUMBERS, build as seq } from './sequences'
import { hydrate } from './store'

/*
 * Figures. Each rule is re-read here from the finished picture, without using the builder's parameters.
 * A validator takes the figure with one candidate tile dropped into the gap and says whether the rule holds.
 * A question is sound when exactly one of its options passes, and it is the marked answer.
 */

type ShapeTile = Extract<Tile, { kind: 'shape' }>
type DotTile = Extract<Tile, { kind: 'dots' }>
const mod = (x: number, m: number) => ((x % m) + m) % m
const same = <T>(xs: T[]) => xs.every((x) => x === xs[0])
const fillIn = (f: Figure, t: Tile) => f.tiles.map((x) => x ?? t)
const shapes = (ts: Tile[]) => ts as ShapeTile[]
const boards = (ts: Tile[]) => ts as DotTile[]
const allShapes = (ts: Tile[]) => ts.every((t) => t.kind === 'shape')
const allDots = (ts: Tile[]) => ts.every((t) => t.kind === 'dots')
const rows = <T>(xs: T[]) => [xs.slice(0, 3), xs.slice(3, 6), xs.slice(6, 9)]
const cols = <T>(xs: T[]) => [0, 1, 2].map((c) => [xs[c], xs[c + 3], xs[c + 6]])
const distinct3 = <T>(xs: T[]) => new Set(xs).size === 3
const steps = (xs: number[], m?: number) => xs.slice(1).map((x, i) => (m ? mod(x - xs[i], m) : x - xs[i]))
const ringAt = (t: DotTile) => t.on.map((c) => RING.indexOf(c))

const RULES: Record<string, (ts: Tile[]) => boolean> = {
  'f-turn': (ts) =>
    allShapes(ts) &&
    same(
      steps(
        shapes(ts).map((t) => t.rot),
        360,
      ),
    ) &&
    same(shapes(ts).map((t) => `${t.shape}${t.n}${t.fill}`)),
  'f-count': (ts) => allShapes(ts) && same(steps(shapes(ts).map((t) => t.n))) && same(shapes(ts).map((t) => `${t.shape}${t.rot}${t.fill}`)),
  'f-cycle': (ts) => {
    const keys = ts.map(tileKey)
    // the shortest loop that explains the tiles that were shown
    const shown = keys.slice(0, -1)
    const p = [1, 2, 3, 4].find((q) => shown.every((k, i) => i < q || k === shown[i - q]))!
    return keys[keys.length - 1] === keys[keys.length - 1 - p]
  },
  'f-dot-walk': (ts) =>
    allDots(ts) &&
    boards(ts).every((t) => t.on.length === 1 && RING.includes(t.on[0])) &&
    same(
      steps(
        boards(ts).map((t) => ringAt(t)[0]),
        8,
      ),
    ),
  'f-two-rules': (ts) => {
    if (!allShapes(ts)) return false
    const s = shapes(ts)
    const turning = same(
      steps(
        s.map((t) => t.rot),
        360,
      ),
    )
    const counting = same(steps(s.map((t) => t.n))) && same(s.map((t) => t.fill))
    const shading = same(s.map((t) => t.n)) && s.every((t, i) => i < 2 || t.fill === s[i - 2].fill) && s[0].fill !== s[1].fill
    return turning && (counting || shading)
  },
  'f-grid-rows': (ts) =>
    allShapes(ts) && rows(shapes(ts)).every((r) => same(r.map((t) => `${t.shape}${t.fill}`))) && cols(shapes(ts)).every((c) => same(c.map((t) => t.n))),
  'f-latin': (ts) =>
    allShapes(ts) &&
    same(shapes(ts).map((t) => `${t.n}${t.fill}`)) &&
    [...rows(shapes(ts)), ...cols(shapes(ts))].every((line) => distinct3(line.map((t) => t.shape))),
  'f-overlay': (ts) =>
    allDots(ts) &&
    rows(boards(ts)).every(([a, b, c]) => [0, 1, 2, 3, 4, 5, 6, 7, 8].every((cell) => c.on.includes(cell) === (a.on.includes(cell) || b.on.includes(cell)))),
  'f-cancel': (ts) =>
    allDots(ts) &&
    rows(boards(ts)).every(([a, b, c]) => [0, 1, 2, 3, 4, 5, 6, 7, 8].every((cell) => c.on.includes(cell) === (a.on.includes(cell) !== b.on.includes(cell)))),
  'f-three-rules': (ts) =>
    allShapes(ts) &&
    [...rows(shapes(ts)), ...cols(shapes(ts))].every((line) => distinct3(line.map((t) => t.shape)) && distinct3(line.map((t) => t.fill))) &&
    cols(shapes(ts)).every((c) => same(c.map((t) => t.n))),
  'f-two-dots': (ts) => {
    if (!allDots(ts) || !boards(ts).every((t) => t.on.length === 2 && t.on.every((c) => RING.includes(c)))) return false
    const frames = boards(ts).map((t) => ringAt(t).sort().join())
    // any pair of starting cells and constant speeds that reproduces every frame
    for (const x0 of ringAt(boards(ts)[0]))
      for (const y0 of ringAt(boards(ts)[0]))
        for (let sx = 0; sx < 8; sx++)
          for (let sy = 0; sy < 8; sy++) if (x0 !== y0 && frames.every((f, i) => [mod(x0 + i * sx, 8), mod(y0 + i * sy, 8)].sort().join() === f)) return true
    return false
  },
  'f-growing-turn': (ts) => {
    if (!allShapes(ts)) return false
    const turns = steps(
      shapes(ts).map((t) => t.rot),
      360,
    )
    const growth = steps(turns, 360)
    return same(growth) && (growth[0] === 45 || growth[0] === 315)
  },
  'f-slow-turn': (ts) => {
    if (!allShapes(ts)) return false
    const turns = steps(
      shapes(ts).map((t) => t.rot),
      360,
    )
    return same(turns) && (turns[0] === 45 || turns[0] === 315) && same(shapes(ts).map((t) => `${t.shape}${t.n}${t.fill}`))
  },
  'f-bounce': (ts) => {
    if (!allShapes(ts) || !same(shapes(ts).map((t) => `${t.shape}${t.rot}${t.fill}`))) return false
    const ns = shapes(ts).map((t) => t.n)
    if (!ns.every((n) => n >= 1 && n <= 3)) return false
    const moves = steps(ns)
    // a step of one each time, forced inwards at 1 and 3, and unchanged in between
    return moves.every((s, i) => Math.abs(s) === 1 && (ns[i] === 1 ? s === 1 : ns[i] === 3 ? s === -1 : i === 0 || s === moves[i - 1]))
  },
  'f-turn-grid': (ts) => {
    if (!allShapes(ts) || !same(shapes(ts).map((t) => `${t.shape}${t.n}${t.fill}`))) return false
    const rot = (r: number, c: number) => shapes(ts)[r * 3 + c].rot
    const across = mod(rot(0, 1) - rot(0, 0), 360)
    const down = mod(rot(1, 0) - rot(0, 0), 360)
    return (
      [0, 1, 2].every((r) => [0, 1].every((c) => mod(rot(r, c + 1) - rot(r, c), 360) === across)) &&
      [0, 1, 2].every((c) => [0, 1].every((r) => mod(rot(r + 1, c) - rot(r, c), 360) === down))
    )
  },
  'f-pile': (ts) => {
    if (!allDots(ts) || !boards(ts).every((t, i) => t.on.length === i + 1 && t.on.every((c) => RING.includes(c)))) return false
    const b = boards(ts)
    // every tile keeps the dots of the one before and adds one, which moves round the ring by the same amount each time
    if (!b.slice(1).every((t, i) => b[i].on.every((c) => t.on.includes(c)))) return false
    const at = [ringAt(b[0])[0], ...b.slice(1).map((t, i) => RING.indexOf(t.on.find((c) => !b[i].on.includes(c))!))]
    return same(steps(at, 8))
  },
  'f-sum-row': (ts) =>
    allShapes(ts) &&
    rows(shapes(ts)).every(([a, b, c]) => same([a, b, c].map((t) => `${t.shape}${t.fill}${t.rot}`)) && c.n === a.n + b.n),
  'f-ring-spin': (ts) => {
    if (!allDots(ts) || !boards(ts).every((t) => t.on.length === 3 && t.on.every((c) => RING.includes(c)))) return false
    const sets = boards(ts).map((t) => ringAt(t))
    // one turn of the whole group, the same for every pair of neighbouring tiles
    return [1, 2, 3, 4, 5, 6, 7].some((k) =>
      sets.slice(1).every(
        (s, i) =>
          sets[i]
            .map((x) => mod(x + k, 8))
            .sort()
            .join() === [...s].sort().join(),
      ),
    )
  },
  'f-subtract': (ts) =>
    allDots(ts) &&
    rows(boards(ts)).every(([a, b, c]) => [0, 1, 2, 3, 4, 5, 6, 7, 8].every((cell) => c.on.includes(cell) === (a.on.includes(cell) && !b.on.includes(cell)))),
  'f-alt-turn': (ts) => {
    if (!allShapes(ts) || !same(shapes(ts).map((t) => `${t.shape}${t.n}${t.fill}`))) return false
    const turns = steps(
      shapes(ts).map((t) => t.rot),
      360,
    )
    return turns[0] !== turns[1] && turns.every((x, i) => i < 2 || x === turns[i - 2])
  },
}

describe('figure patterns', () => {
  it('has five lessons in each of four zones, and a rule checker for every one', () => {
    expect(FIGURES.zones.map((z) => methodsIn(FIGURES, z.id).length)).toEqual([5, 5, 5, 5])
    expect(FIGURES.methods.map((m) => m.id).sort()).toEqual(Object.keys(RULES).sort())
  })

  it.each(FIGURES.methods.map((m) => [m.id, m] as const))('%s: exactly one option completes the pattern, and it is the marked one', (id, m) => {
    for (let i = 0; i < 400; i++) {
      const it = m.make()
      const { figure, options } = it as Required<Pick<Item, 'figure' | 'options'>>
      expect(options).toHaveLength(4)
      expect(new Set(options.map(tileKey)).size).toBe(4)
      expect(figure.tiles.filter((t) => t === null)).toHaveLength(1)
      const passing = options.map((o, k) => (RULES[id](fillIn(figure, o)) ? k : -1)).filter((k) => k >= 0)
      expect(passing, `${id}: ${options.map(tileLabel).join(' | ')}`).toEqual([it.answer])
      expect(it.steps.length).toBeGreaterThanOrEqual(3)
      // no tile draws more copies than the renderer has places for
      for (const t of [...figure.tiles, ...options]) if (t?.kind === 'shape') expect([1, 2, 3, 4]).toContain(t.n)
    }
  })

  it('describes tiles in words', () => {
    expect(tileLabel({ kind: 'shape', shape: 'circle', n: 1, rot: 0, fill: 'solid' })).toBe('one solid circle')
    expect(tileLabel({ kind: 'shape', shape: 'square', n: 3, rot: 0, fill: 'line' })).toBe('3 outlined squares')
    expect(tileLabel({ kind: 'shape', shape: 'arrow', n: 1, rot: 270, fill: 'solid' })).toBe('one solid arrow pointing left')
    expect(tileLabel({ kind: 'dots', side: 3, on: [0, 4] })).toBe('a board with 2 dots at 1, 5')
  })
})

/* Numbers. Each solver continues the sequence from the printed terms alone */

const terms = (it: Item) => it.text.replace(', ?', '').split(', ').map(Number)
const last = (t: number[], k = 1) => t[t.length - k]
const gaps = (t: number[]) => t.slice(1).map((x, i) => x - t[i])
/** continue a polynomial sequence by extending its difference table */
const extend = (t: number[]): number => (t.every((x) => x === t[0]) ? t[0] : last(t) + extend(gaps(t)))

const SOLVE: Record<string, (t: number[]) => number> = {
  'n-add': (t) => last(t) + (t[1] - t[0]),
  'n-ratio': (t) => last(t) * (t[1] / t[0]),
  'n-two-step': (t) => last(t) + gaps(t)[gaps(t).length - 2],
  'n-growing': extend,
  'n-squares': extend,
  'n-interleave': (t) => last(t, 2) + (last(t, 2) - last(t, 4)),
  'n-sum-two': (t) => last(t) + last(t, 2),
  'n-mul-add': (t) => {
    const m = (t[2] - t[1]) / (t[1] - t[0])
    return last(t) * m + (t[1] - m * t[0])
  },
  'n-alt-ops': (t) => last(t) + (t[2] - t[1]),
  'n-gap-ratio': (t) => last(t) + last(gaps(t)) * (last(gaps(t)) / last(gaps(t), 2)),
  'n-factor': (t) => last(t) * (last(t) / last(t, 2) + 1),
  'n-cubes': extend,
  'n-loop': (t) => {
    // the shortest loop that explains the printed terms, then the term that many places back
    const p = [1, 2, 3, 4].find((q) => t.every((x, i) => i < q || x === t[i - q]))!
    return t[t.length - p]
  },
  'n-three-steps': (t) => last(t) + gaps(t)[gaps(t).length - 3],
  'n-shrinking': extend,
  'n-interleave-mul': (t) => last(t, 2) * (last(t, 2) / last(t, 4)),
  'n-sum-three': (t) => last(t) + last(t, 2) + last(t, 3),
  'n-alt-ratio': (t) => last(t) * (last(t, 2) / last(t, 3)),
  'n-double-plus': (t) => 2 * last(t) + last(t, 2),
  'n-sum-squares': extend,
}

describe('number patterns', () => {
  it('has five lessons in each of four zones, and a solver for every one', () => {
    expect(NUMBERS.zones.map((z) => methodsIn(NUMBERS, z.id).length)).toEqual([5, 5, 5, 5])
    expect(NUMBERS.methods.map((m) => m.id).sort()).toEqual(Object.keys(SOLVE).sort())
  })

  it.each(NUMBERS.methods.map((m) => [m.id, m] as const))('%s: the answer continues the printed terms', (id, m) => {
    for (let i = 0; i < 400; i++) {
      const it = m.make()
      const t = terms(it)
      expect(t.length, it.text).toBeGreaterThanOrEqual(4)
      expect(
        t.every((x) => Number.isInteger(x) && x >= 0),
        it.text,
      ).toBe(true)
      expect(it.answer, it.text).toBe(SOLVE[id](t))
      expect(Number.isInteger(it.answer) && it.answer > 0 && it.answer < 100000, it.text).toBe(true)
      expect(it.steps[it.steps.length - 1].endsWith(`= ${it.answer}`), `${it.text} | ${it.steps.join(' | ')}`).toBe(true)
    }
  })

  it('known sequences', () => {
    expect(seq.sumOfTwo(1, 1).answer).toBe(13) // 1 1 2 3 5 8 → 13
    expect(seq.powers(1, 0, 2).answer).toBe(36)
    expect(seq.powers(1, 0, 3).answer).toBe(216)
    expect(seq.growingFactor(1, 1).answer).toBe(120) // 1 1 2 6 24 → 120
    expect(seq.growing(1, 1, 1).text).toBe('1, 2, 4, 7, 11, ?')
    expect(seq.growing(1, 1, 1).answer).toBe(16)
    expect(seq.ratio(3, 2).text).toBe('3, 6, 12, 24, ?')
    expect(seq.altOps(1, 2, 1).text).toBe('1, 2, 3, 6, 7, 14, ?')
    expect(seq.altOps(1, 2, 1).answer).toBe(15)
    expect(seq.interleave(1, 2, 30, -3).text).toBe('1, 30, 3, 27, 5, 24, ?')
    expect(seq.interleave(1, 2, 30, -3).answer).toBe(7)
    expect(seq.loop([4, 9, 2]).text).toBe('4, 9, 2, 4, 9, 2, 4, ?')
    expect(seq.loop([4, 9, 2]).answer).toBe(9)
    expect(seq.threeSteps(1, [2, 5, 3]).text).toBe('1, 3, 8, 11, 13, 18, 21, ?')
    expect(seq.threeSteps(1, [2, 5, 3]).answer).toBe(23)
    expect(seq.shrinking(1, 6, 1).text).toBe('1, 7, 12, 16, 19, ?')
    expect(seq.shrinking(1, 6, 1).answer).toBe(21)
    expect(seq.interleaveMul(1, 2, 30, 4).text).toBe('1, 30, 2, 34, 4, 38, ?')
    expect(seq.interleaveMul(1, 2, 30, 4).answer).toBe(8)
    expect(seq.sumOfThree(1, 1, 1).text).toBe('1, 1, 1, 3, 5, 9, ?')
    expect(seq.sumOfThree(1, 1, 1).answer).toBe(17)
    expect(seq.altRatio(1, 2, 3).text).toBe('1, 2, 6, 12, 36, 72, ?')
    expect(seq.altRatio(1, 2, 3).answer).toBe(216)
    expect(seq.doublePlus(1, 2).text).toBe('1, 2, 5, 12, 29, 70, ?')
    expect(seq.doublePlus(1, 2).answer).toBe(169)
    expect(seq.sumSquares(1, 1).text).toBe('1, 2, 6, 15, 31, 56, ?')
    expect(seq.sumSquares(1, 1).answer).toBe(92)
  })
})

describe('two courses under one skill', () => {
  it('keep separate progress and never share an id with another course', () => {
    const ids = [...FIGURES.methods, ...NUMBERS.methods, ...MATH.methods, ...PROB.methods].map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(zoneKey(FIGURES, 'easy')).toBe('figures:easy')
    expect(zoneKey(NUMBERS, 'easy')).toBe('numbers:easy')
    const p: Progress = { lessons: {}, zoneTests: ['figures:easy'] }
    expect(lessonState(FIGURES, methodsIn(FIGURES, 'medium')[0], p)).toBe('open')
    expect(lessonState(NUMBERS, methodsIn(NUMBERS, 'medium')[0], p)).toBe('locked')
  })

  it('old saves load without the new record', () => {
    expect(hydrate(JSON.stringify({ name: 'Max', bestPatterns: 9 })).bestFigures).toBeNull()
  })
})
