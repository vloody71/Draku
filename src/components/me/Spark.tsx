/** A small trend line of recent ratings, in the colour of the .sk-<skill> around it. A single point is drawn as a flat dashed line. */
export default function Spark({ points }: { points: number[] }) {
  if (points.length < 2)
    return (
      <svg className="spark is-empty" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,16 L100,16" />
      </svg>
    )
  const lo = Math.min(...points)
  const hi = Math.max(...points)
  // at least 30 points of height, so a 2-point wobble stays a wobble
  const span = Math.max(hi - lo, 30)
  const base = (hi + lo) / 2 - span / 2
  const x = (i: number) => (i / (points.length - 1)) * 100
  const y = (v: number) => 29 - ((v - base) / span) * 26
  const line = points.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join(' ')
  return (
    <svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
      <path className="spark__area" d={`${line} L100,32 L0,32 Z`} />
      <path d={line} />
    </svg>
  )
}
