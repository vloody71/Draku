import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bot, Brain, Calculator, Check, Dices, Puzzle, Shapes, Timer, Trophy } from 'lucide-react'
import { AldenMark } from '../components/Alden'
import { aldenLive } from '../lib/alden'
import { GOALS, goalOf } from '../lib/goals'
import { dueOf, loadMistakes } from '../lib/mistakes'
import MyDragon from '../components/MyDragon'
import InstallGuide from '../components/InstallGuide'
import TodayPath from '../components/TodayPath'
import { playedSet, rightCount, type DailyPart } from '../lib/daily'
import { ENERGY, MOOD_WORD, nextStage, stageFor } from '../lib/dragon'
import { START_ELO, SKILLS, dailyAnswers, dailyDone, myDragon, peak, store, useStore, utcDay, type DailyId, type State } from '../lib/store'

const DAILY_ICON: Record<DailyId, typeof Calculator> = { math: Calculator, prob: Dices, logic: Puzzle, patterns: Shapes, memory: Brain }

/** line on a daily part's tile, the score once done, how far it got if left part-way, else its size */
function dailyStat(s: State, p: DailyPart, day: string, done: boolean) {
  const answers = dailyAnswers(s, p.id, day)
  if (p.puzzle) return done ? (rightCount(answers) ? 'Solved' : 'Missed') : `Rated ${p.puzzle.rating}`
  if (done) return `${rightCount(answers)}/${p.count} right`
  return answers.length ? `${answers.length} of ${p.count} answered` : `${p.count} questions`
}

export default function Home() {
  const s = useStore()
  // the stage follows the best rating ever reached, so it never goes backwards
  const rating = peak(s)
  const stage = stageFor(rating)
  const next = nextStage(rating)
  const span = next ? next.from - stage.from : 1
  const progress = next ? Math.max(0, Math.min(1, (rating - stage.from) / span)) : 1
  // the set follows the UTC day and is only worked out again when that day changes
  const day = utcDay()
  const set = useMemo(() => playedSet(day, { daily: s.daily }), [day, s.daily])
  const done = dailyDone(s, day)
  // wrong answers and skipped questions are counted apart, a skip isn't a mistake
  const [{ due, skipped }] = useState(() => {
    const list = loadMistakes()
    return { due: dueOf(list, 'wrong', Date.now()).length, skipped: dueOf(list, 'skipped', Date.now()).length }
  })
  const goal = goalOf(s.goal)
  const dragon = myDragon(s)
  const [draft, setDraft] = useState('')

  function nameIt(e: FormEvent) {
    e.preventDefault()
    if (draft.trim()) store.setDragonName(draft)
  }

  const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`
  const note =
    dragon.missed > 0
      ? `${days(dragon.missed)} without training cost ${dragon.lost} energy. One session today starts the recovery.`
      : dragon.fedToday
        ? dragon.energy >= ENERGY.max
          ? 'Fully charged. Come back tomorrow to keep it that way.'
          : `Fed today. Each extra session adds ${ENERGY.more}; a skipped day costs ${ENERGY.decay}.`
        : `Not trained yet today. Your first session adds ${ENERGY.first} energy.`

  return (
    <div className="page">
      <section className="card welcome">
        <MyDragon size={150} key={stage.id} className="dragon--pop" />
        <div className="welcome__copy">
          <p className="eyebrow">
            {stage.name} · {MOOD_WORD[dragon.mood]}
          </p>
          {s.dragonName ? (
            <h1>
              {dragon.mood === 'low' ? `${s.dragonName} missed you.` : s.history.length === 0 ? `${s.dragonName} is waiting.` : `${s.dragonName} is ready.`}
            </h1>
          ) : (
            <>
              <h1>{stage.id === 0 ? 'Your egg is waiting.' : 'Your dragon needs a name.'}</h1>
              <form className="nameit" onSubmit={nameIt}>
                <input value={draft} maxLength={16} placeholder="Name your dragon" aria-label="Dragon name" onChange={(e) => setDraft(e.target.value)} />
                <button className="btn btn--coral btn--sm" disabled={!draft.trim()}>
                  Name it
                </button>
              </form>
            </>
          )}
          <p className="muted">{stage.blurb}</p>
          <div className="meter">
            <span className="meter__label">
              Energy{' '}
              <b className="num">
                {dragon.energy}/{ENERGY.max}
              </b>
            </span>
            <div
              className={`xpbar xpbar--energy ${dragon.mood === 'low' ? 'is-low' : ''}`}
              role="img"
              aria-label={`Dragon energy ${dragon.energy} out of ${ENERGY.max}`}
            >
              <span style={{ transform: `scaleX(${dragon.energy / ENERGY.max})` }} />
            </div>
          </div>
          <p className="fine">{note}</p>
          <div className="xpbar" role="img" aria-label="Progress to the next dragon stage">
            <span style={{ transform: `scaleX(${progress})` }} />
          </div>
          <p className="fine">
            {next ? (
              <>
                <b className="num">{next.from - rating}</b> rating points to <b>{next.name}</b>. Your dragon follows the best rating you have reached.
              </>
            ) : (
              'Final form reached.'
            )}
          </p>
        </div>
        {s.history.length === 0 ? (
          <Link to={goal?.first.to ?? '/app/math'} className="btn btn--coral btn--sm">
            Start with lesson 1 <ArrowRight size={16} />
          </Link>
        ) : (
          <Link to="/app/ranks" className="btn btn--ghost btn--sm">
            <Trophy size={16} /> Ranks
          </Link>
        )}
      </section>

      <TodayPath />

      {s.about === null && (
        <section className="card goal goal--set">
          <span>
            <b>Tell DRAKU about yourself</b>
            <small>A few questions and an optional placement test, which can open units you already know. About two minutes.</small>
          </span>
          <Link to="/welcome" className="btn btn--coral btn--sm">
            Start
          </Link>
        </section>
      )}

      {s.goal === null ? (
        <section className="card goal" id="goal" aria-label="Choose what you are training for">
          <div className="goal__head">
            <span>
              <b>Find your starting point</b>
              <small>What are you training for? Pick one and get a first lesson. You can change it any time.</small>
            </span>
            <button className="link" onClick={() => store.setGoal('skipped')}>
              Skip, I will explore
            </button>
          </div>
          <div className="goal__opts">
            {GOALS.map((g) => (
              <button key={g.id} className="goal__opt" onClick={() => store.setGoal(g.id)}>
                <b>{g.name}</b>
                <small>{g.blurb}</small>
              </button>
            ))}
          </div>
        </section>
      ) : goal ? (
        <p className="fine goal__line">
          Training for {goal.name.toLowerCase()}. Once the path feels easy, try <Link to={goal.then.to}>{goal.then.label}</Link>.{' '}
          <button className="link" onClick={() => store.setGoal(null)}>
            Change goal
          </button>
        </p>
      ) : (
        <button className="link goal__later" onClick={() => store.setGoal(null)}>
          Choose a training goal
        </button>
      )}

      {due === 0 && skipped > 0 && (
        <Link to="/app/review" className="card mission">
          <AldenMark size={34} />
          <span>
            <b>{`${skipped} skipped question ${skipped === 1 ? 'type' : 'types'} to practise`}</b>
            <small>Each comes back as a fresh question of the same kind, and one right answer clears it.</small>
          </span>
          <span className="btn btn--ghost btn--sm">
            Open review <ArrowRight size={16} />
          </span>
        </Link>
      )}
      <div className="page__row">
        <h2 className="page__h">Today's set</h2>
        <span className="fine">
          The same questions for every player today, new at 00:00 UTC. Each part you finish adds a daily bonus to that subject's rating, as long as you try at
          least one question.
        </span>
        <span className="chip">
          <b className="num">
            {done.length}/{set.parts.length}
          </b>{' '}
          done
        </span>
      </div>
      <div className="grid5 grid5--daily">
        {set.parts.map((p) => {
          const ok = done.includes(p.id)
          const Icon = DAILY_ICON[p.id]
          return (
            <Link key={p.id} to={`/app/daily/${p.id}`} className={`card tile daily-tile sk-${p.skill} ${ok ? 'is-done' : ''}`}>
              {ok ? (
                <span className="tile__check">
                  <Check size={15} />
                </span>
              ) : (
                <Icon size={22} className="sc" />
              )}
              <h3>{p.name}</h3>
              <p className="muted">{p.blurb}</p>
              <span className="tile__go">
                <b className="num">{dailyStat(s, p, day, ok)}</b> <ArrowRight size={16} />
              </span>
            </Link>
          )
        })}
      </div>

      <h2 className="page__h">Skills</h2>
      <div className="grid5">
        {SKILLS.map((k) => {
          const gain = s.elo[k.id] - START_ELO
          return (
            <Link key={k.id} to={k.path} className={`card mini mini--live skill-mini sk-${k.id}`}>
              <b>{k.name}</b>
              <span className="skill-mini__n num sc">{s.elo[k.id]}</span>
              <small className="num">{gain === 0 ? 'not moved yet' : `${gain > 0 ? '+' : '−'}${Math.abs(gain)} from ${START_ELO}`}</small>
            </Link>
          )
        })}
      </div>

      <div className="grid2 home__more">
        <Link to="/app/prep" className="card mini mini--live">
          <b>Test prep</b>
          <small>Timed mock assessments with a review of every miss</small>
        </Link>
        <Link to="/app/stats" className="card mini mini--live">
          <b>Stats</b>
          <small>Activity, rating history and what to practise next</small>
        </Link>
        <Link to="/app/tricks" className="card mini mini--live">
          <b>Olympiad tricks</b>
          <small>Long expressions that collapse once you see what cancels</small>
        </Link>
        <Link to="/app/review" className="card mini mini--live">
          <b>Review</b>
          <small>Questions you missed, back as fresh ones until they stick</small>
        </Link>
      </div>

      <InstallGuide />

      <div className="home__alden">
        <div className="card slot">
          <Bot size={22} className="coral" />
          <h3>AI tutor</h3>
          <p className="muted">
            Alden sits in the bottom-right corner of every page. Ask him about the question in front of you, or what to do next.{' '}
            {aldenLive ? 'He runs on an AI model.' : 'No AI model is connected yet, so he answers from the app’s own checked steps.'}
          </p>
          <span className="tag">
            <Timer size={11} /> {aldenLive ? 'AI connected' : 'Built-in for now'}
          </span>
        </div>
      </div>
    </div>
  )
}
