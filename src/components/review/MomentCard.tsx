import { useState } from 'react'
import { MessageCircle, RotateCcw } from 'lucide-react'
import { findMethod } from '../../lib/catalog'
import { made, nextItem, type Item } from '../../lib/course'
import { tutor } from '../../lib/focus'
import { MARKS, type Mark } from '../../lib/session'
import { diagnose, diagnosisWords } from '../../lib/slips'
import FigureView, { TileView } from '../FigureView'
import Practice from '../Practice'
import StudyView from '../StudyView'

interface Props {
  item: Item
  /** the first answer given, 'skipped' for a skip */
  given: string | number
  /** where it sat in the session, from 0, when it came from one */
  at?: number
  mark?: Mark
  seconds?: number
  /** what the app's rules say went wrong, worked out here when not given */
  slip?: string | null
}

/** one question worth a second look: what was asked, your answer and the right one, the likely slip, the working, a fresh try and Alden */
export default function MomentCard({ item, given, at, mark, seconds, slip }: Props) {
  const [retry, setRetry] = useState<'off' | 'on' | 'right' | 'wrong'>('off')
  const [round, setRound] = useState(0)
  const found = findMethod(item.from)
  const why =
    slip === undefined
      ? (() => {
          const d = given === 'skipped' ? null : diagnose(item, given)
          return d ? diagnosisWords(d) : null
        })()
      : slip
  const skipped = given === 'skipped'

  function ask() {
    tutor.pin({
      key: `moment:${at ?? 'x'}:${item.text}`,
      where: 'Going over a question',
      item,
      tries: { wrongs: skipped ? 0 : 1, latest: given, before: null },
      open: true,
    })
    tutor.ask(skipped ? 'simpler' : 'why')
  }

  return (
    <li className={`review__item moment ${mark ? `moment--${MARKS[mark].tone}` : 'moment--bad'}`}>
      <div className="moment__head">
        {at !== undefined && <span className="moment__n num">{at + 1}</span>}
        {mark && (
          <span className={`moment__mark is-${MARKS[mark].tone}`}>
            <b aria-hidden="true">{MARKS[mark].sign}</b> {MARKS[mark].label}
          </span>
        )}
        {seconds !== undefined && <span className="moment__time num">{Math.round(seconds)}s</span>}
      </div>
      {item.study && <StudyView study={item.study} />}
      <p className="review__q num">{item.text}</p>
      {item.figure && <FigureView figure={item.figure} reveal={item.options?.[item.answer]} />}
      {item.options ? (
        <p className="review__a">
          {typeof given === 'number' ? (
            <span>
              You picked
              <i className={`review__tile ${mark === 'fixed' || mark === 'missed' || !mark ? 'is-wrong' : ''}`}>
                <TileView tile={item.options[given]} />
              </i>
            </span>
          ) : (
            <span className="muted">Skipped</span>
          )}
          <span>
            Answer
            <i className="review__tile">
              <TileView tile={item.options[item.answer]} />
            </i>
          </span>
        </p>
      ) : (
        <p className="review__a">
          {skipped ? (
            <span className="muted">Skipped</span>
          ) : (
            <span>
              You: <s className="num">{item.choices && typeof given === 'number' ? item.choices[given] : given}</s>
            </span>
          )}
          <span>
            Answer: <b className="num">{item.choices ? item.choices[item.answer] : (item.show ?? item.answer)}</b>
          </span>
        </p>
      )}
      {why && <p className="moment__slip">{why}</p>}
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

      {retry === 'on' && found ? (
        <div className="moment__retry">
          <Practice
            key={round}
            make={() => nextItem(() => made(found.method), item)}
            count={1}
            onMiss="explain"
            bank={false}
            where={`Retry · ${found.method.title}`}
            onDone={(r) => setRetry(r.correct === 1 ? 'right' : 'wrong')}
          />
        </div>
      ) : (
        <div className="moment__actions">
          {found && (
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setRound(round + 1)
                setRetry('on')
              }}
            >
              <RotateCcw size={14} /> {retry === 'off' ? 'Try a fresh one' : 'Another one'}
            </button>
          )}
          <button className="btn btn--ghost btn--sm" onClick={ask}>
            <MessageCircle size={14} /> Ask Alden about it
          </button>
          {retry === 'right' && <span className="moment__done is-right">Right first time.</span>}
          {retry === 'wrong' && <span className="moment__done">Not yet. It stays on your review list.</span>}
        </div>
      )}
    </li>
  )
}
