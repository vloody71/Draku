import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Brain, Calculator, Check, Clock, Dices, Flame, Puzzle, Shapes, Star } from 'lucide-react'
import MissReview from '../components/MissReview'
import MyDragon from '../components/MyDragon'
import Practice, { type PracticeResult } from '../components/Practice'
import PuzzlePlay from '../components/PuzzlePlay'
import RatingChange from '../components/path/RatingChange'
import SessionReview from '../components/review/SessionReview'
import ChanceGame from '../components/daily/ChanceGame'
import DailyRing from '../components/daily/DailyRing'
import OrderGame from '../components/daily/OrderGame'
import Stars from '../components/daily/Stars'
import TargetGame from '../components/daily/TargetGame'
import { CHALLENGES, challengeOf, chanceGame, chancePct, chanceStars, decimal, orderGame, orderStars, targetGame, targetStars } from '../lib/challenges'
import type { Miss } from '../lib/course'
import { nextPart, playedSet, rightCount, type DailyPart, type DailySet } from '../lib/daily'
import { puzzleItem } from '../lib/logic'
import { addMistake } from '../lib/mistakes'
import type { Change } from '../lib/rating'
import {
  challengesDone,
  dailyAnswers,
  dailyDone,
  liveStreak,
  store,
  useStore,
  utcDay,
  type ChallengeId,
  type ChallengeResult,
  type DailyId,
  type State,
} from '../lib/store'
import '../styles/daily.css'

const DAY_MS = 86_400_000
const PART_ICON: Record<DailyId, typeof Calculator> = { math: Calculator, prob: Dices, logic: Puzzle, patterns: Shapes, memory: Brain }

/** the set's UTC day written out, like "15 December" */
const longDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })

/** "4h 12m" until the next set at 00:00 UTC, ticking over every half minute */
function Countdown({ day }: { day: string }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])
  const left = Date.parse(`${day}T00:00:00Z`) + DAY_MS - now
  if (left <= 0) return <>a moment, reload for it</>
  const h = Math.floor(left / 3_600_000)
  const m = Math.ceil((left % 3_600_000) / 60_000)
  return <>{h > 0 ? `${h}h ${m}m` : `${m}m`}</>
}

/** what a part of the set shows on its step: the score once done, how far it got if left part-way, else its size */
function partStatus(s: State, p: DailyPart, day: string, done: boolean) {
  const answers = dailyAnswers(s, p.id, day)
  if (p.puzzle) return done ? (rightCount(answers) ? 'Solved' : 'Missed') : `1 puzzle, rated ${p.puzzle.rating}`
  if (done) return `${rightCount(answers)}/${p.count} right`
  return answers.length ? `${answers.length} of ${p.count} answered` : `${p.count} questions`
}

/** "a, b and c" */
const listOf = (xs: (string | number)[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`)

/** where to go next from anywhere in the daily: the first part of the set not done, then the first game, then the hub */
function nextStop(set: DailySet, s: State, from?: string): { to: string; name: string } | null {
  const done = dailyDone(s, set.day)
  const games = challengesDone(s, set.day)
  const part = nextPart(set, done, set.parts.some((p) => p.id === from) ? (from as DailyId) : undefined)
  if (part) return { to: `/app/daily/${part.id}`, name: part.name }
  const game = CHALLENGES.find((c) => !games[c.id] && c.id !== from)
  return game ? { to: `/app/daily/${game.id}`, name: game.name } : null
}

function NextLink({ set, from }: { set: DailySet; from: string }) {
  const s = useStore()
  const next = nextStop(set, s, from)
  return next ? (
    <Link className="btn btn--skill" to={next.to}>
      Next: {next.name} <ArrowRight size={16} />
    </Link>
  ) : (
    <Link className="btn btn--skill" to="/app/daily">
      All done. Back to Daily <ArrowRight size={16} />
    </Link>
  )
}

export default function DailyPage() {
  const { part: param } = useParams()
  const s = useStore()
  // the UTC day the page was opened on, kept for the whole visit so midnight mid-question changes nothing
  const [day] = useState(() => utcDay())
  const set = useMemo(() => playedSet(day, { daily: s.daily }), [day, s.daily])

  if (!param) return <Hub set={set} />
  const game = challengeOf(param)
  if (game) return <ChallengeView key={game.id} set={set} id={game.id} />
  const part = set.parts.find((p) => p.id === param)
  if (!part) return <Navigate to="/app/daily" replace />
  return <PartView set={set} part={part} />
}

/* ------------------------------- the hub ------------------------------- */

function Hub({ set }: { set: DailySet }) {
  const s = useStore()
  const day = set.day
  const done = dailyDone(s, day)
  const games = challengesDone(s, day)
  const total = set.parts.length + CHALLENGES.length
  const finished = done.length + Object.keys(games).length
  const stars = Object.values(games).reduce((n, r) => n + r.stars, 0)
  const next = nextStop(set, s)
  const upNext = nextPart(set, done)

  return (
    <div className="page dpage">
      <section className="card dh">
        <div className="dh__copy">
          <p className="eyebrow">Daily · {longDay(day)}</p>
          <h1>{next ? (finished === 0 ? 'Today’s daily' : `${total - finished} to go today`) : 'All done for today'}</h1>
          <p className="muted">
            {next
              ? 'A rated set across all five skills, then three quick games. Every player gets the same ones today.'
              : 'Every part and every game is finished. Come back tomorrow for a new set.'}
          </p>
          <div className="dh__chips">
            <span className="chip">
              <Flame size={14} /> <b className="num">{liveStreak(s)}</b> day streak
            </span>
            <span className="chip">
              <Star size={14} /> <b className="num">{stars}</b> of {CHALLENGES.length * 3} stars
            </span>
            <span className="chip">
              <Clock size={14} /> New set in{' '}
              <b className="num">
                <Countdown day={day} />
              </b>
            </span>
          </div>
          {next && (
            <Link className="btn btn--coral dh__go" to={next.to}>
              {finished === 0 ? 'Start' : 'Carry on'} with {next.name} <ArrowRight size={18} />
            </Link>
          )}
        </div>
        <div className="dh__side">
          <DailyRing done={finished} total={total} />
          <MyDragon size={96} cheer={!next} />
        </div>
      </section>

      <section className="dsec" aria-labelledby="daily-set">
        <div className="dsec__head">
          <h2 id="daily-set" className="page__h">
            The set
          </h2>
          <p className="fine">Rated, one go at each question. Each part you finish adds a daily bonus to that skill.</p>
        </div>
        <ol className="dset">
          {set.parts.map((p, i) => {
            const ok = done.includes(p.id)
            const Icon = PART_ICON[p.id]
            const now = upNext?.id === p.id
            return (
              <li key={p.id} className={`dset__step sk-${p.skill} ${ok ? 'is-done' : ''} ${now ? 'is-next' : ''}`}>
                <Link to={`/app/daily/${p.id}`} className="dset__link">
                  <span className="dset__dot">{ok ? <Check size={20} strokeWidth={3} /> : <Icon size={20} />}</span>
                  <span className="dset__text">
                    <small className="num">Part {i + 1}</small>
                    <b>{p.name}</b>
                    <small>{partStatus(s, p, day, ok)}</small>
                  </span>
                  {now && (
                    <span className="dset__go">
                      Up next <ArrowRight size={14} />
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="dsec" aria-labelledby="daily-games">
        <div className="dsec__head">
          <h2 id="daily-games" className="page__h">
            Challenges
          </h2>
          <p className="fine">Quick games scored in stars. They count towards your streak and leave your rating alone.</p>
        </div>
        <div className="dgames">
          {CHALLENGES.map((c) => {
            const r = games[c.id]
            return (
              <Link key={c.id} to={`/app/daily/${c.id}`} className={`card dgame ${r ? 'is-done' : ''}`}>
                <GameArt id={c.id} day={day} />
                <h3>{c.name}</h3>
                <p className="muted">{r ? `${r.text}.` : c.blurb}</p>
                <span className="dgame__foot">
                  <Stars n={r?.stars ?? 0} label={!!r} />
                  <span className="dgame__go">
                    {r ? 'Done' : 'Play'} <ArrowRight size={15} />
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}

/** a small picture of each game on its card, drawn from the day's own game */
function GameArt({ id, day }: { id: ChallengeId; day: string }) {
  const target = useMemo(() => (id === 'target' ? targetGame(day) : null), [id, day])
  const cards = useMemo(() => (id === 'order' ? orderGame(day) : null), [id, day])
  return (
    <span className={`dgame__art dgame__art--${id}`} aria-hidden>
      {target && (
        <>
          <b className="num">{target.target}</b>
          <span>
            {target.tiles.map((t, i) => (
              <i key={i} className="num">
                {t}
              </i>
            ))}
          </span>
        </>
      )}
      {cards &&
        cards.slice(0, 3).map((c, i) => (
          <i key={c.text} className="num" style={{ ['--k' as string]: i }}>
            {c.text}
          </i>
        ))}
      {id === 'chance' && (
        <>
          <span className="dgame__dots">
            {Array.from({ length: 20 }, (_, i) => (
              <i key={i} className={[1, 4, 6, 9, 13, 15, 18].includes(i) ? 'is-hit' : ''} />
            ))}
          </span>
          <b className="num">?%</b>
        </>
      )}
    </span>
  )
}

/* ------------------------------- a part of the set ------------------------------- */

type After = { change: Change } | { unrated: string }

function PartView({ set, part }: { set: DailySet; part: DailyPart }) {
  const s = useStore()
  const done = dailyDone(s, set.day)
  return (
    <div className={`page page--narrow cpage sk-${part.skill}`}>
      <Link className="link" to="/app/daily">
        <ArrowLeft size={15} /> Daily
      </Link>
      <header className="page__head">
        <div>
          <p className="eyebrow">Daily set · {longDay(set.day)}</p>
          <h1>{part.name}</h1>
        </div>
        <span className="chip">
          <b className="num">
            {done.length}/{set.parts.length}
          </b>{' '}
          parts done
        </span>
      </header>
      <nav className="filters" aria-label="Parts of today's set">
        {set.parts.map((p) => (
          <Link
            key={p.id}
            to={`/app/daily/${p.id}`}
            className={`filter filter--skill sk-${p.skill} ${p.id === part.id ? 'is-on' : ''}`}
            aria-current={p.id === part.id ? 'page' : undefined}
          >
            {done.includes(p.id) ? <Check size={13} /> : <span className="filter__dot" />}
            {p.name}
          </Link>
        ))}
      </nav>
      <div className="card card--play lesson">
        {part.puzzle ? <LogicPart key={`${set.day}/${part.id}`} set={set} part={part} /> : <QuestionPart key={`${set.day}/${part.id}`} set={set} part={part} />}
      </div>
    </div>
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
        <NextLink set={set} from={part.id} />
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
          <NextLink set={set} from={part.id} />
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
              <NextLink set={set} from={part.id} />
            </div>
          </>
        )
      }
    />
  )
}

/* ------------------------------- a challenge ------------------------------- */

const VERDICT = ['No stars this time', 'One star', 'Two stars', 'Three stars']

function ChallengeView({ set, id }: { set: DailySet; id: ChallengeId }) {
  const s = useStore()
  const day = set.day
  const game = challengeOf(id)!
  const result = challengesDone(s, day)[id]
  /** finished in this visit, so a game that shows its own answers (the order game) stays on screen */
  const [justNow, setJustNow] = useState(false)
  const target = useMemo(() => targetGame(day), [day])
  const cards = useMemo(() => orderGame(day), [day])
  const rounds = useMemo(() => chanceGame(day), [day])

  function finish(r: ChallengeResult) {
    store.finishChallenge(day, id, r)
    setJustNow(true)
  }

  return (
    <div className={`page page--narrow cpage sk-${game.skill}`}>
      <Link className="link" to="/app/daily">
        <ArrowLeft size={15} /> Daily
      </Link>
      <header className="page__head">
        <div>
          <p className="eyebrow">Daily challenge · {longDay(day)}</p>
          <h1>{game.name}</h1>
        </div>
      </header>
      {!result && <p className="muted">{game.blurb} One go, the same game for every player today.</p>}

      {result && (
        <div className={`card dres ${justNow ? 'is-new' : ''}`} role="status">
          <Stars n={result.stars} size={30} />
          <span className="dres__text">
            <b>{VERDICT[result.stars]}</b>
            <small>{result.text}</small>
          </span>
          <NextLink set={set} from={id} />
        </div>
      )}

      <div className="card card--play dplay">
        {id === 'target' &&
          (result ? (
            <div className="drecap">
              <p>
                Target <b className="num">{target.target}</b> from <span className="num">{target.tiles.join(', ')}</span>.
              </p>
              <p className="muted">
                One way to make it: <b className="num">{target.route}</b>
              </p>
            </div>
          ) : (
            <TargetGame
              game={target}
              onDone={(best) =>
                finish({
                  stars: targetStars(best, target.target),
                  text: best === target.target ? `Made ${target.target} exactly` : `Got to ${best}, ${Math.abs(best - target.target)} away`,
                })
              }
            />
          ))}

        {id === 'order' &&
          (result && !justNow ? (
            <div className="drecap">
              <p>Smallest to largest:</p>
              <ol className="drecap__order">
                {[...cards]
                  .sort((a, b) => a.value - b.value)
                  .map((c) => (
                    <li key={c.text}>
                      <b className="num">{c.text}</b> <span className="muted num">= {decimal(c.value)}</span>
                    </li>
                  ))}
              </ol>
            </div>
          ) : (
            <OrderGame cards={cards} onDone={(placed) => finish({ stars: orderStars(placed, cards.length), text: `${placed} of ${cards.length} in place` })} />
          ))}

        {id === 'chance' &&
          (result ? (
            <ol className="drecap drecap__chance">
              {rounds.map((q) => (
                <li key={q.text}>
                  <p>{q.text}</p>
                  <p className="muted">
                    <b className="num">{chancePct(q.p)}</b>. {q.how}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <ChanceGame rounds={rounds} onDone={(points, offs) => finish({ stars: chanceStars(points), text: `Off by ${listOf(offs)} points` })} />
          ))}
      </div>
    </div>
  )
}
