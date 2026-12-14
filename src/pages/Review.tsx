import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import MissReview from '../components/MissReview'
import Practice, { type PracticeResult } from '../components/Practice'
import PuzzlePlay from '../components/PuzzlePlay'
import { findMethod } from '../lib/catalog'
import { made, nextItem } from '../lib/course'
import { puzzleFrom } from '../lib/logic'
import { dueOf, isCleared, loadMistakes, reviewQueue, saveMistakes, settled, winsNeeded, type Mistake } from '../lib/mistakes'
import { store } from '../lib/store'

/** questions in one review sitting */
const SITTING = 8
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const kinds = (n: number) => `${n} ${n === 1 ? 'kind' : 'kinds'} of question`

/** One sitting: each due entry comes back as a fresh question of the same kind, with two tries and Alden on a miss. */
function Run({ queue, onDone }: { queue: Mistake[]; onDone: (right: number) => void }) {
  const [at, setAt] = useState(0)
  const [right, setRight] = useState(0)
  /** logic puzzles: answered, waiting for the student to move on */
  const [solved, setSolved] = useState<boolean | null>(null)
  const cur = queue[at]
  const found = findMethod(cur.item.from)
  const puzzle = puzzleFrom(cur.item.from)
  // a fresh question from the same generator, never the one that was missed; only a one-off puzzle comes back as itself
  const item = useMemo(() => {
    const f = findMethod(cur.item.from)
    return f ? nextItem(() => made(f.method), cur.item) : cur.item
  }, [cur])

  function settle(ok: boolean) {
    saveMistakes(settled(loadMistakes(), cur.id, ok, Date.now()))
    const total = right + (ok ? 1 : 0)
    setRight(total)
    setSolved(null)
    if (at + 1 >= queue.length) onDone(total)
    else setAt(at + 1)
  }

  const need = winsNeeded(cur)
  return (
    <div className="card card--play lesson">
      <div className="pz__head">
        <span className="tag">{found ? found.method.title : puzzle ? 'Logic · the same puzzle' : 'Same question again'}</span>
        <span className="tag tag--coral num">
          {at + 1} of {queue.length}
        </span>
      </div>
      <p className="fine">
        {cur.kind === 'skipped' ? `You skipped this kind of question on ${day(cur.at)}. One right answer clears it.` : `You missed this kind of question on ${day(cur.at)}. `}
        {cur.kind === 'wrong' && (cur.wins > 0 ? 'One right answer so far: this one clears it.' : `${need} right answers, a day apart, clear it.`)}
      </p>
      {puzzle ? (
        <PuzzlePlay
          key={cur.id}
          puzzle={puzzle}
          onResult={(ok) => setSolved(ok)}
          footer={
            solved !== null && (
              <button className="btn btn--coral btn--block" onClick={() => settle(solved)}>
                {at + 1 >= queue.length ? 'Finish' : 'Next'} <ArrowRight size={16} />
              </button>
            )
          }
        />
      ) : (
        <Practice key={cur.id} make={() => item} count={1} onMiss="explain" bank={false} onDone={(r: PracticeResult) => settle(r.correct === 1)} />
      )}
    </div>
  )
}

export default function Review() {
  const [list, setList] = useState(loadMistakes)
  const [run, setRun] = useState<{ queue: Mistake[]; kind: Mistake['kind'] } | null>(null)
  const [score, setScore] = useState<{ right: number; of: number } | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const wrong = dueOf(list, 'wrong', now)
  const skipped = dueOf(list, 'skipped', now)
  const resting = list.filter((m) => !isCleared(m) && m.nextAt > now)
  const cleared = list.filter(isCleared)

  function back() {
    setNow(Date.now())
    setList(loadMistakes())
    setRun(null)
  }

  const start = (kind: Mistake['kind']) => {
    setScore(null)
    setRun({ kind, queue: reviewQueue(kind === 'wrong' ? wrong : skipped, SITTING) })
  }

  if (run)
    return (
      <div className="page page--narrow">
        <button className="link" onClick={back}>
          <ArrowLeft size={15} /> Back to review
        </button>
        <Run
          queue={run.queue}
          onDone={(right) => {
            store.note({ kind: 'test', label: `${run.kind === 'wrong' ? 'Mistake review' : 'Skipped questions'} · ${right}/${run.queue.length}` })
            setScore({ right, of: run.queue.length })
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
        A wrong answer in a lesson, a test, a mock or a logic puzzle lands here, one entry for each kind of question. It comes back as a new question
        of the same kind and leaves once you have answered that kind right twice, a day apart. Questions you skipped are kept apart: skipping is
        not a mistake. Review does not change your rating.
      </p>

      {score && (
        <p className="report__vs" role="status">
          <b className="num">
            {score.right} of {score.of}
          </b>{' '}
          right first time. Right answers rest until tomorrow; misses are ready again now.
        </p>
      )}

      <div className="grid2">
        <div className="card review__sum">
          <h3>Wrong answers</h3>
          <p>
            <b className="num">{wrong.length}</b> ready now
          </p>
          <p className="fine">{wrong.length ? `${kinds(wrong.length)}. Repeated mistakes come first.` : 'Nothing to review right now.'}</p>
          {wrong.length > 0 && (
            <button className="btn btn--coral" onClick={() => start('wrong')}>
              <RotateCcw size={16} /> Review {Math.min(wrong.length, SITTING)} now
            </button>
          )}
        </div>
        <div className="card review__sum">
          <h3>Skipped questions</h3>
          <p>
            <b className="num">{skipped.length}</b> to practise
          </p>
          <p className="fine">{skipped.length ? `${kinds(skipped.length)} you left unanswered in a timed test.` : 'Nothing skipped is waiting.'}</p>
          {skipped.length > 0 && (
            <button className={`btn ${wrong.length ? 'btn--ghost' : 'btn--coral'}`} onClick={() => start('skipped')}>
              Practise {Math.min(skipped.length, SITTING)} skipped
            </button>
          )}
        </div>
      </div>

      <p className="fine">
        <b className="num">{resting.length}</b> resting until tomorrow · <b className="num">{cleared.length}</b> cleared
      </p>

      {list.length === 0 && <p className="muted">Nothing here yet. Mistakes from lessons, zone tests, mock assessments and logic puzzles will appear on their own.</p>}
      {wrong.length + skipped.length === 0 && (
        <Link to="/app" className="btn btn--ghost">
          Back to training
        </Link>
      )}

      <MissReview misses={wrong} title="Wrong answers: what you gave" />
      <MissReview misses={skipped} title="Skipped" />
    </div>
  )
}
