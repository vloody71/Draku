import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import MissReview from '../components/MissReview'
import MyDragon from '../components/MyDragon'
import Practice, { type PracticeResult } from '../components/Practice'
import PuzzlePlay from '../components/PuzzlePlay'
import RatingChange from '../components/path/RatingChange'
import SessionReview from '../components/review/SessionReview'
import type { Miss } from '../lib/course'
import { nextPart, playedSet, rightCount, type DailyPart, type DailySet } from '../lib/daily'
import { puzzleItem } from '../lib/logic'
import { addMistake } from '../lib/mistakes'
import type { Change } from '../lib/rating'
import { dailyAnswers, dailyDone, store, useStore, utcDay } from '../lib/store'

const DAY_MS = 86_400_000

/** the set's UTC day written out, like "15 December 2026" */
const longDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
/** when the next set starts, on the player's own clock */
const nextStart = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

type After = { change: Change } | { unrated: string }

export default function DailyPage() {
  const { part: param } = useParams()
  const s = useStore()
  // the set for the UTC day the page was opened on, kept for the whole visit so midnight mid-question changes nothing
  const [day] = useState(() => utcDay())
  const set = useMemo(() => playedSet(day, { daily: s.daily }), [day, s.daily])
  const done = dailyDone(s, day)
  const part = set.parts.find((p) => p.id === param)

  if (param && !part) return <Navigate to="/app/daily" replace />
  if (!part) {
    const next = nextPart(set, done)
    if (next) return <Navigate to={`/app/daily/${next.id}`} replace />
  }

  return (
    <div className={`page page--narrow cpage ${part ? `sk-${part.skill}` : ''}`}>
      <Link className="link" to="/app">
        <ArrowLeft size={15} /> Home
      </Link>
      <header className="page__head">
        <div>
          <p className="eyebrow">Daily set · {longDay(day)}</p>
          <h1>{part ? part.name : 'Done for today'}</h1>
        </div>
        <span className="chip">
          <b className="num">
            {done.length}/{set.parts.length}
          </b>{' '}
          done
        </span>
      </header>
      <p className="fine">The same questions for every player today, one go at each. A new set starts at 00:00 UTC ({nextStart(day)} your time).</p>
      <nav className="filters" aria-label="Parts of today's set">
        {set.parts.map((p) => (
          <Link
            key={p.id}
            to={`/app/daily/${p.id}`}
            className={`filter filter--skill sk-${p.skill} ${p.id === part?.id ? 'is-on' : ''}`}
            aria-current={p.id === part?.id ? 'page' : undefined}
          >
            {done.includes(p.id) ? <Check size={13} /> : <span className="filter__dot" />}
            {p.name}
          </Link>
        ))}
      </nav>
      {part ? (
        <div className="card card--play lesson">
          {part.puzzle ? <LogicPart key={`${day}/${part.id}`} set={set} part={part} /> : <QuestionPart key={`${day}/${part.id}`} set={set} part={part} />}
        </div>
      ) : (
        <Summary set={set} />
      )}
    </div>
  )
}

/** where to go after a part, the next one left or home once the set is done */
function NextLink({ set, part }: { set: DailySet; part: DailyPart }) {
  const s = useStore()
  const next = nextPart(set, dailyDone(s, set.day), part.id)
  return next ? (
    <Link className="btn btn--skill" to={`/app/daily/${next.id}`}>
      Next: {next.name} <ArrowRight size={16} />
    </Link>
  ) : (
    <Link className="btn btn--skill" to="/app">
      Set done. Back to Home <ArrowRight size={16} />
    </Link>
  )
}

/** a part of typed or picked questions, each answer saved as it's given and the part rated once at the end */
function QuestionPart({ set, part }: { set: DailySet; part: DailyPart }) {
  const s = useStore()
  const answers = dailyAnswers(s, part.id, set.day)
  const finished = dailyDone(s, set.day).includes(part.id)
  const [after, setAfter] = useState<After | null>(null)
  /** this visit's answers with their times, for the review, gone after a reload as the saved answers carry no times */
  const [run, setRun] = useState<PracticeResult | null>(null)

  function finish(r?: PracticeResult) {
    if (r) setRun(r)
    const cur = store.get()
    if (dailyDone(cur, set.day).includes(part.id)) return
    const given = dailyAnswers(cur, part.id, set.day)
    const right = rightCount(given)
    const change = store.rate(
      part.skill,
      { activity: 'daily', level: part.level, score: right / part.count, questions: part.count },
      { kind: 'daily', label: `Daily set · ${part.name} · ${right}/${part.count}` },
      {},
      { day: set.day, part: part.id },
      // the bonus, the energy and the streak are for having a go, right or wrong
      given.some((a) => a.given !== 'skipped'),
    )
    setAfter({ change })
  }

  function answer(i: number, right: boolean, given: string | number) {
    // save only the answer the list is waiting for, another tab may have moved on
    if (dailyAnswers(store.get(), part.id, set.day).length === i) store.dailyAnswer(set.day, part.id, { given, right }, part.items)
  }

  if (!finished && answers.length < part.count)
    return (
      <>
        <div className="pz__head">
          <span className="tag tag--skill">Daily set</span>
          <span className="tag num">{part.level}</span>
        </div>
        <p className="muted">{part.blurb} One go at each question; a skip counts as a miss.</p>
        <Practice items={part.items} start={answers.length} count={part.count} onMiss="skip" hint={part.hint} onAnswer={answer} onDone={finish} />
      </>
    )

  const right = rightCount(answers)
  const misses: Miss[] = answers.flatMap((a, i) => (a.right || !part.items[i] ? [] : [{ item: part.items[i], given: a.given }]))
  return (
    <div className="sprint__done">
      <MyDragon size={90} cheer={right / part.count >= 0.7} />
      <p className="sprint__score">
        <b className="num">
          {right}/{part.count}
        </b>
        right
      </p>
      {after && 'change' in after ? (
        <>
          <RatingChange change={after.change} />
          {answers.every((a) => a.given === 'skipped') && (
            <p className="fine">
              Every question was skipped, so there is no daily bonus, no energy for your dragon and no day on your streak. One answer, right or wrong, is enough
              next time.
            </p>
          )}
        </>
      ) : finished ? (
        <p className="fine">Finished earlier today.</p>
      ) : (
        // every answer is saved but the part was never rated, for instance when another tab gave the last one
        <button className="btn btn--skill" onClick={() => finish()}>
          Rate this part
        </button>
      )}
      <div className="arena__again">
        <NextLink set={set} part={part} />
      </div>
      {run && run.log.length > 0 ? <SessionReview log={run.log} seconds={run.seconds} step="daily" showNext={false} /> : <MissReview misses={misses} />}
    </div>
  )
}

/** the day's logic puzzle, rated by the same rules as the Logic path plus the daily bonus */
function LogicPart({ set, part }: { set: DailySet; part: DailyPart }) {
  const s = useStore()
  const puzzle = part.puzzle!
  const finished = dailyDone(s, set.day).includes(part.id)
  const [after, setAfter] = useState<After | null>(null)

  function result(correct: boolean, picked?: number) {
    const cur = store.get()
    if (dailyDone(cur, set.day).includes(part.id)) return
    store.dailyAnswer(set.day, part.id, { given: picked ?? (correct ? 'solved' : 'gave up'), right: correct }, [puzzleItem(puzzle)])
    if (!correct && picked !== undefined) addMistake({ item: puzzleItem(puzzle), given: picked })
    const first = !cur.attempted.includes(puzzle.id)
    // as on the path, a puzzle solved before or missed twice isn't rated
    if (cur.solved.includes(puzzle.id) || (!first && !correct)) {
      store.markDaily(set.day, part.id)
      setAfter({
        unrated: cur.solved.includes(puzzle.id)
          ? 'Not rated, and no daily bonus: you solved this puzzle before.'
          : 'Not rated: a second miss on the same puzzle costs nothing.',
      })
      return
    }
    const change = store.rate(
      'logic',
      { activity: 'puzzle', level: puzzle.rating, score: correct ? 1 : 0, questions: 1, repeats: first ? 0 : 1 },
      { kind: 'daily', label: `Daily set · ${puzzle.title} · ${correct ? 'solved' : 'missed'}` },
      {
        attempted: first ? [...cur.attempted, puzzle.id] : cur.attempted,
        solved: correct ? [...cur.solved, puzzle.id] : cur.solved,
      },
      { day: set.day, part: part.id },
      // opening the solution without solving it is a skip
      correct || picked !== undefined,
    )
    setAfter({ change })
  }

  if (finished && !after) {
    const solved = rightCount(dailyAnswers(s, part.id, set.day)) > 0
    return (
      <>
        <p className="muted">Today's puzzle is done: {solved ? 'solved' : 'missed'}. Below you can play it again; a replay is not rated.</p>
        <div className="arena__again">
          <NextLink set={set} part={part} />
        </div>
        <PuzzlePlay puzzle={puzzle} showVideo={false} />
      </>
    )
  }

  return (
    <PuzzlePlay
      puzzle={puzzle}
      onResult={result}
      showVideo={false}
      footer={
        after && (
          <>
            {'change' in after ? <RatingChange change={after.change} /> : <p className="fine">{after.unrated}</p>}
            <div className="arena__again">
              <NextLink set={set} part={part} />
            </div>
          </>
        )
      }
    />
  )
}

/** what each of the five parts scored, once all are finished */
function Summary({ set }: { set: DailySet }) {
  const s = useStore()
  return (
    <div className="card">
      <MyDragon size={90} cheer />
      <h3>Today's set is done</h3>
      <ul className="mlist">
        {set.parts.map((p) => {
          const right = rightCount(dailyAnswers(s, p.id, set.day))
          return (
            <li key={p.id} className={`sk-${p.skill}`}>
              <span>
                <b>{p.name}</b>
                <small>{p.blurb}</small>
              </span>
              <span className="mlist__bar">
                <i style={{ width: `${(right / p.count) * 100}%`, background: 'var(--sc)' }} />
              </span>
              <b className="num">
                {right}/{p.count}
              </b>
              <span />
            </li>
          )
        })}
      </ul>
      <p className="muted">A new set starts at 00:00 UTC.</p>
    </div>
  )
}
