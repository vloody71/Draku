import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, RotateCcw } from 'lucide-react'
import MissReview from '../components/MissReview'
import Practice, { type PracticeResult } from '../components/Practice'
import { findMethod } from '../lib/catalog'
import { made } from '../lib/course'
import { WINS_TO_CLEAR, dueMistakes, isCleared, loadMistakes, saveMistakes, settled, type Mistake } from '../lib/mistakes'
import { store } from '../lib/store'

/** questions in one review sitting */
const SITTING = 8
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** One sitting: each due mistake comes back as a fresh question of the same kind, with the steps and Alden on a miss. */
function Run({ queue, onDone }: { queue: Mistake[]; onDone: (right: number) => void }) {
  const [at, setAt] = useState(0)
  const [right, setRight] = useState(0)
  const cur = queue[at]
  // a fresh question from the same method when there is one; otherwise the original question again
  const item = useMemo(() => {
    const found = findMethod(cur.item.from)
    return found ? made(found.method) : cur.item
  }, [cur])
  const found = findMethod(cur.item.from)

  function done(r: PracticeResult) {
    const ok = r.correct === 1
    saveMistakes(settled(loadMistakes(), cur.id, ok, Date.now()))
    const total = right + (ok ? 1 : 0)
    setRight(total)
    if (at + 1 >= queue.length) onDone(total)
    else setAt(at + 1)
  }

  return (
    <div className="card card--play lesson">
      <div className="pz__head">
        <span className="tag">{found ? found.method.title : 'Same question again'}</span>
        <span className="tag tag--coral num">
          {at + 1} of {queue.length}
        </span>
      </div>
      <p className="fine">
        {cur.kind === 'skipped' ? `You skipped this kind of question on ${day(cur.at)}.` : `You missed this kind of question on ${day(cur.at)}.`}{' '}
        {cur.wins > 0 ? 'One right answer so far: this one clears it.' : `${WINS_TO_CLEAR} right answers, a day apart, clear it.`}
      </p>
      <Practice key={cur.id} make={() => item} count={1} onMiss="explain" bank={false} onDone={done} />
    </div>
  )
}

export default function Review() {
  const [list, setList] = useState(loadMistakes)
  const [queue, setQueue] = useState<Mistake[] | null>(null)
  const [score, setScore] = useState<{ right: number; of: number } | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const due = dueMistakes(list, now)
  const resting = list.filter((m) => !isCleared(m) && m.nextAt > now)
  const cleared = list.filter(isCleared)

  function back() {
    setNow(Date.now())
    setList(loadMistakes())
    setQueue(null)
  }

  if (queue)
    return (
      <div className="page page--narrow">
        <button className="link" onClick={back}>
          <ArrowLeft size={15} /> Back to review
        </button>
        <Run
          queue={queue}
          onDone={(right) => {
            store.note({ kind: 'test', label: `Mistake review · ${right}/${queue.length}` })
            setScore({ right, of: queue.length })
            back()
          }}
        />
      </div>
    )

  return (
    <div className="page page--narrow">
      <header className="page__head">
        <div>
          <p className="eyebrow">Review</p>
          <h1>Your mistakes, until they stop being mistakes</h1>
        </div>
      </header>
      <p className="muted">
        Every question you miss or skip in a lesson or a test lands here. It comes back as a new question of the same kind, and leaves once you
        have answered that kind right twice, a day apart. Review does not change your rating.
      </p>

      {score && (
        <p className="report__vs" role="status">
          <b className="num">
            {score.right} of {score.of}
          </b>{' '}
          right first time. Right answers rest until tomorrow; misses are ready again now.
        </p>
      )}

      <div className="card review__sum">
        <p>
          <b className="num">{due.length}</b> ready now
        </p>
        <p>
          <b className="num">{resting.length}</b> resting until tomorrow
        </p>
        <p>
          <b className="num">{cleared.length}</b> cleared
        </p>
        {due.length > 0 ? (
          <button className="btn btn--coral" onClick={() => (setScore(null), setQueue(due.slice(0, SITTING)))}>
            <RotateCcw size={16} /> Review {Math.min(due.length, SITTING)} now
          </button>
        ) : (
          <Link to="/app" className="btn btn--ghost">
            Back to training
          </Link>
        )}
      </div>

      {list.length === 0 && <p className="muted">Nothing here yet. Mistakes from lessons, zone tests and mock assessments will appear on their own.</p>}

      <MissReview misses={due} title="Ready now: what you answered" />
    </div>
  )
}
