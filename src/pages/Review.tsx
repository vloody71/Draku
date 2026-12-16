import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Play } from 'lucide-react'
import Dots from '../components/me/Dots'
import ReviewQueue from '../components/me/ReviewQueue'
import { plural, plus } from '../components/me/fmt'
import MissReview from '../components/MissReview'
import Practice, { type PracticeResult } from '../components/Practice'
import PuzzlePlay from '../components/PuzzlePlay'
import { findMethod } from '../lib/catalog'
import { made, nextItem, type Miss } from '../lib/course'
import { backLabel, reviewGroups, subjectOf } from '../lib/insights'
import { puzzleFrom } from '../lib/logic'
import { dueOf, isCleared, loadMistakes, nextBack, reviewQueue, saveMistakes, settled, winsNeeded, type Mistake } from '../lib/mistakes'
import { useScrollTop } from '../lib/scroll'
import { SKILLS, store, type Skill } from '../lib/store'

/** questions in one review sitting */
const SITTING = 8
const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const nameOf = (k: Skill | null) => (k ? SKILLS.find((s) => s.id === k)!.name : 'Other')
const sk = (k: Skill | null) => (k ? `sk-${k}` : '')

interface Answer {
  ok: boolean
  skill: Skill | null
  /** rating gained for it, misses aren't rated */
  delta: number
  /** this answer cleared the entry */
  cleared: boolean
  /** the kind of question, and the entry as it stands after this answer */
  title: string
  entry: Pick<Mistake, 'kind' | 'wins'>
}

/** one sitting, each entry comes back as a fresh question of the same kind with two tries and Alden on a miss */
function Run({ queue, onDone }: { queue: Mistake[]; onDone: (answers: Answer[]) => void }) {
  const [at, setAt] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  /** logic puzzles, answered and waiting for the student to move on */
  const [solved, setSolved] = useState<boolean | null>(null)
  /** the entry whose miss is already saved, so one question is never counted twice */
  const saved = useRef<string | null>(null)
  useScrollTop(at)
  const cur = queue[at]
  const sub = subjectOf(cur.item)
  const skills = useMemo(() => queue.map((m) => subjectOf(m.item).skill), [queue])
  const puzzle = puzzleFrom(cur.item.from)
  // a fresh question from the same generator, never the one that was missed
  // only a one-off puzzle comes back as itself
  const item = useMemo(() => {
    const f = findMethod(cur.item.from)
    return f ? nextItem(() => made(f.method), cur.item) : cur.item
  }, [cur])

  /** a miss is saved the moment it happens, with the question just asked and the answer given to it, so leaving early loses nothing */
  function missed(m?: Miss) {
    if (saved.current === cur.id) return
    saved.current = cur.id
    saveMistakes(settled(loadMistakes(), cur.id, false, Date.now(), m))
  }

  function settle(ok: boolean) {
    if (ok) saveMistakes(settled(loadMistakes(), cur.id, true, Date.now()))
    else missed()
    // a right answer earns a little rating against the level of its zone or puzzle, a miss costs nothing here
    const delta = ok && sub.skill ? store.nudge(sub.skill, { activity: 'review', level: sub.level, score: 1, questions: 1 }, `Review · ${sub.title}`, !answers.some((a) => a.skill === sub.skill && a.delta !== 0)).delta : 0
    const entry = { kind: cur.kind, wins: cur.wins + 1 }
    const next = [...answers, { ok, skill: sub.skill, delta, cleared: ok && entry.wins >= winsNeeded(cur), title: sub.title, entry }]
    setAnswers(next)
    setSolved(null)
    if (at + 1 >= queue.length) onDone(next)
    else setAt(at + 1)
  }

  const last = answers[answers.length - 1]
  const status =
    cur.kind === 'skipped'
      ? `Skipped on ${day(cur.at)}. One right answer clears it.`
      : cur.wins > 0
        ? `Missed on ${day(cur.at)} and right once since. One more right answer clears it.`
        : `Missed on ${day(cur.at)}. Two right answers, a day apart, clear it.`

  return (
    <>
      <div className="sitting">
        <ol className="sitting__bar" aria-hidden="true">
          {queue.map((m, i) => (
            <li key={m.id} className={`${sk(skills[i])} ${answers[i] ? (answers[i].ok ? 'is-right' : 'is-miss') : i === at ? 'is-now' : ''}`} />
          ))}
        </ol>
        <span className="sitting__count num">
          {at + 1} of {queue.length}
        </span>
      </div>
      <p className={`sitting__last ${last ? (last.ok ? 'is-right' : 'is-miss') : ''}`} role="status">
        {last &&
          (last.ok
            ? `Right${last.delta > 0 ? `, ${plus(last.delta)} ${nameOf(last.skill)}` : ''}. ${last.cleared ? 'That one is cleared.' : 'It rests until tomorrow.'}`
            : 'Missed. It stays on the list for the next round.')}
      </p>
      <div className={`card card--play lesson rv-q ${sk(sub.skill)}`}>
        <div className="pz__head">
          <span className="tag tag--skill">{nameOf(sub.skill)}</span>
          <Dots m={cur} />
        </div>
        {/* a puzzle shows its own title */}
        {!puzzle && <h2 className="rv-q__title">{sub.title}</h2>}
        <p className="fine">
          {status} {puzzle ? 'The puzzle comes back as it was.' : 'This is a new question of the same kind.'}
        </p>
        {puzzle ? (
          <PuzzlePlay
            key={cur.id}
            puzzle={puzzle}
            onResult={(ok, picked) => {
              if (!ok) missed(picked === undefined ? undefined : { item: cur.item, given: picked })
              setSolved(ok)
            }}
            footer={
              solved !== null && (
                <button className="btn btn--skill btn--block" onClick={() => settle(solved)}>
                  {at + 1 >= queue.length ? 'Finish' : 'Next'} <ArrowRight size={16} />
                </button>
              )
            }
          />
        ) : (
          <Practice key={cur.id} make={() => item} count={1} onMiss="explain" bank={false} onAnswer={(_, ok, given) => !ok && missed({ item, given })} onDone={(r: PracticeResult) => settle(r.correct === 1)} />
        )}
      </div>
    </>
  )
}

/** a finished sitting with its score, a dot per question and the rating it earned in each subject */
function Summary({ answers }: { answers: Answer[] }) {
  const right = answers.filter((a) => a.ok).length
  const cleared = answers.filter((a) => a.cleared).length
  const fixed = answers.filter((a) => a.ok)
  const gains = SKILLS.map((k): [Skill, number] => [k.id, answers.filter((a) => a.skill === k.id).reduce((n, a) => n + a.delta, 0)]).filter(([, d]) => d !== 0)
  return (
    <section className="card rv-done" role="status" aria-label="Review finished">
      <div className="rv-done__score">
        <b className="num">
          {right}/{answers.length}
        </b>
        <span>right first time</span>
      </div>
      <ol className="rv-done__dots" aria-hidden="true">
        {answers.map((a, i) => (
          <li key={i} className={`${sk(a.skill)} ${a.ok ? 'is-right' : 'is-miss'}`} />
        ))}
      </ol>
      {gains.length > 0 && (
        <ul className="rv-done__gains">
          {gains.map(([k, d]) => (
            <li key={k} className={`sk-${k}`}>
              <b className="num sc">{plus(d)}</b> {nameOf(k)}
            </li>
          ))}
        </ul>
      )}
      {fixed.length > 0 && (
        <ul className="rq__list rv-done__fixed" aria-label="What you got right this time">
          {fixed.map((a, i) => (
            <li key={i} className={`rq__row ${sk(a.skill)}`}>
              <span className="rq__title">{a.title}</span>
              <Dots m={a.entry} />
              <span className="rq__when">{a.cleared ? 'Cleared' : 'Once more tomorrow'}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="fine">
        {cleared > 0 && `${plural(cleared, 'entry', 'entries')} cleared. `}
        {right > 0 && 'Right answers rest until tomorrow. '}
        {right < answers.length && 'Misses are ready again now.'}
      </p>
    </section>
  )
}

export default function Review() {
  const [list, setList] = useState(loadMistakes)
  const [run, setRun] = useState<{ queue: Mistake[]; kind: Mistake['kind'] } | null>(null)
  const [done, setDone] = useState<Answer[] | null>(null)
  const [now, setNow] = useState(() => Date.now())
  // starting a sitting and finishing one both open a new view at its top
  useScrollTop(run ? 'run' : 'list')

  const wrong = dueOf(list, 'wrong', now)
  const skipped = dueOf(list, 'skipped', now)
  const groups = reviewGroups(list, now)
  const cleared = list.filter(isCleared).length
  const back = nextBack(list, now)
  const sitting = reviewQueue(wrong, SITTING)
  const mix = SKILLS.map((k) => ({ ...k, n: wrong.filter((m) => subjectOf(m.item).skill === k.id).length })).filter((k) => k.n > 0)

  function refresh() {
    setNow(Date.now())
    setList(loadMistakes())
    setRun(null)
  }

  const start = (kind: Mistake['kind']) => {
    setDone(null)
    setRun({ kind, queue: reviewQueue(kind === 'wrong' ? wrong : skipped, SITTING) })
  }

  if (run)
    return (
      <div className="page page--narrow">
        <button className="link" onClick={refresh}>
          <ArrowLeft size={15} /> Stop and go back
        </button>
        <Run
          queue={run.queue}
          onDone={(answers) => {
            // the whole sitting is one session, however many answers moved a rating
            store.note({ kind: 'review', label: `Review · ${answers.filter((a) => a.ok).length}/${answers.length}` })
            setDone(answers)
            refresh()
          }}
        />
      </div>
    )

  return (
    <div className="page rv-page">
      <header className="page__head">
        <div>
          <p className="eyebrow">Review</p>
          <h1>Your mistakes</h1>
          <p className="muted page__lede">Similar questions are grouped into one entry, which comes back as a new question of the same kind. Get it right twice, a day apart, and it's cleared.</p>
        </div>
      </header>

      {done && <Summary answers={done} />}

      <section className={`card rv-start ${wrong.length ? '' : 'is-idle'}`} aria-label="Start a review">
        {wrong.length > 0 ? (
          <>
            <div className="rv-start__count">
              <b className="num">{wrong.length}</b>
              <span>{wrong.length === 1 ? 'question type to fix' : 'question types to fix'}</span>
            </div>
            <div className="rv-start__go">
              <button className="btn btn--coral rv-start__btn" onClick={() => start('wrong')}>
                <Play size={18} /> Start review
              </button>
              <small>
                {sitting.length < wrong.length ? `The ${sitting.length} most missed first, the rest next time.` : `${plural(sitting.length, 'question')}, most missed first.`} Each right
                answer adds a little to that subject's rating.
              </small>
            </div>
            <ul className="rv-start__mix" aria-label="Ready, by subject">
              {mix.map((k) => (
                <li key={k.id} className={`tag tag--skill sk-${k.id}`}>
                  <b className="num">{k.n}</b> {k.name}
                </li>
              ))}
            </ul>
          </>
        ) : list.some((m) => !isCleared(m)) ? (
          <p className="rv-start__line">
            <b>Nothing ready right now.</b>{' '}
            {back ? `The next one is back ${backLabel(back, now)}.` : skipped.length ? 'Only skipped questions are waiting.' : ''}
          </p>
        ) : (
          <div className="rv-start__idle">
            <p>
              <b>Nothing to review.</b> Get a question wrong in a lesson, a test, a mock or a logic puzzle and it lands here.
            </p>
            <Link to="/app" className="btn btn--ghost btn--sm">
              Back to training
            </Link>
          </div>
        )}
      </section>

      {skipped.length > 0 && (
        <section className="card rv-skip" aria-label="Skipped questions">
          <p>
            <b className="num">{skipped.length}</b> {skipped.length === 1 ? 'skipped question type' : 'skipped question types'}.{' '}
            <span className="muted">Similar questions are grouped, so you practise each kind once. These are kept apart from your mistakes, and one right answer clears each.</span>
          </p>
          <button className="btn btn--ghost btn--sm" onClick={() => start('skipped')}>
            Practise {Math.min(skipped.length, SITTING)}
          </button>
        </section>
      )}

      {groups.length > 0 && (
        <>
          <div className="page__row">
            <h2 className="page__h">By subject</h2>
            <span className="fine">
              <span className="dots dots--key" aria-hidden="true">
                <i className="is-on" />
                <i />
              </span>{' '}
              right answers so far · <b className="num">{cleared}</b> cleared
            </span>
          </div>
          <ReviewQueue groups={groups} now={now} />
        </>
      )}

      {wrong.length + skipped.length > 0 && (
        <details className="rv-past">
          <summary>What you answered last time</summary>
          <MissReview misses={wrong} title="Wrong answers" />
          <MissReview misses={skipped} title="Skipped" />
        </details>
      )}
    </div>
  )
}
