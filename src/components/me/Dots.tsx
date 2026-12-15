import { winsNeeded, type Mistake } from '../../lib/mistakes'

/** Progress toward clearing one entry: a dot per right answer needed, filled for each one already given. */
export default function Dots({ m }: { m: Pick<Mistake, 'kind' | 'wins'> }) {
  const need = winsNeeded(m)
  return (
    <span className="dots" role="img" aria-label={`${Math.min(m.wins, need)} of ${need} right ${need === 1 ? 'answer' : 'answers'}`}>
      {Array.from({ length: need }, (_, i) => (
        <i key={i} className={i < m.wins ? 'is-on' : ''} />
      ))}
    </span>
  )
}
