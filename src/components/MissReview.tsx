import { useState } from 'react'
import type { Miss } from '../lib/course'
import MomentCard from './review/MomentCard'

const FIRST = 6

/** questions answered wrongly in a timed test, each with your answer, the right one, the likely slip, the working, a fresh try and Alden */
export default function MissReview({ misses, title = 'Review your misses' }: { misses: Miss[]; title?: string }) {
  const [all, setAll] = useState(false)
  if (misses.length === 0) return null
  const shown = all ? misses : misses.slice(0, FIRST)

  return (
    <section className="review">
      <h3 className="review__h">
        {title} <span className="num">{misses.length}</span>
      </h3>
      <ol className="review__list">
        {shown.map(({ item, given }, i) => (
          <MomentCard key={i} item={item} given={given} />
        ))}
      </ol>
      {misses.length > FIRST && !all && (
        <button className="btn btn--ghost btn--sm" onClick={() => setAll(true)}>
          Show all {misses.length}
        </button>
      )}
    </section>
  )
}
