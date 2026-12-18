import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, LogIn } from 'lucide-react'
import MyDragon from '../components/MyDragon'
import { FIELDS, STAGES, YEARS, fieldQuestion, type Field, type Stage } from '../lib/about'
import { accountsOn, signIn, startAccount, useAccount } from '../lib/account'
import { GOALS, toggleGoal } from '../lib/goals'
import { homeCourse } from '../lib/next'
import { courseKey } from '../lib/path'
import { LEVELS, PLACEABLE, keepLevel, levelStart, type LevelId } from '../lib/placement'
import { dayKey, store, useStore, type State } from '../lib/store'
import '../styles/welcome.css'

type Step = 'hello' | 'name' | 'stage' | 'year' | 'field' | 'goal' | 'level' | 'save'

/**
 * Sign-up, one short question per screen: a name, where the player is in their studies, what they are training for,
 * then their level in each subject, taken on trust, which opens the units they already know. Last comes the offer to
 * save to Google.
 */
export default function Welcome() {
  const s = useStore()
  const acc = useAccount()
  const go = useNavigate()
  const [step, setStep] = useState<Step>('hello')
  /** what was typed, null until the player types, so the name from Google can fill in once sign-in is known */
  const [typed, setName] = useState<string | null>(null)
  const [stage, setStage] = useState<Stage | null>(null)
  const [year, setYear] = useState<string | undefined>()
  const [field, setField] = useState<Field | undefined>()
  const [goal, setGoal] = useState<State['goal']>(s.goal)
  /** the level picked for each subject, by course key */
  const [levels, setLevels] = useState<Record<string, LevelId>>({})

  // a returning player signing in on a new device gets their progress, and with it their answers
  useEffect(() => void startAccount(), [])
  const user = acc.state === 'in' ? acc.user : null
  const name = typed ?? (s.name !== 'You' ? s.name : (user?.name.split(' ')[0] ?? ''))

  // answered already, here or on another device: nothing to ask
  if (s.about !== null && step === 'hello') return <Navigate to="/app" replace />

  const flow: Step[] = [
    'name',
    'stage',
    ...(stage && YEARS[stage] ? (['year'] as Step[]) : []),
    ...(stage && stage !== 'other' ? (['field'] as Step[]) : []),
    'goal',
    'level',
  ]
  const asked = flow.indexOf(step)
  const goals = Array.isArray(goal) ? goal : []

  /** save what was answered. A player who skipped before saying where they are is marked so, and not asked again */
  function keepAnswers() {
    if (name.trim()) store.setName(name)
    store.setAbout(stage ? { stage, ...(year && { year }), ...(field && { field }), day: dayKey() } : 'skipped')
    store.setGoal(goals.length ? goals : 'skipped')
  }

  /** the next question in the flow */
  function after(from: Step) {
    const i = flow.indexOf(from)
    if (i >= 0 && i < flow.length - 1) setStep(flow[i + 1])
  }

  function back() {
    if (step === 'name') return setStep('hello')
    if (asked > 0) setStep(flow[asked - 1])
  }

  /** the answers and the level picked for each subject are kept, then the offer to save */
  function keepLevels() {
    keepAnswers()
    for (const p of PLACEABLE) keepLevel(p.course, levels[courseKey(p.course)] ?? 'beginner', p.name)
    setStep('save')
  }

  function leave() {
    if (s.about === null) keepAnswers()
    // the levels picked here set the starting stage, that is a starting point and not an evolution to celebrate
    store.seeStage()
    go(homeCourse(store.get()).path)
  }

  const onName = (e: FormEvent) => {
    e.preventDefault()
    after('name')
  }

  return (
    <div className="wel">
      <header className="wel__top">
        {step !== 'hello' && step !== 'save' ? (
          <button className="link" onClick={back}>
            <ArrowLeft size={15} /> Back
          </button>
        ) : (
          <Link to="/" className="logo" aria-label="DRAKU home">
            DRAK<span>U</span>
          </Link>
        )}
        {asked >= 0 && (
          <div className="wel__bar" role="progressbar" aria-label="Sign-up" aria-valuemin={0} aria-valuemax={flow.length} aria-valuenow={asked + 1}>
            <span style={{ width: `${((asked + 1) / flow.length) * 100}%` }} />
          </div>
        )}
        <button className="link wel__skip" onClick={leave}>
          Skip for now
        </button>
      </header>

      <main className="wel__main">
        {step === 'hello' && (
          <section className="wel__card wel__hello">
            <MyDragon size={120} cheer />
            <h1>Train for aptitude tests and quant interviews</h1>
            <p className="muted">A few quick questions so DRAKU starts you in the right place. It takes about a minute.</p>
            <button className="btn btn--coral" onClick={() => setStep('name')}>
              Get started <ArrowRight size={16} />
            </button>
            {accountsOn && acc.state === 'guest' && (
              <button className="btn btn--ghost" onClick={() => void signIn()}>
                <LogIn size={16} /> I already have an account
              </button>
            )}
          </section>
        )}

        {step === 'name' && (
          <form className="wel__card" onSubmit={onName}>
            <h2>What should we call you?</h2>
            <p className="muted">It shows on your card and in battles. Only you see it.</p>
            <input
              className="wel__input"
              value={name}
              maxLength={18}
              autoFocus
              placeholder="Your first name"
              aria-label="Your name"
              onChange={(e) => setName(e.target.value)}
            />
            <button className="btn btn--coral">
              Continue <ArrowRight size={16} />
            </button>
          </form>
        )}

        {step === 'stage' && (
          <section className="wel__card">
            <h2>Where are you at?</h2>
            <p className="muted">It helps pick where you start. Nobody else sees it.</p>
            <div className="wel__opts">
              {STAGES.map((o) => (
                <button
                  key={o.id}
                  className={`wel__opt ${stage === o.id ? 'is-on' : ''}`}
                  onClick={() => {
                    setStage(o.id)
                    setYear(undefined)
                    if (o.id === 'other') setField(undefined)
                    const nextFlow = ['year', 'field'].filter((k) => (k === 'year' ? !!YEARS[o.id] : o.id !== 'other'))
                    setStep((nextFlow[0] as Step) ?? 'goal')
                  }}
                >
                  <b>{o.name}</b>
                  <small>{o.blurb}</small>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 'year' && stage && YEARS[stage] && (
          <section className="wel__card">
            <h2>Which year are you in?</h2>
            <div className="wel__opts wel__opts--row">
              {YEARS[stage]!.map((o) => (
                <button
                  key={o.id}
                  className={`wel__opt ${year === o.id ? 'is-on' : ''}`}
                  onClick={() => {
                    setYear(o.id)
                    after('year')
                  }}
                >
                  <b>{o.name}</b>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 'field' && stage && (
          <section className="wel__card">
            <h2>{fieldQuestion(stage)}</h2>
            <div className="wel__opts">
              {FIELDS.map((o) => (
                <button
                  key={o.id}
                  className={`wel__opt ${field === o.id ? 'is-on' : ''}`}
                  onClick={() => {
                    setField(o.id)
                    after('field')
                  }}
                >
                  <b>{o.name}</b>
                </button>
              ))}
            </div>
          </section>
        )}

        {step === 'goal' && (
          <section className="wel__card">
            <h2>What are you training for?</h2>
            <p className="muted">Pick as many as you like. You can change them any time.</p>
            <div className="wel__opts">
              {GOALS.map((g) => (
                <button
                  key={g.id}
                  className={`wel__opt wel__opt--tick ${goals.includes(g.id) ? 'is-on' : ''}`}
                  aria-pressed={goals.includes(g.id)}
                  onClick={() => setGoal(toggleGoal(goals, g.id))}
                >
                  <b>{g.name}</b>
                  <small>{g.blurb}</small>
                  <Check size={18} aria-hidden />
                </button>
              ))}
              <button
                className={`wel__opt wel__opt--tick ${goal === 'skipped' ? 'is-on' : ''}`}
                aria-pressed={goal === 'skipped'}
                onClick={() => setGoal(goal === 'skipped' ? null : 'skipped')}
              >
                <b>Not sure yet</b>
                <small>Look around first.</small>
                <Check size={18} aria-hidden />
              </button>
            </div>
            <button className="btn btn--coral" disabled={!goals.length && goal !== 'skipped'} onClick={() => after('goal')}>
              Continue <ArrowRight size={16} />
            </button>
          </section>
        )}

        {step === 'level' && (
          <section className="wel__card">
            <h2>How much do you know already?</h2>
            <p className="muted">Pick a level for each subject and you start there, no test needed. The earlier lessons stay open if you want to go back.</p>
            <div className="wel__levels">
              {PLACEABLE.map((p) => {
                const key = courseKey(p.course)
                const on = levels[key] ?? 'beginner'
                const start = levelStart(p.course, on)
                return (
                  <fieldset key={key} className="wel__level">
                    <legend>{p.name}</legend>
                    <div className="wel__seg">
                      {LEVELS.map((l) => (
                        <label key={l.id} className={on === l.id ? 'is-on' : ''}>
                          <input type="radio" name={`level-${key}`} value={l.id} checked={on === l.id} onChange={() => setLevels({ ...levels, [key]: l.id })} />
                          {l.name}
                        </label>
                      ))}
                    </div>
                    <small>{on === 'beginner' ? 'You start at the first lesson.' : `You start at ${start.name}, with everything before it open.`}</small>
                  </fieldset>
                )
              })}
            </div>
            <button className="btn btn--coral" onClick={keepLevels}>
              Continue <ArrowRight size={16} />
            </button>
          </section>
        )}

        {step === 'save' && (
          <section className="wel__card wel__hello">
            <MyDragon size={96} cheer />
            {user ? (
              <>
                <h2>You’re all set, {name || user.name.split(' ')[0]}</h2>
                <p className="muted">Signed in as {user.email}. Your progress is saved to your account as you play.</p>
              </>
            ) : accountsOn ? (
              <>
                <h2>Keep your progress safe</h2>
                <p className="muted">Sign in with Google and your progress follows you to any device. Or carry on as a guest and it stays in this browser.</p>
                <button className="btn btn--coral" onClick={() => void signIn()}>
                  <LogIn size={16} /> Sign in with Google
                </button>
              </>
            ) : (
              <>
                <h2>You’re all set</h2>
                <p className="muted">Your progress is saved in this browser.</p>
              </>
            )}
            <button className={`btn ${user || !accountsOn ? 'btn--coral' : 'btn--ghost'}`} onClick={leave}>
              {user || !accountsOn ? 'Start training' : 'Continue as a guest'} <ArrowRight size={16} />
            </button>
          </section>
        )}
      </main>
    </div>
  )
}
