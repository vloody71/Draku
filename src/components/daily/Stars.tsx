import { Star } from 'lucide-react'

/** three stars, the first `n` filled, read out as "2 of 3 stars" */
export default function Stars({ n, size = 18, label = true }: { n: number; size?: number; label?: boolean }) {
  return (
    <span className="stars3" role={label ? 'img' : undefined} aria-label={label ? `${n} of 3 stars` : undefined} aria-hidden={label ? undefined : true}>
      {[0, 1, 2].map((i) => (
        <Star key={i} size={size} className={i < n ? 'is-on' : ''} style={{ animationDelay: `${i * 90}ms` }} />
      ))}
    </span>
  )
}
