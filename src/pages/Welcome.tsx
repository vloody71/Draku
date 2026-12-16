import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, LogIn } from 'lucide-react'
import MyDragon from '../components/MyDragon'
import Practice from '../components/Practice'
import { FIELDS, STAGES, YEARS, fieldQuestion, type Field, type Stage } from '../lib/about'
import { accountsOn, signIn, startAccount, useAccount } from '../lib/account'
import { zoneInfo, type Zone } from '../lib/course'
import { GOALS, goalOf } from '../lib/goals'
import { courseKey } from '../lib/path'
import { PLACEABLE, PLACE_PASS, PLACE_SIZE, clearedBy, keepPlacement, placeItem, suggested } from '../lib/placement'
import { dayKey, store, useStore, type GoalId } from '../lib/store'
import '../styles/welcome.css'

type Step = 'hello' | 'name' | 'stage' | 'year' | 'field' | 'goal' | 'place' | 'test' | 'placed' | 'save'

/** a subject being placed: its zone scores so far, in order */
interface Run {
  key: string
  scores: number[]
}

/**
 * Sign-up, one short question per screen: a name, where the player is in their studies, what they are training for,
 * then an optional placement test that opens the units they already know, and finally the offer to save to Google.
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
  const [goal, setGoal] = useState<GoalId | 'skipped' | null>(s.goal)
  const [picked, setPicked] = useState<string[]>([])
  const [runs, setRuns] = useState<Run[]>([])
  const [at, setAt] = useState(0)
  const [round, setRound] = useState(0)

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
  ]
  const asked = flow.indexOf(step)

  /** save what was answered. A player who skipped before saying where they are is marked so, and not asked again */
  function keepAnswers(chosen = goal) {
    if (name.trim()) store.setName(name)
    store.setAbout(stage ? { stage, ...(year && { year }), ...(field && { field }), day: dayKey() } : 'skipped')
    store.setGoal(chosen ?? 'skipped')
  }

  /** the next question, or once the last is answered, the placement offer. `chosen` is the goal just picked */
  function after(from: Step, chosen = goal) {
    const i = flow.indexOf(from)
    if (i >= 0 && i < flow.length - 1) return setStep(flow[i + 1])
    keepAnswers(chosen)
    setPicked(suggested(chosen, { field }))
    setStep('place')
  }

  function back() {
    if (step === 'name') return setStep('hello')
    if (asked > 0) setStep(flow[asked - 1])
  }

  function startTest() {
    const list = PLACEABLE.filter((p) => picked.includes(courseKey(p.course))).map((p) => ({ key: courseKey(p.course), scores: [] }))
    if (list.length === 0) return finishTest([])
    setRuns(list)
    setAt(0)
    setRound((r) => r + 1)
    setStep('test')
  }

  /** a zone block is over: climb to the next zone, or move to the next subject */
  function zoneDone(correct: number) {
    const cur = runs[at]
    const scores = [...cur.scores, correct]
    const next = runs.map((r, i) => (i === at ? { ...r, scores } : r))
    setRuns(next)
    const course = PLACEABLE.find((p) => courseKey(p.course) === cur.key)!.course
    const climbing = correct >= PLACE_PASS && scores.length < course.zones.length
    if (!climbing && at + 1 >= next.length) return finishTest(next)
    if (!climbing) setAt(at + 1)
    setRound((r) => r + 1)
  }

  function finishTest(done: Run[]) {
    for (const r of done) {
      const p = PLACEABLE.find((x) => courseKey(x.course) === r.key)!
      keepPlacement(p.course, clearedBy(p.course, r.scores), p.name)
    }
    setRuns(done)
    setStep(done.length ? 'placed' : 'save')
  }

  function leave() {
    if (s.about === null) keepAnswers()
    go(goalOf(store.get().goal)?.first.to ?? '/app/math')
  }

  const onName = (e: FormEvent) => {
    e.preventDefault()
    after('name')
  }

  const placing = step === 'test' ? runs[at] : null
  const placingCourse = placing ? PLACEABLE.find((p) => courseKey(p.course) === placing.key)! : null
  const placingZone: Zone | null = placing && placingCourse ? placingCourse.course.zones[placing.scores.length].id : null

  return (
    <div className="wel">
      <header className="wel__top">
        {step !== 'hello' && step !== 'test' && step !== 'placed' && step !== 'save' && step !== 'place' ? (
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
        <button className="link wel__skip" onClick={() => (step === 'test' ? finishTest(runs) : leave())}>
          {step === 'test' ? 'Stop the test' : 'Skip for now'}
        </button>
      </header>

      <main className="wel__main">
        {step === 'hello' && (
          <section className="wel__card wel__hello">
            <MyDragon size={120} cheer />
            <h1>Train for aptitude tests and quant interviews</h1>
            <p className="muted">
              A few quick questions so DRAKU starts you in the right place. It takes about a minute, plus a short placement test if you want one.
            </p>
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
            <p className="muted">You can change it any time.</p>
            <div className="wel__opts">
              {GOALS.map((g) => (
                <button
                  key={g.id}
                  className={`wel__opt ${goal === g.id ? 'is-on' : ''}`}
                  onClick={() => {
                    setGoal(g.id)
                    after('goal', g.id)
                  }}
                >
                  <b>{g.name}</b>
                  <small>{g.blurb}</small>
                </button>
              ))}
              <button
                className={`wel__opt ${goal === 'skipped' ? 'is-on' : ''}`}
                onClick={() => {
                  setGoal('skipped')
                  after('goal', 'skipped')
                }}
              >
                <b>Not sure yet</b>
                <small>Look around first.</small>
              </button>
            </div>
          </section>
        )}

        {step === 'place' && (
          <section className="wel__card">
            <h2>Know some of this already?</h2>
            <p className="muted">
              A short test opens the units you already know, so you start further along. Each subject climbs a level at a time, {PLACE_SIZE} questions each,
              until you miss {PLACE_SIZE - PLACE_PASS + 1}.
            </p>
            <div className="wel__opts">
              {PLACEABLE.map((p) => {
                const key = courseKey(p.course)
                const on = picked.includes(key)
                return (
                  <button
                    key={key}
                    className={`wel__opt wel__opt--check ${on ? 'is-on' : ''}`}
                    aria-pressed={on}
                    onClick={() => setPicked(on ? picked.filter((k) => k !== key) : [...picked, key])}
                  >
                    <span className="wel__tick">{on && <Check size={14} strokeWidth={3} />}</span>
                    <b>{p.name}</b>
                  </button>
                )
              })}
            </div>
            <div className="wel__btns">
              <button className="btn btn--coral" disabled={picked.length === 0} onClick={startTest}>
                Test me <ArrowRight size={16} />
              </button>
              <button className="btn btn--ghost" onClick={() => setStep('save')}>
                Start from the beginning
              </button>
            </div>
          </section>
        )}

        {step === 'test' && placing && placingCourse && placingZone && (
          <section className="wel__card wel__card--test">
            <div className="wel__testhead">
              <span className="tag">{placingCourse.name}</span>
              <span className="tag num">
                {zoneInfo(placingCourse.course, placingZone).name} · {zoneInfo(placingCourse.course, placingZone).rating}
              </span>
            </div>
            <Practice
              key={round}
              make={() => placeItem(placingCourse.course, placingZone)}
              count={PLACE_SIZE}
              onMiss="skip"
              bank={false}
              hint={placingCourse.course.entryHint}
              where="Placement test"
              onDone={(r) => zoneDone(r.correct)}
            />
          </section>
        )}

        {step === 'placed' && (
          <section className="wel__card">
            <h2>Here is where you start</h2>
            <ul className="wel__placed">
              {runs.map((r) => {
                const p = PLACEABLE.find((x) => courseKey(x.course) === r.key)!
                const cleared = clearedBy(p.course, r.scores)
                const start = p.course.zones[cleared.length]
                return (
                  <li key={r.key}>
                    <b>{p.name}</b>
                    <span className="muted">
                      {cleared.length === 0
                        ? 'From the first lesson, which is where the basics are.'
                        : start
                          ? `${cleared.map((z) => zoneInfo(p.course, z).name).join(', ')} opened. You start at ${start.name}.`
                          : 'Every zone opened. Pick any lesson.'}
                    </span>
                  </li>
                )
              })}
            </ul>
            <button className="btn btn--coral" onClick={() => setStep('save')}>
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
