import type { CSSProperties } from 'react'
import type { Figure, Shape, Tile } from '../lib/course'
import { tileLabel } from '../lib/figures'

/** where each copy sits in the 100×100 tile, and how big it is, by number of copies */
const SPOTS: Record<number, { r: number; at: [number, number][] }> = {
  1: { r: 27, at: [[50, 50]] },
  2: {
    r: 16,
    at: [
      [29, 50],
      [71, 50],
    ],
  },
  3: {
    r: 15,
    at: [
      [50, 28],
      [27, 70],
      [73, 70],
    ],
  },
  4: {
    r: 15,
    at: [
      [28, 28],
      [72, 28],
      [28, 72],
      [72, 72],
    ],
  },
}

/** outline of a shape centred on the origin, pointing up, with "radius" r */
function outline(shape: Shape, r: number) {
  const pts = (xs: [number, number][]) => xs.map(([x, y]) => `${(x * r).toFixed(1)},${(y * r).toFixed(1)}`).join(' ')
  if (shape === 'circle') return <circle r={r * 0.92} />
  if (shape === 'square') return <rect x={-r * 0.82} y={-r * 0.82} width={r * 1.64} height={r * 1.64} rx={r * 0.1} />
  if (shape === 'triangle')
    return (
      <polygon
        points={pts([
          [0, -1],
          [0.95, 0.72],
          [-0.95, 0.72],
        ])}
      />
    )
  if (shape === 'diamond')
    return (
      <polygon
        points={pts([
          [0, -1.05],
          [0.72, 0],
          [0, 1.05],
          [-0.72, 0],
        ])}
      />
    )
  return (
    <polygon
      points={pts([
        [0, -1.05],
        [0.8, -0.1],
        [0.3, -0.1],
        [0.3, 1],
        [-0.3, 1],
        [-0.3, -0.1],
        [-0.8, -0.1],
      ])}
    />
  )
}

/** one tile drawn as an SVG, colour comes from the surrounding text colour */
export function TileView({ tile }: { tile: Tile }) {
  if (tile.kind === 'dots') {
    const step = 100 / tile.side
    return (
      <svg viewBox="0 0 100 100" role="img" aria-label={tileLabel(tile)}>
        {Array.from({ length: tile.side * tile.side }, (_, i) => {
          const on = tile.on.includes(i)
          return (
            <circle
              key={i}
              cx={(i % tile.side) * step + step / 2}
              cy={Math.floor(i / tile.side) * step + step / 2}
              r={on ? step * 0.3 : step * 0.1}
              fill="currentColor"
              opacity={on ? 1 : 0.22}
            />
          )
        })}
      </svg>
    )
  }
  const { r, at } = SPOTS[tile.n] ?? SPOTS[4]
  const paint =
    tile.fill === 'solid'
      ? { fill: 'currentColor' }
      : tile.fill === 'line'
        ? { fill: 'none', stroke: 'currentColor', strokeWidth: 5 }
        : { fill: 'currentColor', fillOpacity: 0.3, stroke: 'currentColor', strokeWidth: 5 }
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={tileLabel(tile)}>
      {at.slice(0, tile.n).map(([x, y], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${tile.rot})`} strokeLinejoin="round" {...paint}>
          {outline(tile.shape, r)}
        </g>
      ))}
    </svg>
  )
}

/** row or grid of tiles with one gap, pass `reveal` to show the answer in the gap */
export default function FigureView({ figure, reveal }: { figure: Figure; reveal?: Tile }) {
  return (
    <div className={`fig ${figure.cols === 3 && figure.tiles.length === 9 ? 'fig--grid' : 'fig--row'}`} style={{ '--cols': figure.cols } as CSSProperties}>
      {figure.tiles.map((t, i) =>
        t ? (
          <span key={i} className="fig__tile">
            <TileView tile={t} />
          </span>
        ) : reveal ? (
          <span key={i} className="fig__tile fig__tile--answer">
            <TileView tile={reveal} />
          </span>
        ) : (
          <span key={i} className="fig__tile fig__tile--gap" aria-label="the missing tile">
            ?
          </span>
        ),
      )}
    </div>
  )
}
