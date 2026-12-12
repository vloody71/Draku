import { normPdf } from '../lib/stats'

interface Props {
  /** standard score of the marker, clamped to ±3 */
  z: number
  label?: string
  height?: number
}

const W = 320
const X = (z: number) => ((z + 3.2) / 6.4) * W

export default function BellCurve({ z, label, height = 120 }: Props) {
  const H = height
  const base = H - 18
  const Y = (zz: number) => base - (normPdf(zz) / normPdf(0)) * (base - 10)
  const zc = Math.max(-3, Math.min(3, z))

  const pts: string[] = []
  const fill: string[] = [`M${X(-3.2)} ${base}`]
  for (let i = -3.2; i <= 3.21; i += 0.1) {
    pts.push(`${pts.length ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(i).toFixed(1)}`)
    if (i <= zc) fill.push(`L${X(i).toFixed(1)} ${Y(i).toFixed(1)}`)
  }
  fill.push(`L${X(zc).toFixed(1)} ${Y(zc).toFixed(1)} L${X(zc).toFixed(1)} ${base} Z`)

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bell" role="img" aria-label={label ?? 'Score distribution'}>
      <path d={fill.join(' ')} fill="#8f1535" opacity=".7" />
      <path d={pts.join(' ')} fill="none" stroke="#6b6570" strokeWidth="1.5" />
      <line x1="0" x2={W} y1={base} y2={base} stroke="#2e2a33" />
      <g className="bell__marker" style={{ transform: `translateX(${X(zc)}px)` }}>
        <line x1="0" x2="0" y1={Y(zc) - 8} y2={base} stroke="#de7c66" strokeWidth="2" />
        <circle cx="0" cy={Y(zc)} r="5" fill="#de7c66" />
        <circle cx="0" cy={Y(zc)} r="9" fill="none" stroke="#de7c66" opacity=".4" className="bell__ping" />
      </g>
      {label && (
        <text x={W / 2} y={H - 3} textAnchor="middle" className="bell__label">
          {label}
        </text>
      )}
    </svg>
  )
}
