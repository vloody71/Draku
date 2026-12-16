import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Flame, RotateCcw } from 'lucide-react'
import { AldenMark } from '../Alden'
import { dueOf, loadMistakes } from '../../lib/mistakes'
import { nextStep, type StepId } from '../../lib/next'
import { MARKS, MARK_ORDER, reviewOf, type QuestionLog } from '../../lib/session'
import { dayKey, liveStreak, useStore } from '../../lib/store'
import { tutorContext } from '../../lib/tutor'
import MomentCard from './MomentCard'

interface Props {
  log: QuestionLog[]
  /** the usual seconds for one question, worked out from the session when not given */
  par?: number
  /** the whole session, in seconds */
  seconds: number
  /** which step of today's path this was, so "Up next" points past it */
  step?: StepId
  /** off when the page offers its own next step, such as the next lesson */
  showNext?: boolean
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`

/** the review at the end of a session: Alden's verdict, accuracy and time, a mark for each question, the key moments and what to do next */
export default function SessionReview({ log, par, seconds, step, showNext = true }: Props) {
  const s = useStore()
  const r = useMemo(() => reviewOf(log, par), [log, par])
  const [now] = useState(() => Date.now())
  const due = useMemo(() => dueOf(loadMistakes(), 'wrong', now).length, [now])
  const next = showNext ? nextStep(s, due, now, step) : null
  const firstToday = (s.days[dayKey(new Date(now))] ?? 0) === 1
  const misses = r.marks.filter((m) => m === 'missed' || m === 'skipped').length
  if (log.length === 0) return null

  return (
    <section className="sreview" aria-label="Session review">
      <div className="sreview__coach">
        <AldenMark size={34} />
        <p>{r.coach}</p>
      </div>

      <div className="sreview__stats">
        <div>
          <b className="num">{r.accuracy}%</b>
          <span>accuracy</span>
        </div>
        <div>
          <b className="num">{clock(seconds)}</b>
          <span className="num">{Math.round(seconds / log.length)}s a question</span>
        </div>
        {firstToday && liveStreak(s) > 0 && (
          <div className="sreview__streak">
            <b className="num">
              <Flame size={18} /> {liveStreak(s)}
            </b>
            <span>{liveStreak(s) === 1 ? 'day streak started' : 'day streak kept'}</span>
          </div>
        )}
      </div>

      <ol className="sreview__strip" aria-label="Each question in order">
        {r.marks.map((m, i) => (
          <li key={i} className={`is-${MARKS[m].tone}`} title={`Question ${i + 1}: ${MARKS[m].label}, ${Math.round(log[i].seconds)}s`}>
            <span aria-hidden="true">{MARKS[m].sign}</span>
            <span className="sr-only">
              Question {i + 1}: {MARKS[m].label}
            </span>
          </li>
        ))}
      </ol>
      <ul className="sreview__marks" aria-label="Marks">
        {MARK_ORDER.filter((m) => r.counts[m]).map((m) => (
          <li key={m} className={`is-${MARKS[m].tone}`}>
            <b aria-hidden="true">{MARKS[m].sign}</b> {MARKS[m].label} <span className="num">{r.counts[m]}</span>
          </li>
        ))}
      </ul>
      <p className="fine">
        Quick means well under the usual {Math.round(r.par)}s for this set, slow means well over it. Fixed means right on your second go without help.
      </p>

      {r.moments.length > 0 && (
        <>
          <h3 className="review__h">Key moments</h3>
          <ol className="review__list">
            {r.moments.map((m) => (
              <MomentCard key={m.at} item={m.q.item} given={m.q.given} at={m.at} mark={m.mark} seconds={m.q.seconds} slip={m.slip} />
            ))}
          </ol>
        </>
      )}

      <details className="sreview__all">
        <summary>All {log.length} questions</summary>
        <ol>
          {log.map((q, i) => {
            const words = tutorContext(q.item, q.given)
            return (
              <li key={i} className={`is-${MARKS[r.marks[i]].tone}`}>
                <span className="sreview__sign" aria-hidden="true">
                  {MARKS[r.marks[i]].sign}
                </span>
                <span className="sreview__q num">{q.item.text}</span>
                <span className="sreview__given num">{q.right ? words.answer : q.given === 'skipped' ? 'skipped' : `${words.given} → ${words.answer}`}</span>
                <span className="num">{Math.round(q.seconds)}s</span>
              </li>
            )
          })}
        </ol>
      </details>

      {(misses > 0 || next) && (
        <div className="sreview__next">
          {misses > 0 && (
            <Link to="/app/review" className="btn btn--ghost btn--sm">
              <RotateCcw size={15} /> Fix {misses === 1 ? 'it' : 'them'} in review
            </Link>
          )}
          {next && (
            <Link to={next.to} className="btn btn--coral btn--sm">
              Up next: {next.title} <ArrowRight size={15} />
            </Link>
          )}
        </div>
      )}
    </section>
  )
}
