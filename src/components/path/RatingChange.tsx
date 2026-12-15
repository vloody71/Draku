import { signed, type Change } from '../../lib/rating'

/** The rating change after a result, with the parts that make it up, one short line each. */
export default function RatingChange({ change, label = 'Rating' }: { change: Change; label?: string }) {
  const tone = change.delta > 0 ? 'delta--up' : change.delta < 0 ? 'delta--down' : ''
  return (
    <div className="rchange" role="status">
      <p className={`delta ${tone}`}>
        {label} <b className="num">{signed(change.delta)}</b>
      </p>
      <ul className="rchange__parts">
        {change.parts.map((p) => (
          <li key={p.label}>
            <span>{p.label}</span>
            <b className={`num ${p.value > 0 ? 'delta--up' : p.value < 0 ? 'delta--down' : ''}`}>{signed(p.value)}</b>
          </li>
        ))}
      </ul>
    </div>
  )
}
