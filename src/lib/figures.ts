/**
 * Figure patterns, non-numeric questions answered by picking a tile.
 * Builders are pure functions of their parameters (only the order of the options is random),
 * so tests can check each one against an independent reading of the rule.
 */
import { made, zones, type Course, type Figure, type Fill, type Item, type Method, type Shape, type Tile } from './course'
import { random } from './rng'

const ri = (a: number, b: number) => Math.floor(random() * (b - a + 1)) + a
const pick = <T>(xs: readonly T[]): T => xs[ri(0, xs.length - 1)]
const shuffle = <T>(xs: readonly T[]): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const mod = (x: number, m: number) => ((x % m) + m) % m

export const PLAIN: Shape[] = ['circle', 'square', 'triangle', 'diamond']
export const FILLS: Fill[] = ['solid', 'line', 'half']
/** the eight outer cells of a 3×3 board, clockwise from the top left */
export const RING = [0, 1, 2, 5, 8, 7, 6, 3]

type ShapeTile = Extract<Tile, { kind: 'shape' }>
const sh = (shape: Shape, n = 1, rot = 0, fill: Fill = 'solid'): ShapeTile => ({ kind: 'shape', shape, n, rot: mod(rot, 360), fill })
const dots = (on: number[], side = 3): Tile => ({ kind: 'dots', side, on: [...new Set(on)].sort((a, b) => a - b) })

export const tileKey = (t: Tile) => (t.kind === 'shape' ? `${t.shape}|${t.n}|${t.rot}|${t.fill}` : `dots${t.side}|${t.on.join(',')}`)

const DIR: Record<number, string> = { 0: 'up', 45: 'up-right', 90: 'right', 135: 'down-right', 180: 'down', 225: 'down-left', 270: 'left', 315: 'up-left' }
const FILL_WORD: Record<Fill, string> = { solid: 'solid', line: 'outlined', half: 'shaded' }

/** a tile in words, for screen readers and the worked steps */
export function tileLabel(t: Tile): string {
  if (t.kind === 'dots')
    return t.on.length === 0 ? 'an empty board' : `a board with ${t.on.length} ${t.on.length === 1 ? 'dot' : 'dots'} at ${t.on.map((c) => c + 1).join(', ')}`
  const what = t.shape === 'arrow' ? `${t.n === 1 ? 'arrow' : 'arrows'} pointing ${DIR[t.rot] ?? `${t.rot}°`}` : t.n === 1 ? t.shape : `${t.shape}s`
  return `${t.n === 1 ? 'one' : t.n} ${FILL_WORD[t.fill]} ${what}`
}

const NEXT = 'Which tile comes next?'
const GAP = 'Which tile fills the gap?'

/** answer plus the first three distinct wrong tiles, in random order */
function choice(text: string, figure: Figure, answer: Tile, wrongs: Tile[], steps: string[]): Item {
  const seen = new Set([tileKey(answer)])
  const out: Tile[] = []
  for (const w of wrongs) {
    if (out.length === 3) break
    if (seen.has(tileKey(w))) continue
    seen.add(tileKey(w))
    out.push(w)
  }
  if (out.length < 3) throw new Error(`figure question needs three wrong tiles: ${steps[0]}`)
  const options = shuffle([answer, ...out])
  return { text, answer: options.indexOf(answer), steps, figure, options }
}

const row = (seq: Tile[]): Figure => ({ cols: seq.length, tiles: [...seq.slice(0, -1), null] })
const grid = (cells: Tile[], gap: number): Figure => ({ cols: 3, tiles: cells.map((c, i) => (i === gap ? null : c)) })
const ROW_NAME = ['top', 'middle', 'bottom']
const COL_NAME = ['left', 'middle', 'right']

/* ------------------------------- easy ------------------------------- */

/** arrows that turn a quarter each tile, with a count and shading that stay the same to be ignored */
function turn(start: number, clockwise: boolean, fill: Fill = 'solid', n = 1): Item {
  const seq = Array.from({ length: 5 }, (_, i) => sh('arrow', n, start + i * (clockwise ? 90 : -90), fill))
  const answer = seq[4]
  return choice(
    NEXT,
    row(seq),
    answer,
    [seq[3], sh('arrow', n, answer.rot + 180, fill), sh('arrow', n, answer.rot + 90, fill), sh('arrow', n, answer.rot - 90, fill)],
    [
      `Watch one thing: where the ${n === 1 ? 'arrow points' : 'arrows point'}. The shading and the count never change`,
      `From each tile to the next it makes a quarter turn ${clockwise ? 'clockwise' : 'anticlockwise'}`,
      `The last tile points ${DIR[seq[3].rot]}, so the next one points ${DIR[answer.rot]}`,
    ],
  )
}

function count(shape: Shape, fill: Fill, up: boolean): Item {
  const ns = up ? [1, 2, 3, 4] : [4, 3, 2, 1]
  const seq = ns.map((n) => sh(shape, n, 0, fill))
  return choice(
    NEXT,
    row(seq),
    seq[3],
    [seq[2], seq[1], seq[0]],
    ['The shape and its shading never change, so count', `${ns.slice(0, 3).join(', ')}: one ${up ? 'more' : 'fewer'} each time`, `The next tile has ${ns[3]}`],
  )
}

function cycle(members: Tile[]): Item {
  const p = members.length
  const seq = Array.from({ length: p === 2 ? 5 : 6 }, (_, i) => members[i % p])
  const answer = seq[seq.length - 1]
  const last = seq[seq.length - 2]
  const mutants =
    answer.kind === 'shape'
      ? [
          ...FILLS.map((f) => ({ ...answer, fill: f })),
          ...PLAIN.map((s) => ({ ...answer, shape: s })),
          ...PLAIN.map((s) => ({ ...answer, shape: s, fill: FILLS[1] })),
        ]
      : []
  return choice(
    NEXT,
    row(seq),
    answer,
    [...members, ...mutants],
    [
      `The tiles repeat in a loop of ${p}`,
      'Find an earlier copy of the last tile and look at what came right after it',
      `After ${tileLabel(last)} comes ${tileLabel(answer)}`,
    ],
  )
}

/** arrows that turn an eighth of a circle each tile, half of a quarter turn */
function slowTurn(start: number, clockwise: boolean, fill: Fill = 'solid', n = 1): Item {
  const dir = clockwise ? 1 : -1
  const seq = Array.from({ length: 5 }, (_, i) => sh('arrow', n, start + i * dir * 45, fill))
  const answer = seq[4]
  return choice(
    NEXT,
    row(seq),
    answer,
    [
      seq[3],
      sh('arrow', n, answer.rot + dir * 45, fill),
      sh('arrow', n, answer.rot + 180, fill),
      sh('arrow', n, answer.rot + dir * 90, fill),
      sh('arrow', n, answer.rot - dir * 90, fill),
    ],
    [
      `Watch one thing: where the ${n === 1 ? 'arrow points' : 'arrows point'}. The shading and the count never change`,
      `From each tile to the next it turns an eighth of a circle ${clockwise ? 'clockwise' : 'anticlockwise'}, half of a quarter turn`,
      `The last tile points ${DIR[seq[3].rot]}, so the next one points ${DIR[answer.rot]}`,
    ],
  )
}

/** the count climbs to the top and comes back down, between one and three */
const BOUNCE = [1, 2, 3, 2]

function bounce(shape: Shape, fill: Fill, phase: number): Item {
  const ns = Array.from({ length: 6 }, (_, i) => BOUNCE[(phase + i) % 4])
  const seq = ns.map((n) => sh(shape, n, 0, fill))
  const answer = seq[5]
  const n = ns[5]
  const other = PLAIN.filter((s) => s !== shape)[0]
  return choice(
    NEXT,
    row(seq),
    answer,
    [...[1, 2, 3, 4].filter((k) => k !== n).map((k) => sh(shape, k, 0, fill)), sh(other, n, 0, fill), sh(shape, n, 0, fill === 'solid' ? 'line' : 'solid')],
    [
      'The shape and its shading never change, so count',
      `${ns.slice(0, 5).join(', ')}: the count goes up one at a time to 3, then comes back down, and turns round again at 1`,
      `The last count was ${ns[4]}, ${ns[4] === 2 ? `still ${ns[3] < 2 ? 'going up' : 'going down'}` : ns[4] === 3 ? 'the top' : 'the bottom'}, so the next tile has ${n}`,
    ],
  )
}

/* ------------------------------- medium ------------------------------- */

/** the turn from one tile to the next, in words */
const turnWord = (d: number) => (mod(d, 360) <= 180 ? `${mod(d, 360)}° clockwise` : `${360 - mod(d, 360)}° anticlockwise`)

/** a grid of arrows that turn one way across each row and another way down each column */
function turnGrid(base: number, dr: number, dc: number, fill: Fill, gap: number): Item {
  const rotAt = (r: number, c: number) => base + r * dr + c * dc
  const cells = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => sh('arrow', 1, rotAt(r, c), fill)))
  const r = Math.floor(gap / 3)
  const c = gap % 3
  const a = rotAt(r, c)
  return choice(
    GAP,
    grid(cells, gap),
    cells[gap],
    [a + 90, a + 180, a + 270, a + 45, a - 45].map((x) => sh('arrow', 1, x, fill)),
    [
      `Read across a row: each arrow turns ${turnWord(dc)} to the next`,
      `Read down a column: each arrow turns ${turnWord(dr)} to the one below`,
      `The gap is in the ${ROW_NAME[r]} row and the ${COL_NAME[c]} column, so it points ${DIR[mod(a, 360)]}`,
    ],
  )
}

/** a trail of dots that gets one longer each tile, the new dot stepping round the outer ring */
function pile(start: number, step: number): Item {
  const cell = (k: number) => RING[mod(start + k * step, 8)]
  const upTo = (n: number) => Array.from({ length: n }, (_, k) => cell(k))
  const seq = [1, 2, 3, 4, 5].map((n) => dots(upTo(n)))
  return choice(
    NEXT,
    row(seq),
    seq[4],
    [
      seq[3],
      dots([...upTo(4), RING[mod(start + 4 * step + 1, 8)]]),
      dots([...upTo(4), RING[mod(start + 4 * step - 1, 8)]]),
      dots([4, ...upTo(5).slice(1)]),
      dots([...upTo(4), 4]),
    ],
    [
      'Each tile keeps every dot of the one before and adds one more, so the dots pile up',
      `The new dot is always ${paces(step)} from the last new one: cells ${[0, 1, 2, 3].map((k) => cell(k) + 1).join(', ')}`,
      `One more step of the same size puts the next new dot at cell ${cell(4) + 1}`,
    ],
  )
}

const paces = (step: number) => `${Math.abs(step)} ${Math.abs(step) === 1 ? 'cell' : 'cells'} ${step > 0 ? 'clockwise' : 'anticlockwise'}`

function dotWalk(start: number, step: number): Item {
  const at = (i: number) => mod(start + i * step, 8)
  const seq = Array.from({ length: 5 }, (_, i) => dots([RING[at(i)]]))
  const wrongs = [at(3), at(4) + 1, at(4) - 1, at(4) + 4, at(4) + 2].map((k) => dots([RING[mod(k, 8)]]))
  return choice(
    NEXT,
    row(seq),
    seq[4],
    [...wrongs, dots([4])],
    ['The dot only ever sits on the outer ring. Follow it round', `Each tile it moves ${paces(step)}`, 'Move it the same distance once more'],
  )
}

/** arrows that turn while their count goes up or down by one, or while their shading takes turns between two fills */
function twoRules(variant: 'count' | 'fill', start: number, clockwise = true, up = true, fills: [Fill, Fill] = ['solid', 'line']): Item {
  const quarter = clockwise ? 90 : -90
  const way = `a quarter turn ${clockwise ? 'clockwise' : 'anticlockwise'} each time`
  if (variant === 'count') {
    const ns = up ? [1, 2, 3, 4] : [4, 3, 2, 1]
    const seq = ns.map((n, i) => sh('arrow', n, start + i * quarter))
    const a = seq[3]
    return choice(
      NEXT,
      row(seq),
      a,
      [sh('arrow', ns[3], seq[2].rot), sh('arrow', ns[2], a.rot), sh('arrow', ns[3], a.rot + 180), sh('arrow', ns[1], a.rot), sh('arrow', ns[3], a.rot + 90)],
      [
        'Two things change at once. Track them one at a time',
        `Number of arrows: ${ns.slice(0, 3).join(', ')}, so ${ns[3]} next`,
        `Direction: ${way}, so ${DIR[a.rot]} next`,
        `Together: ${tileLabel(a)}`,
      ],
    )
  }
  const [f1, f2] = fills
  const seq = Array.from({ length: 5 }, (_, i) => sh('arrow', 1, start + i * quarter, i % 2 ? f2 : f1))
  const a = seq[4]
  return choice(
    NEXT,
    row(seq),
    a,
    [sh('arrow', 1, a.rot, f2), sh('arrow', 1, seq[3].rot, f1), sh('arrow', 1, a.rot + 90, f2), sh('arrow', 1, a.rot + 180, f1)],
    [
      'Two things change at once. Track them one at a time',
      `Shading: ${[f1, f2, f1, f2].map((f) => FILL_WORD[f]).join(', ')}, so ${FILL_WORD[f1]} next`,
      `Direction: ${way}, so ${DIR[a.rot]} next`,
      `Together: ${tileLabel(a)}`,
    ],
  )
}

function gridRows(shapes: Shape[], fill: Fill, up: boolean, gap = 8): Item {
  const ns = up ? [1, 2, 3] : [3, 2, 1]
  const cells = shapes.flatMap((s) => ns.map((n) => sh(s, n, 0, fill)))
  const r = Math.floor(gap / 3)
  const c = gap % 3
  const others = shapes.filter((s) => s !== shapes[r])
  return choice(
    GAP,
    grid(cells, gap),
    cells[gap],
    [...ns.filter((n) => n !== ns[c]).map((n) => sh(shapes[r], n, 0, fill)), ...others.map((s) => sh(s, ns[c], 0, fill)), sh(shapes[r], 4, 0, fill)],
    [
      'Read across a row: the shape stays the same',
      `Read down a column: the number stays the same (${ns.join(', ')} from left to right)`,
      `The gap is in the ${shapes[r]} row and the ${COL_NAME[c]} column: ${tileLabel(cells[gap])}`,
    ],
  )
}

/* ------------------------------- hard ------------------------------- */

function latin(shapes: Shape[], shift: 1 | 2, fill: Fill, gap: number): Item {
  const at = (r: number, c: number) => shapes[mod(c + shift * r, 3)]
  const cells = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => sh(at(r, c), 1, 0, fill)))
  const r = Math.floor(gap / 3)
  const c = gap % 3
  const answer = at(r, c)
  const inRow = [0, 1, 2].filter((x) => x !== c).map((x) => at(r, x))
  return choice(
    GAP,
    grid(cells, gap),
    cells[gap],
    [...inRow.map((s) => sh(s, 1, 0, fill)), ...FILLS.filter((f) => f !== fill).map((f) => sh(answer, 1, 0, f))],
    [
      'Nothing grows or turns here, and every row holds the same three shapes, each exactly once',
      'The same is true of every column',
      `The ${ROW_NAME[r]} row already has a ${inRow[0]} and a ${inRow[1]}, so the gap is the ${answer}`,
    ],
  )
}

/** each row has one shape, and its third tile has as many as the first two together */
function sumRows(shapes: Shape[], fill: Fill, pairs: [number, number][], gap: number): Item {
  const cells = [0, 1, 2].flatMap((r) => [pairs[r][0], pairs[r][1], pairs[r][0] + pairs[r][1]].map((n) => sh(shapes[r], n, 0, fill)))
  const r = Math.floor(gap / 3)
  const c = gap % 3
  const [a, b] = pairs[r]
  const n = [a, b, a + b][c]
  const other = shapes.find((s) => s !== shapes[r])!
  const working = [`${a} + ${b} = ${a + b}`, `${a + b} − ${b} = ${a}`, `${a + b} − ${a} = ${b}`][[2, 0, 1].indexOf(c)]
  return choice(
    GAP,
    grid(cells, gap),
    cells[gap],
    [
      sh(other, n, 0, fill),
      ...[1, 2, 3, 4].filter((k) => k !== n).map((k) => sh(shapes[r], k, 0, fill)),
      sh(shapes[r], n, 0, fill === 'solid' ? 'line' : 'solid'),
    ],
    [
      'Read across a row: the shape stays the same and the count changes',
      'In every row the first count and the second count add up to the third',
      `The gap is in the ${shapes[r]} row, ${COL_NAME[c]} column: ${working}`,
    ],
  )
}

/** a group of three dots that goes round the outer ring together */
function ringSpin(pattern: number[], step: number): Item {
  const at = (i: number, extra = 0) => dots(pattern.map((p) => RING[mod(p + i * step + extra, 8)]))
  const seq = [0, 1, 2, 3, 4].map((i) => at(i))
  return choice(
    NEXT,
    row(seq),
    seq[4],
    [seq[3], at(4, 1), at(4, -1), at(4, 2), at(4, -2), at(4, 4)],
    [
      'The three dots keep their pattern and travel round the outer ring together',
      `Compare the first two tiles: every dot moved ${paces(step)}`,
      'Move the whole group the same way once more',
    ],
  )
}

export type Combine = 'or' | 'xor'
const combineSets = (op: Combine, a: number[], b: number[]) =>
  op === 'or' ? [...new Set([...a, ...b])] : [...a.filter((x) => !b.includes(x)), ...b.filter((x) => !a.includes(x))]

function combine(op: Combine, first: number[][], second: number[][]): Item {
  const cells = [0, 1, 2].flatMap((r) => [dots(first[r]), dots(second[r]), dots(combineSets(op, first[r], second[r]))])
  const a = first[2]
  const b = second[2]
  const answer = combineSets(op, a, b)
  const spare = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => !a.includes(x) && !b.includes(x))
  return choice(
    GAP,
    grid(cells, 8),
    cells[8],
    [
      dots(combineSets(op === 'or' ? 'xor' : 'or', a, b)),
      dots(a.filter((x) => b.includes(x))),
      dots(a),
      dots(b),
      dots([...answer, spare[0]]),
      dots(answer.slice(1)),
    ],
    [
      'Read each row from left to right: the third tile is made from the first two',
      op === 'or'
        ? 'Lay the first tile over the second. A dot that is in either of them stays'
        : 'Lay the first tile over the second. A dot that is in both cancels out, and a dot in only one stays',
      `Do the same on the bottom row: ${answer.length} ${answer.length === 1 ? 'dot is' : 'dots are'} left`,
    ],
  )
}

/* ------------------------------- insane ------------------------------- */

/** the third tile keeps the dots of the first that the second does not cover */
function subtract(first: number[][], second: number[][]): Item {
  const minus = (a: number[], b: number[]) => a.filter((x) => !b.includes(x))
  const cells = [0, 1, 2].flatMap((r) => [dots(first[r]), dots(second[r]), dots(minus(first[r], second[r]))])
  const a = first[2]
  const b = second[2]
  const answer = minus(a, b)
  const spare = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((x) => !a.includes(x) && !b.includes(x))
  return choice(
    GAP,
    grid(cells, 8),
    cells[8],
    [
      dots(combineSets('xor', a, b)),
      dots(combineSets('or', a, b)),
      dots(a.filter((x) => b.includes(x))),
      dots(a),
      dots(b),
      dots([...answer, spare[0]]),
      dots(answer.slice(1)),
    ],
    [
      'Read each row from left to right: the third tile is made from the first two',
      'Lay the second tile over the first. A dot of the first tile that sits under a dot of the second is removed, and the dots of the second tile never appear',
      `Do the same on the bottom row: ${answer.length} ${answer.length === 1 ? 'dot is' : 'dots are'} left`,
    ],
  )
}

/** arrows whose turn alternates between two sizes */
function altTurn(start: number, a: number, b: number): Item {
  const turns = [a, b, a, b, a]
  const rots = [start]
  for (const t of turns) rots.push(rots[rots.length - 1] + t)
  const seq = rots.map((r) => sh('arrow', 1, r))
  const last = rots[4]
  return choice(
    NEXT,
    row(seq),
    seq[5],
    [last + b, last + a + 45, last + a - 45, last + a + 90, last, last + a + 180].map((r) => sh('arrow', 1, r)),
    [
      `Measure the turn between neighbours: ${turns.slice(0, 4).map(turnWord).join(', ')}`,
      `The turns take turns: ${turnWord(a)}, then ${turnWord(b)}, and round again`,
      `The last turn was ${turnWord(b)}, so now ${turnWord(a)}: from ${DIR[mod(last, 360)]} to ${DIR[mod(rots[5], 360)]}`,
    ],
  )
}

function threeRules(shapes: Shape[], fills: Fill[], shapeShift: 1 | 2, fillShift: 1 | 2, up: boolean, gap: number): Item {
  const ns = up ? [1, 2, 3] : [3, 2, 1]
  const shapeAt = (r: number, c: number) => shapes[mod(c + shapeShift * r, 3)]
  const fillAt = (r: number, c: number) => fills[mod(c + fillShift * r, 3)]
  const cells = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => sh(shapeAt(r, c), ns[c], 0, fillAt(r, c))))
  const r = Math.floor(gap / 3)
  const c = gap % 3
  const s = shapeAt(r, c)
  const f = fillAt(r, c)
  const n = ns[c]
  const otherS = shapes.filter((x) => x !== s)
  const otherF = fills.filter((x) => x !== f)
  const otherN = ns.filter((x) => x !== n)
  return choice(
    GAP,
    grid(cells, gap),
    cells[gap],
    shuffle([sh(otherS[0], n, 0, f), sh(s, n, 0, otherF[0]), sh(s, otherN[0], 0, f), sh(otherS[1], n, 0, otherF[1]), sh(s, otherN[1], 0, otherF[0])]),
    [
      'Three rules run at once, so solve one feature at a time',
      `Shape: each row and column holds every shape once. The gap needs the ${s}`,
      `Shading: the same rule again. The gap needs ${FILL_WORD[f]}`,
      `Number: it is fixed down each column. The ${COL_NAME[c]} column has ${n}`,
      `Together: ${tileLabel(cells[gap])}`,
    ],
  )
}

function twoDots(x0: number, sx: number, y0: number, sy: number): Item {
  const frame = (i: number, dx = 0, dy = 0) => dots([RING[mod(x0 + i * sx + dx, 8)], RING[mod(y0 + i * sy + dy, 8)]])
  const seq = Array.from({ length: 5 }, (_, i) => frame(i))
  const moves: [number, number][] = [
    [-sx, 0],
    [0, -sy],
    [sx, 0],
    [0, sy],
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
    [2, 0],
  ]
  const wrongs = moves.map(([dx, dy]) => frame(4, dx, dy)).filter((t) => t.kind === 'dots' && t.on.length === 2)
  return choice(NEXT, row(seq), seq[4], wrongs, [
    'There are two dots, and each one keeps its own pace round the outer ring',
    `One moves ${paces(sx)} per tile, the other ${paces(sy)}`,
    'Move each of them once more, separately',
  ])
}

function growingTurn(start: number, clockwise: boolean): Item {
  const dir = clockwise ? 1 : -1
  const rots = [0, 45, 135, 270, 450].map((t) => mod(start + dir * t, 360))
  const seq = rots.map((r) => sh('arrow', 1, r))
  const a = rots[4]
  return choice(
    NEXT,
    row(seq),
    seq[4],
    [a - dir * 45, a + dir * 45, rots[3], a + 180, a + 90].map((r) => sh('arrow', 1, r)),
    [
      'The arrow turns, but not by the same amount each time',
      'Measure the turns in eighths of a circle: 1, then 2, then 3. Each turn is one eighth bigger than the last',
      `The next turn is 4 eighths, a half turn ${clockwise ? 'clockwise' : 'anticlockwise'}: from ${DIR[rots[3]]} to ${DIR[a]}`,
    ],
  )
}

/** pure builders, exported for tests */
export const build = {
  turn,
  count,
  cycle,
  slowTurn,
  bounce,
  dotWalk,
  twoRules,
  gridRows,
  turnGrid,
  pile,
  latin,
  combine,
  sumRows,
  ringSpin,
  threeRules,
  twoDots,
  growingTurn,
  subtract,
  altTurn,
}

/* ------------------------------- random parameters ------------------------------- */

/** any of the eight directions an arrow can point */
const eighth = () => ri(0, 7) * 45
const three = <T>(xs: readonly T[]) => shuffle(xs).slice(0, 3)

function randomCycle(): Item {
  const kind = ri(0, 3)
  if (kind === 0) {
    const s = pick(PLAIN)
    const [f, g] = shuffle(FILLS)
    return cycle([sh(s, 1, 0, f), sh(s, 1, 0, g)])
  }
  if (kind === 1) {
    const [s, t] = shuffle(PLAIN)
    return cycle([sh(s), sh(t)])
  }
  if (kind === 2) return cycle(three(PLAIN).map((s) => sh(s, 1, 0, 'solid')))
  const s = pick(PLAIN)
  return cycle(shuffle(FILLS).map((f) => sh(s, 1, 0, f)))
}

/** two dot sets that overlap, so "either" and "exactly one" give different pictures */
function overlappingPair(): [number[], number[]] {
  const cells = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8])
  const both = cells.slice(0, ri(1, 2))
  const onlyA = cells.slice(2, 2 + ri(1, 2))
  const onlyB = cells.slice(4, 4 + ri(1, 2))
  return [
    [...both, ...onlyA],
    [...both, ...onlyB],
  ]
}

function randomCombine(op: Combine): Item {
  const pairs = [overlappingPair(), overlappingPair(), overlappingPair()]
  return combine(
    op,
    pairs.map((p) => p[0]),
    pairs.map((p) => p[1]),
  )
}

/** three rows of a sum grid, each a different pair of counts that add up to four or less */
const SUM_PAIRS: [number, number][] = [
  [1, 1],
  [1, 2],
  [2, 1],
  [1, 3],
  [3, 1],
  [2, 2],
]

function randomAltTurn(): Item {
  const pool = [45, 90, 135, -45, -90, -135]
  for (;;) {
    const a = pick(pool)
    const b = pick(pool)
    // two different turns that do not cancel out, or the arrow would simply swing back and forth
    if (a !== b && mod(a + b, 360) !== 0) return altTurn(eighth(), a, b)
  }
}

function randomTwoDots(): Item {
  for (;;) {
    const sx = pick([1, -1])
    const sy = pick([2, -2, -sx])
    const x0 = ri(0, 7)
    const y0 = ri(0, 7)
    // the dots must never land on the same cell in the tiles shown or in the answer
    if ([0, 1, 2, 3, 4].every((i) => mod(x0 + i * sx, 8) !== mod(y0 + i * sy, 8))) return twoDots(x0, sx, y0, sy)
  }
}

const METHODS: Method[] = [
  {
    id: 'f-turn',
    zone: 'easy',
    title: 'Quarter turns',
    idea: 'Ignore everything except the direction, and name the turn between neighbours.',
    make: () => turn(eighth(), random() < 0.5, pick(FILLS), pick([1, 1, 2])),
  },
  {
    id: 'f-count',
    zone: 'easy',
    title: 'Count the shapes',
    idea: 'When nothing else changes, the rule is in the number.',
    make: () => count(pick(PLAIN), pick(FILLS), random() < 0.5),
  },
  { id: 'f-cycle', zone: 'easy', title: 'Loops', idea: 'Some rows just repeat. Find the length of the loop and continue it.', make: randomCycle },
  {
    id: 'f-slow-turn',
    zone: 'easy',
    title: 'Eighth turns',
    idea: 'A turn can be smaller than a quarter. Name the turn between neighbours, then repeat it.',
    make: () => slowTurn(eighth(), random() < 0.5, pick(FILLS), pick([1, 1, 2])),
  },
  {
    id: 'f-bounce',
    zone: 'easy',
    title: 'Counts that bounce',
    idea: 'A count can turn round. When it reaches the top or the bottom, it comes back.',
    make: () => bounce(pick(PLAIN), pick(FILLS), ri(0, 3)),
  },

  {
    id: 'f-dot-walk',
    zone: 'medium',
    title: 'The walking dot',
    idea: 'Track where the dot sits on the board and how far it moves each time.',
    make: () => dotWalk(ri(0, 7), pick([1, -1, 2, -2])),
  },
  {
    id: 'f-two-rules',
    zone: 'medium',
    title: 'Two rules at once',
    idea: 'Split the tile into features and solve each one as its own small pattern.',
    make: () => {
      const fills = shuffle(FILLS).slice(0, 2) as [Fill, Fill]
      return twoRules(pick(['count', 'fill'] as const), eighth(), random() < 0.5, random() < 0.5, fills)
    },
  },
  {
    id: 'f-grid-rows',
    zone: 'medium',
    title: 'Rows and columns',
    idea: 'In a grid, read across and then down. Each direction carries its own rule.',
    make: () => gridRows(three(PLAIN), pick(FILLS), random() < 0.5),
  },
  {
    id: 'f-turn-grid',
    zone: 'medium',
    title: 'Turns across and down',
    idea: 'In a grid of arrows, find the turn along a row and the turn down a column. The gap needs both.',
    make: () => turnGrid(eighth(), pick([45, 90, 270, 315]), pick([45, 90, 270, 315]), pick(FILLS), ri(0, 8)),
  },
  {
    id: 'f-pile',
    zone: 'medium',
    title: 'Dots that pile up',
    idea: 'Each tile keeps the old dots and adds one more. Work out where the new dot lands each time.',
    make: () => pile(ri(0, 7), pick([1, -1, 3, -3])),
  },

  {
    id: 'f-latin',
    zone: 'hard',
    title: 'Each one once',
    idea: 'If nothing grows or turns, check whether every row and column holds the same set.',
    make: () => latin(three(PLAIN), pick([1, 2] as const), pick(FILLS), ri(0, 8)),
  },
  {
    id: 'f-overlay',
    zone: 'hard',
    title: 'Stack the tiles',
    idea: 'The third tile in a row can be the first two laid on top of each other.',
    make: () => randomCombine('or'),
  },
  {
    id: 'f-cancel',
    zone: 'hard',
    title: 'Dots that cancel',
    idea: 'Stack the first two tiles, then remove whatever they share.',
    make: () => randomCombine('xor'),
  },
  {
    id: 'f-sum-row',
    zone: 'hard',
    title: 'Add across the row',
    idea: 'In a number grid the third count can be the first two added together.',
    make: () => sumRows(three(PLAIN), pick(FILLS), shuffle(SUM_PAIRS).slice(0, 3), ri(0, 8)),
  },
  {
    id: 'f-ring-spin',
    zone: 'hard',
    title: 'A group going round',
    idea: 'Treat several dots as one shape and follow how far the whole shape moves.',
    make: () => ringSpin(shuffle([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 3), pick([1, -1, 2, -2, 3, -3])),
  },

  {
    id: 'f-three-rules',
    zone: 'insane',
    title: 'Three rules in one grid',
    idea: 'Shape, shading and number each follow their own rule. Solve them separately and combine.',
    make: () => threeRules(three(PLAIN), shuffle(FILLS), pick([1, 2] as const), pick([1, 2] as const), random() < 0.5, ri(0, 8)),
  },
  {
    id: 'f-two-dots',
    zone: 'insane',
    title: 'Two dots, two speeds',
    idea: 'Follow each moving part on its own. They do not have to move alike.',
    make: randomTwoDots,
  },
  {
    id: 'f-growing-turn',
    zone: 'insane',
    title: 'Turns that grow',
    idea: 'When the change itself changes, write down the changes and look for the pattern in them.',
    make: () => growingTurn(pick([0, 45, 90, 135, 180, 225, 270, 315]), random() < 0.5),
  },
  {
    id: 'f-subtract',
    zone: 'insane',
    title: 'Covered dots disappear',
    idea: 'The second tile can wipe dots off the first. Only what it leaves uncovered is in the third.',
    make: () => {
      const pairs = [overlappingPair(), overlappingPair(), overlappingPair()]
      return subtract(
        pairs.map((p) => p[0]),
        pairs.map((p) => p[1]),
      )
    },
  },
  {
    id: 'f-alt-turn',
    zone: 'insane',
    title: 'Two turns taking turns',
    idea: 'When the turns differ, write them all down. They may alternate between two sizes.',
    make: randomAltTurn,
  },
]

export const FIGURES: Course = {
  id: 'figures',
  skill: 'patterns',
  zones: zones({
    easy: 'One thing changes: a turn, a count or a loop.',
    medium: 'Positions, two features at once, and your first grids.',
    hard: 'Matrix rules: one of each, and tiles built from two others.',
    insane: 'Several rules stacked, and changes that change.',
  }),
  methods: METHODS,
}

/** mixed figure from anywhere in the course, for the timed sprint */
export const sprintFigure = (): Item => made(pick(METHODS))
