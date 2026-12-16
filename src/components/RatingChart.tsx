import { useState, type PointerEvent } from 'react'

/** domain for the rating axis, padded and on round tens, never so tight that a 5-point move looks like a cliff */
function domainOf(points: number[]) {
  const lo = Math.min(...points)
  const hi = Math.max(...points)
  const pad = Math.max(10, (60 - (hi - lo)) / 2)
  return [Math.floor((lo - pad) / 10) * 10, Math.ceil((hi + pad) / 10) * 10]
}

/**
 * rating after each result that moved it, one skill at a time. The line is drawn in a stretched SVG with the labels, hover dot
 * and tooltip as HTML on top, so text keeps its size at any width. The line takes the colour of the
 * nearest .sk-<skill> around it (coral otherwise). `start` is marked with a dashed line when it falls inside the axis
 */
export default function RatingChart({ points, label, start }: { points: number[]; label: string; start?: number }) {
  const [at, setAt] = useState<number | null>(null)
  const [min, max] = domainOf(points)
  const last = points.length - 1
  const x = (i: number) => (last === 0 ? 50 : (i / last) * 100)
  const y = (v: number) => (1 - (v - min) / (max - min)) * 100
  const path = points.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join(' ')
  const area = `${path} L100,100 L0,100 Z`
  const showStart = start !== undefined && start > min && start < max
  const ticks = [max, (max + min) / 2, min]

  const move = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setAt(Math.max(0, Math.min(last, Math.round(((e.clientX - box.left) / box.width) * last))))
  }
  const shown = at === null ? null : Math.min(at, last)
  const step = shown !== null && shown > 0 ? points[shown] - points[shown - 1] : null

  return (
    <figure className="chart">
      <div className="chart__y" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} className="num">
            {Math.round(t)}
          </span>
        ))}
      </div>
      <div
        className="chart__plot"
        role="img"
        aria-label={`${label} rating over ${last} rating ${last === 1 ? 'update' : 'updates'}: from ${points[0]} to ${points[last]}, peak ${Math.max(...points)}.`}
        onPointerMove={move}
        onPointerDown={move}
        onPointerLeave={() => setAt(null)}
      >
        {ticks.map((t) => (
          <i key={t} className="chart__grid" style={{ top: `${y(t)}%` }} />
        ))}
        {showStart && (
          <i className="chart__start" style={{ top: `${y(start)}%` }}>
            <span className="num">start {start}</span>
          </i>
        )}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {last > 0 && <path className="chart__area" d={area} />}
          <path d={path} />
        </svg>
        {last === 0 && <i className="chart__dot" style={{ left: '50%', top: `${y(points[0])}%` }} />}
        {shown === null && last > 0 && <i className="chart__dot" style={{ left: '100%', top: `${y(points[last])}%` }} />}
        {shown !== null && (
          <>
            <i className="chart__cross" style={{ left: `${x(shown)}%` }} />
            <i className="chart__dot" style={{ left: `${x(shown)}%`, top: `${y(points[shown])}%` }} />
            <div className={`chart__tip ${x(shown) > 60 ? 'is-left' : ''}`} style={{ left: `${x(shown)}%`, top: `${y(points[shown])}%` }}>
              <b className="num">{points[shown]}</b>
              <small>
                {shown === 0 ? 'Before the first rating update' : `Update ${shown}`}
                {step !== null && <span className="num"> · {step >= 0 ? `+${step}` : `−${-step}`}</span>}
              </small>
            </div>
          </>
        )}
      </div>
      <figcaption className="chart__x">
        <span>{last === 0 ? '' : 'Oldest'}</span>
        <span>{last === 0 ? 'No rating updates yet' : `Last ${last} rating update${last === 1 ? '' : 's'}`}</span>
        <span>{last === 0 ? '' : 'Latest'}</span>
      </figcaption>
    </figure>
  )
}
