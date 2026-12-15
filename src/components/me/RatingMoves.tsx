import { useState } from 'react'
import { HISTORY_KEPT, agoLabel, ratingMoves, skillOfHistory } from '../../lib/insights'
import { SKILLS, type HistoryItem } from '../../lib/store'
import { plus, trend } from './fmt'

const FIRST = 5

/** The latest rated sessions, each with the parts that add up to its change. */
export default function RatingMoves({ history, now }: { history: HistoryItem[]; now: number }) {
  const [all, setAll] = useState(false)
  const every = ratingMoves(history, HISTORY_KEPT)
  const shown = all ? every : every.slice(0, FIRST)

  if (every.length === 0)
    return (
      <div className="card moves">
        <p className="muted moves__empty">Nothing yet. Finish a lesson, a test or a battle and each change shows up here with its reasons.</p>
      </div>
    )

  return (
    <div className="card moves">
      <ol className="moves__list">
        {shown.map((h, i) => {
          const skill = skillOfHistory(h)!
          const parts = h.parts ?? []
          return (
            <li key={`${h.t}-${i}`} className={`move sk-${skill}`}>
              <span className="tag tag--skill move__sk">{SKILLS.find((k) => k.id === skill)!.name}</span>
              <span className="move__what">
                <b>{h.label}</b>
                <small>{agoLabel(h.t, now)}</small>
              </span>
              <b className={`move__delta num ${trend(h.delta)}`}>{plus(h.delta)}</b>
              {parts.length > 0 && (
                <ul className="move__parts">
                  {parts.map((p) => (
                    <li key={p.label}>
                      {p.label} <b className={`num ${trend(p.value)}`}>{plus(p.value)}</b>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ol>
      {every.length > FIRST && (
        <button className="link moves__more" onClick={() => setAll(!all)}>
          {all ? 'Show fewer' : `Show all ${every.length}`}
        </button>
      )}
    </div>
  )
}
