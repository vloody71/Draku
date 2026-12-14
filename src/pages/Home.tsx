import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bot, Brain, Calculator, Check, Dices, Gamepad2, Lock, Puzzle, Shapes, Swords, Timer, Trophy } from 'lucide-react'
import { AldenMark } from '../components/Alden'
import { aldenLive } from '../lib/alden'
import { GOALS, goalOf } from '../lib/goals'
import { dueOf, loadMistakes } from '../lib/mistakes'
import MyDragon from '../components/MyDragon'
import InstallGuide from '../components/InstallGuide'
import { ENERGY, MOOD_WORD, nextStage, stageFor } from '../lib/dragon'
import { PUZZLES } from '../lib/puzzles'
import { SKILLS, dailyDone, myDragon, peak, store, useStore, type DailyId, type State } from '../lib/store'

const ICON = { math: Calculator, prob: Dices, logic: Puzzle, patterns: Shapes, memory: Brain }

const DAILY: { id: DailyId; to: string; icon: typeof Calculator; name: string; text: string; stat: (s: State) => string }[] = [
  { id: 'math', to: '/app/math?tab=train', icon: Calculator, name: 'Maths sprint', text: '60 seconds. As many as you can.', stat: (s) => (s.bestSprint ? `Best ${s.bestSprint}` : 'Not played yet') },
  { id: 'logic', to: '/app/logic?tab=train', icon: Puzzle, name: 'Puzzle of the day', text: 'One rated logic problem, explained.', stat: (s) => `${s.solved.length}/${PUZZLES.length} solved` },
  { id: 'patterns', to: '/app/patterns?course=numbers&tab=train', icon: Shapes, name: 'Pattern rush', text: 'Find the next number, fast.', stat: (s) => (s.bestPatterns ? `Best ${s.bestPatterns}` : 'Not played yet') },
  { id: 'memory', to: '/app/memory?tab=train', icon: Brain, name: 'Grid recall', text: 'How many cells can you hold?', stat: (s) => (s.bestMemory ? `Best level ${s.bestMemory}` : 'Not played yet') },
  { id: 'battle', to: '/app/battle', icon: Swords, name: '1v1 battle', text: 'Pick a bot at your level and race it.', stat: (s) => (s.wins + s.losses ? `${s.wins}W · ${s.losses}L` : 'Not played yet') },
]

export default function Home() {
  const s = useStore()
  // the stage follows the best rating ever reached, so it never goes backwards
  const rating = peak(s)
  const stage = stageFor(rating)
  const next = nextStage(rating)
  const span = next ? next.from - stage.from : 1
  const progress = next ? Math.max(0, Math.min(1, (rating - stage.from) / span)) : 1
  const done = dailyDone(s)
  // wrong answers and skipped questions are counted apart: a skip is not a mistake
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
            <h1>{dragon.mood === 'low' ? `${s.dragonName} missed you.` : s.history.length === 0 ? `${s.dragonName} is waiting.` : `${s.dragonName} is ready.`}</h1>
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
            <div className={`xpbar xpbar--energy ${dragon.mood === 'low' ? 'is-low' : ''}`} role="img" aria-label={`Dragon energy ${dragon.energy} out of ${ENERGY.max}`}>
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

      {s.goal === null ? (
        <section className="card goal" aria-label="Choose what you are training for">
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
        <section className="card goal goal--set">
          <span>
            <small>Your goal · {goal.name}</small>
            <b>Start with {goal.first.label}</b>
            <small>
              After that: <Link to={goal.then.to}>{goal.then.label}</Link>.
            </small>
          </span>
          <Link to={goal.first.to} className="btn btn--coral btn--sm">
            Start <ArrowRight size={16} />
          </Link>
          <button className="link" onClick={() => store.setGoal(null)}>
            Change goal
          </button>
        </section>
      ) : (
        <button className="link goal__later" onClick={() => store.setGoal(null)}>
          Choose a training goal
        </button>
      )}

      {(due > 0 || skipped > 0) && (
        <Link to="/app/review" className="card mission">
          <AldenMark size={34} />
          <span>
            <b>{due > 0 ? `${due} wrong ${due === 1 ? 'answer is' : 'answers are'} ready for review` : `${skipped} skipped ${skipped === 1 ? 'question' : 'questions'} to practise`}</b>
            <small>
              Alden brings each one back as a fresh question of the same kind.
              {due > 0 && skipped > 0 ? ` ${skipped} skipped ${skipped === 1 ? 'question is' : 'questions are'} kept separately.` : ''}
            </small>
          </span>
          <span className="btn btn--coral btn--sm">
            {due > 0 ? 'Start review' : 'Open review'} <ArrowRight size={16} />
          </span>
        </Link>
      )}
      <div className="page__row">
        <h2 className="page__h">Today</h2>
        <span className="chip">
          <b className="num">
            {done.length}/{DAILY.length}
          </b>{' '}
          done
        </span>
      </div>
      <div className="grid5 grid5--daily">
        {DAILY.map((d) => {
          const ok = done.includes(d.id)
          return (
            <Link key={d.id} to={d.to} className={`card tile ${ok ? 'is-done' : ''}`}>
              {ok ? (
                <span className="tile__check">
                  <Check size={15} />
                </span>
              ) : (
                <d.icon size={22} className="coral" />
              )}
              <h3>{d.name}</h3>
              <p className="muted">{d.text}</p>
              <span className="tile__go">
                <b className="num">{d.stat(s)}</b> <ArrowRight size={16} />
              </span>
            </Link>
          )
        })}
      </div>

      <h2 className="page__h">Skills</h2>
      <div className="grid5">
        {SKILLS.map((k) => {
          const Icon = ICON[k.id]
          return (
            <Link key={k.id} to={k.path} className="card mini mini--live">
              <Icon size={20} />
              <b>{k.name}</b>
              <small>
                rating <span className="num">{s.elo[k.id]}</span>
              </small>
            </Link>
          )
        })}
      </div>

      <div className="grid2 home__more">
        <Link to="/app/prep" className="card mini mini--live">
          <b>Firm prep</b>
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

      <div className="grid2">
        <div className="card slot">
          <Bot size={22} className="coral" />
          <h3>AI tutor</h3>
          <p className="muted">
            Alden, your mentor, answers after a miss in lessons and in every review of misses.{' '}
            {aldenLive ? 'He is running on an AI model.' : 'The AI model is not connected in this build, so he answers from the app’s own checked steps.'}
          </p>
          <span className="tag">
            <Timer size={11} /> {aldenLive ? 'AI connected' : 'Built-in for now'}
          </span>
        </div>
        <div className="card slot">
          <Gamepad2 size={22} className="coral" />
          <h3>The Draku game</h3>
          <p className="muted">Chests, skins and the companion game land here. Optional for serious learners.</p>
          <span className="tag">
            <Lock size={11} /> Slot reserved
          </span>
        </div>
      </div>
    </div>
  )
}
