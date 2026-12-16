import { useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, Play } from 'lucide-react'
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
import { DAY, dueOf, isCleared, loadMistakes, nextBack, reviewQueue, saveMistakes, settled, winsNeeded, type Mistake } from '../lib/mistakes'
import { nextStep } from '../lib/next'
import { useScrollTop } from '../lib/scroll'
import { SKILLS, store, useStore, type Skill } from '../lib/store'
import { tutorContext } from '../lib/tutor'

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

/** what one right answer in review changed: the method, the attempt before, how far it is from mastered and the rating */
function Corrected({ was, now }: { was: Mistake; now: Answer }) {
  const [at] = useState(() => Date.now())
  const skipped = was.kind === 'skipped'
  const words = was.item.options || skipped ? '' : tutorContext(was.item, was.given).given
  return (
    <section className={`fixed-card ${sk(now.skill)}`} role="status" aria-label="Result">
      <h3>
        <Check size={20} /> {skipped ? 'Skipped question solved' : now.cleared ? 'Method mastered' : 'Mistake corrected'}
      </h3>
      <p className="fixed-card__title">{now.title}</p>
      <dl>
        <div>
          <dt>{was.wins > 0 ? 'Review before this' : 'Previous attempt'}</dt>
          <dd>{skipped ? 'Skipped' : was.wins > 0 ? 'Correct' : `Incorrect${words ? `, you answered ${words}` : ''}`}</dd>
        </div>
        <div>
          <dt>Current attempt</dt>
          <dd className="is-right">Correct, first try</dd>
        </div>
        <div>
          <dt>Mastery</dt>
          <dd>
            <Dots m={now.entry} />
          </dd>
        </div>
        <div>
          <dt>{nameOf(now.skill)} rating</dt>
          <dd className="num">{now.delta > 0 ? plus(now.delta) : 'No change'}</dd>
        </div>
      </dl>
      <p className="muted">
        {skipped
          ? 'One right answer clears a skipped question.'
          : now.cleared
            ? 'Right twice, a day apart, so it leaves your review list.'
            : `One more right answer masters this method. It comes back ${backLabel(at + DAY, at)}.`}
      </p>
    </section>
  )
}

/** one sitting, each entry comes back as a fresh question of the same kind with two tries and Alden on a miss */
function Run({ queue, onAnswer, onDone }: { queue: Mistake[]; onAnswer: (answers: Answer[]) => void; onDone: () => void }) {
  const [at, setAt] = useState(0)
  const [answers, setAnswers] = useState<Answer[]>([])
  /** logic puzzles, answered and waiting for the student to move on */
  const [solved, setSolved] = useState<boolean | null>(null)
  /** the answer just got right, shown before moving on */
  const [fixed, setFixed] = useState<Answer | null>(null)
  /** when this sitting was counted as a session, null until its first answer */
  const session = useRef<number | null>(null)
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

  /** count the sitting from its first answer, then keep its score up to date */
  function tally(right: number, answered: number) {
    session.current = store.reviewSitting(session.current, right, answered)
  }

  /** the outcome of the question on screen, saved at once. `tried` is false when a lab was given up */
  function settle(ok: boolean, tried = true) {
    if (ok) saveMistakes(settled(loadMistakes(), cur.id, true, Date.now()))
    else missed()
    // a right answer earns a little rating against the level of its zone or puzzle, a miss costs nothing here
    const delta =
      ok && sub.skill
        ? store.nudge(
            sub.skill,
            { activity: 'review', level: sub.level, score: 1, questions: 1 },
            `Review · ${sub.title}`,
            !answers.some((a) => a.skill === sub.skill && a.delta !== 0),
          ).delta
        : 0
    const entry = { kind: cur.kind, wins: cur.wins + 1 }
    const next = [...answers, { ok, skill: sub.skill, delta, cleared: ok && entry.wins >= winsNeeded(cur), title: sub.title, entry }]
    if (tried || session.current !== null) tally(next.filter((a) => a.ok).length, next.length)
    setAnswers(next)
    onAnswer(next)
    if (ok) setFixed(next[next.length - 1])
  }

  function go() {
    setFixed(null)
    setSolved(null)
    if (at + 1 >= queue.length) onDone()
    else setAt(at + 1)
  }

  const onward = (
    <button className="btn btn--skill btn--block" autoFocus onClick={go}>
      {at + 1 >= queue.length ? 'Finish' : 'Next question'} <ArrowRight size={16} />
    </button>
  )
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
          !fixed &&
          (last.ok
            ? `Right${last.delta > 0 ? `, ${plus(last.delta)} ${nameOf(last.skill)}` : ''}. ${last.cleared ? 'That one is cleared.' : 'It rests until tomorrow.'}`
            : 'Missed. It stays on the list for the next round.')}
      </p>
      <div className={`card card--play lesson rv-q ${sk(sub.skill)}`}>
        <div className="pz__head">
          <span className="tag tag--skill">{nameOf(sub.skill)}</span>
          {!fixed && <Dots m={cur} />}
        </div>
        {/* a puzzle shows its own title, and so does the result of a right answer */}
        {!puzzle && !fixed && <h2 className="rv-q__title">{sub.title}</h2>}
        {!fixed && (
          <p className="fine">
            {status} {puzzle ? 'The puzzle comes back as it was.' : 'This is a new question of the same kind.'}
          </p>
        )}
        {puzzle ? (
          <PuzzlePlay
            key={cur.id}
            puzzle={puzzle}
            onResult={(ok, picked) => {
              if (!ok) missed(picked === undefined ? undefined : { item: cur.item, given: picked })
              settle(ok, ok || picked !== undefined)
              setSolved(ok)
            }}
            footer={
              solved !== null && (
                <>
                  {fixed && <Corrected was={cur} now={fixed} />}
                  {onward}
                </>
              )
            }
          />
        ) : fixed ? (
          <>
            <Corrected was={cur} now={fixed} />
            {onward}
          </>
        ) : (
          <Practice
            key={cur.id}
            make={() => item}
            count={1}
            onMiss="explain"
            bank={false}
            where={`Review · ${sub.title}`}
            onAnswer={(_, ok, given) => {
              if (ok) return
              missed({ item, given })
              // counted now, so leaving in the middle of this question still counts as training
              tally(answers.filter((a) => a.ok).length, answers.length + 1)
              onAnswer([...answers, { ok: false, skill: sub.skill, delta: 0, cleared: false, title: sub.title, entry: { kind: 'wrong', wins: 0 } }])
            }}
            onDone={(r: PracticeResult) => {
              const ok = r.correct === 1
              settle(ok)
              if (!ok) go()
            }}
          />
        )}
      </div>
    </>
  )
}

/** a finished sitting with its score, a dot per question and the rating it earned in each subject */
function Summary({ answers, left }: { answers: Answer[]; left: number }) {
  const s = useStore()
  const [now] = useState(() => Date.now())
  const next = nextStep(s, dueOf(loadMistakes(), 'wrong', now).length, now, 'review')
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
        {left > 0 && `You stopped early. Your answers and rating are saved as one session, and ${plural(left, 'question')} can wait until you are ready. `}
        {cleared > 0 && `${plural(cleared, 'entry', 'entries')} cleared. `}
        {right > 0 && 'Right answers rest until tomorrow. '}
        {right < answers.length && 'Misses are ready again now.'}
      </p>
      {next && (
        <Link to={next.to} className="btn btn--coral btn--sm rv-done__next">
          Up next: {next.title} <ArrowRight size={15} />
        </Link>
      )}
    </section>
  )
}

export default function Review() {
  const [list, setList] = useState(loadMistakes)
  const [run, setRun] = useState<{ queue: Mistake[]; kind: Mistake['kind'] } | null>(null)
  const [done, setDone] = useState<{ answers: Answer[]; left: number } | null>(null)
  /** answers of the sitting under way, kept here so stopping early can still show them */
  const sofar = useRef<Answer[]>([])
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

  /** back to the list, with what was answered in this sitting on top */
  function leave() {
    const answers = sofar.current
    if (run && answers.length > 0) setDone({ answers, left: run.queue.length - answers.length })
    setNow(Date.now())
    setList(loadMistakes())
    setRun(null)
  }

  const start = (kind: Mistake['kind']) => {
    setDone(null)
    sofar.current = []
    setRun({ kind, queue: reviewQueue(kind === 'wrong' ? wrong : skipped, SITTING) })
  }

  if (run)
    return (
      <div className="page page--narrow">
        <button className="link" onClick={leave}>
          <ArrowLeft size={15} /> Stop and go back
        </button>
        <Run queue={run.queue} onAnswer={(a) => (sofar.current = a)} onDone={leave} />
      </div>
    )

  return (
    <div className="page rv-page">
      <header className="page__head">
        <div>
          <p className="eyebrow">Review</p>
          <h1>Your mistakes</h1>
          <p className="muted page__lede">
            Similar questions are grouped into one entry, which comes back as a new question of the same kind. Get it right twice, a day apart, and it's
            cleared.
          </p>
        </div>
      </header>

      {done && <Summary {...done} />}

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
                {sitting.length < wrong.length
                  ? `The ${sitting.length} most missed first, the rest next time.`
                  : `${plural(sitting.length, 'question')}, most missed first.`}{' '}
                Each right answer adds a little to that subject's rating.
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
            <span className="muted">
              Similar questions are grouped, so you practise each kind once. These are kept apart from your mistakes, and one right answer clears each.
            </span>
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
