import { useState } from 'react'
import type { Miss } from '../lib/course'
import FigureView, { TileView } from './FigureView'
import StudyView from './StudyView'

const FIRST = 6

/** The questions answered wrongly in a timed test: what was asked, what you gave, the right answer and the working. */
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
          <li key={i} className="review__item">
            {item.study && <StudyView study={item.study} />}
            <p className="review__q num">{item.text}</p>
            {item.figure && <FigureView figure={item.figure} reveal={item.options?.[item.answer]} />}
            {item.options && typeof given === 'number' ? (
              <p className="review__a">
                <span>
                  You picked
                  <i className="review__tile is-wrong">
                    <TileView tile={item.options[given]} />
                  </i>
                </span>
                <span>
                  Answer
                  <i className="review__tile">
                    <TileView tile={item.options[item.answer]} />
                  </i>
                </span>
              </p>
            ) : (
              <p className="review__a">
                <span>
                  You: <s className="num">{item.choices && typeof given === 'number' ? item.choices[given] : given}</s>
                </span>
                <span>
                  Answer: <b className="num">{item.choices ? item.choices[item.answer] : (item.show ?? item.answer)}</b>
                </span>
              </p>
            )}
            {item.steps.length > 0 && (
              <details className="review__steps">
                <summary>How to get it</summary>
                <ol className="xp-steps">
                  {item.steps.map((s) => (
                    <li key={s} className="is-on">
                      {s}
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </li>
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
