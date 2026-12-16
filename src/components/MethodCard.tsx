import { useState } from 'react'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { nextItem, type Method } from '../lib/course'
import FigureView, { TileView } from './FigureView'
import StudyView from './StudyView'
import VideoSlot from './VideoSlot'

/** one method explained with the idea, a worked example revealed step by step and the video slot */
export default function MethodCard({ method, onPractise, cta = 'Practise this' }: { method: Method; onPractise?: () => void; cta?: string }) {
  const [item, setItem] = useState(() => method.make())
  const [shown, setShown] = useState(0)
  const all = shown >= item.steps.length

  return (
    <div className="mcard">
      <p className="mcard__idea">{method.idea}</p>

      <div className="xp">
        <p className="xp__lead">Worked example. Tap through it one step at a time.</p>
        {item.study ? (
          <>
            <StudyView study={item.study} />
            <p className="mcard__problem is-long">
              {item.text}
              <span className={`mcard__answer ${all ? 'is-on' : ''}`}>{!all ? '= ?' : item.options ? '' : `= ${item.show ?? item.answer}`}</span>
            </p>
            {all && item.options && (
              <div className="study study--board">
                <span className="fig__tile fig__tile--answer">
                  <TileView tile={item.options[item.answer]} />
                </span>
              </div>
            )}
          </>
        ) : item.figure && item.options ? (
          <>
            <p className="mcard__problem is-long">{item.text}</p>
            <FigureView figure={item.figure} reveal={all ? item.options[item.answer] : undefined} />
          </>
        ) : (
          <p className={`mcard__problem num ${item.text.length > 24 ? 'is-long' : ''}`}>
            {item.text}
            <span className={`mcard__answer ${all ? 'is-on' : ''}`}>{all ? `= ${item.show ?? item.answer}` : '= ?'}</span>
          </p>
        )}
        <ol className="xp-steps">
          {item.steps.map((s, i) => (
            <li key={s} className={i < shown ? 'is-on' : 'is-hidden'}>
              {i < shown ? s : '…'}
            </li>
          ))}
        </ol>
        <div className="xp-row">
          {all ? (
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => {
                setItem(nextItem(method.make, item))
                setShown(0)
              }}
            >
              <RefreshCw size={14} /> Another example
            </button>
          ) : (
            <button className="btn btn--ghost btn--sm" onClick={() => setShown(shown + 1)}>
              Next step <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      <VideoSlot title={method.title} />

      {onPractise && (
        <button className="btn btn--coral btn--block" onClick={onPractise}>
          {cta} <ArrowRight size={16} />
        </button>
      )}
    </div>
  )
}
