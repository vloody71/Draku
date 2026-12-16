import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { useDueMistakes } from '../lib/mistakes'
import { todayPath } from '../lib/next'
import { useStore } from '../lib/store'

/** the day's steps in order, what is done, and one clear button for the next */
export default function TodayPath() {
  const s = useStore()
  const due = useDueMistakes()
  const steps = todayPath(s, due)
  const at = steps.findIndex((x) => !x.done)
  const done = steps.filter((x) => x.done).length

  return (
    <section className="card tpath" aria-labelledby="tpath-h">
      <header className="tpath__head">
        <h2 id="tpath-h">Today's path</h2>
        <span className="chip">
          <b className="num">
            {done}/{steps.length}
          </b>{' '}
          done
        </span>
      </header>
      <ol className="tpath__list">
        {steps.map((x, i) => {
          const go = x.to.startsWith('/app#') ? (
            <a className={i === at ? 'btn btn--coral btn--sm' : 'link'} href={x.to.slice(4)}>
              {x.cta}
            </a>
          ) : (
            <Link className={i === at ? 'btn btn--coral btn--sm' : 'link'} to={x.to}>
              {x.cta} {i === at && <ArrowRight size={15} />}
            </Link>
          )
          return (
            <li key={x.id} className={`tpath__step ${x.done ? 'is-done' : i === at ? 'is-next' : ''}`} aria-current={i === at ? 'step' : undefined}>
              <span className="tpath__dot" aria-hidden="true">
                {x.done ? <Check size={15} /> : i + 1}
              </span>
              <span className="tpath__text">
                <b>
                  {x.title}
                  {x.done && <span className="sr-only"> (done)</span>}
                </b>
                <small>{x.why}</small>
              </span>
              {!x.done && go}
              {x.done && x.more && (
                <Link className="link" to={x.to}>
                  {x.more}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
      {at === -1 && <p className="fine">That is today done. A new set opens at 00:00 UTC.</p>}
    </section>
  )
}
