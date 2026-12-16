import { useEffect, useMemo, useRef, useState } from 'react'
import { useScrollTop } from '../lib/scroll'
import { Link } from 'react-router-dom'
import { ArrowLeft, Calculator, Globe, RotateCcw, Swords, Zap } from 'lucide-react'
import CoursePage from '../components/CoursePage'
import MissReview from '../components/MissReview'
import Practice, { type PracticeResult } from '../components/Practice'
import Sprint, { type SprintResult } from '../components/Sprint'
import { TOPIC_LABEL, type Difficulty, type Topic } from '../lib/math'
import { FERMI, estimationRound } from '../lib/fermi'
import { MATH, firmItem } from '../lib/methods'
import { fromPerformance } from '../lib/rating'
import { store, useStore } from '../lib/store'
import { arrowNav } from '../lib/keys'
import { focusChosen, setQuery } from '../lib/url'

const TOPICS: Topic[] = ['mixed', 'add', 'sub', 'mul', 'div', 'pct', 'sq']
/** par for each difficulty, shifted by a sprint's z-score to give its performance rating */
const PAR: Record<Difficulty, number> = { easy: 800, medium: 1050, hard: 1300 }
const FIRM = { count: 80, seconds: 480 }

/** 80 questions in 8 minutes, one try each, a wrong answer costs a point */
function FirmTest({ onExit }: { onExit: () => void }) {
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<PracticeResult | null>(null)
  useScrollTop(!!result)

  function finish(r: PracticeResult) {
    const cur = store.get()
    const net = r.correct - r.wrong
    store.record('math', 0, { kind: 'test', label: `Numerical test · ${net} net` }, { bestFirm: Math.max(cur.bestFirm ?? -Infinity, net) }, r.correct + r.wrong > 0)
    setResult(r)
  }

  return (
    <div className="page page--narrow">
      <button className="link" onClick={onExit}>
        <ArrowLeft size={15} /> Back to training
      </button>
      <div className="card card--play lesson">
        <div className="pz__head">
          <span className="tag">Numerical test</span>
          <span className="tag tag--coral num">80 in 8:00</span>
        </div>
        {!result ? (
          <Practice key={run} make={firmItem} count={FIRM.count} seconds={FIRM.seconds} onMiss="skip" onDone={finish} />
        ) : (
          <div className="sprint__done">
            <p className="sprint__score">
              <b className="num">{result.correct - result.wrong}</b>
              net score
            </p>
            <p className="muted">
              {result.correct} right, {result.wrong} wrong, {result.seen} of {FIRM.count} reached in {result.seconds}s. A wrong
              answer costs a point, so guessing does not pay.
            </p>
            <MissReview misses={result.misses} />
            <div className="arena__again">
              <button
                className="btn btn--coral"
                onClick={() => {
                  setResult(null)
                  setRun(run + 1)
                }}
              >
                <RotateCcw size={16} /> Go again
              </button>
              <button className="btn btn--ghost" onClick={onExit}>
                Back to training
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

const ROUND = { count: 8, seconds: 480, rating: 1300 }

/** 8 mixed estimates in 8 minutes, one try each */
function EstimationRound({ onExit }: { onExit: () => void }) {
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<(PracticeResult & { delta: number }) | null>(null)
  useScrollTop(!!result)
  // a new shuffled deck of question types for every run
  const make = useMemo(() => estimationRound(), [run]) // eslint-disable-line react-hooks/exhaustive-deps

  function finish(r: PracticeResult) {
    const cur = store.get()
    const { delta } = store.rate(
      'math',
      { activity: 'sprint', level: ROUND.rating, score: r.correct / ROUND.count, questions: ROUND.count },
      { kind: 'test', label: `Estimation round · ${r.correct}/${ROUND.count}` },
      { bestFermi: Math.max(cur.bestFermi ?? 0, r.correct) },
      null,
      r.correct + r.wrong > 0,
    )
    setResult({ ...r, delta })
  }

  return (
    <div className="page page--narrow">
      <button className="link" onClick={onExit}>
        <ArrowLeft size={15} /> Back to training
      </button>
      <div className="card card--play lesson">
        <div className="pz__head">
          <span className="tag">Estimation round</span>
          <span className="tag tag--coral num">8 in 8:00</span>
        </div>
        {!result ? (
          <Practice key={run} make={make} count={ROUND.count} seconds={ROUND.seconds} onMiss="skip" hint={FERMI.entryHint} onDone={finish} />
        ) : (
          <div className="sprint__done">
            <p className="sprint__score">
              <b className="num">
                {result.correct}/{ROUND.count}
              </b>
              in {result.seconds}s
            </p>
            <p className="muted">An estimate counts when it lands within the stated factor of our reference figure.</p>
            <p className={`delta ${result.delta >= 0 ? 'delta--up' : 'delta--down'}`}>
              Rating <b className="num">{result.delta >= 0 ? `+${result.delta}` : result.delta}</b>
            </p>
            <MissReview misses={result.misses} />
            <div className="arena__again">
              <button
                className="btn btn--coral"
                onClick={() => {
                  setResult(null)
                  setRun(run + 1)
                }}
              >
                <RotateCcw size={16} /> Another round
              </button>
              <button className="btn btn--ghost" onClick={onExit}>
                Back to training
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

type Which = 'arithmetic' | 'fermi'

export default function MathPage() {
  const s = useStore()
  const [which, setWhich] = useState<Which>(() => (new URLSearchParams(window.location.search).get('course') === 'fermi' ? 'fermi' : 'arithmetic'))
  const [round, setRound] = useState(false)
  const [topic, setTopic] = useState<Topic>('mixed')
  const [delta, setDelta] = useState<number | null>(null)
  const [firm, setFirm] = useState(false)
  const switched = useRef(false)
  useEffect(() => {
    if (switched.current) focusChosen('.course-switch')
  }, [which])

  function pick(w: Which) {
    switched.current = true
    setWhich(w)
    // a different course starts on its path
    setQuery({ course: w === 'fermi' ? w : null, tab: null })
  }

  function sprintDone(r: SprintResult) {
    const cur = store.get()
    // one standard deviation above the modelled average is worth 200 rating points of performance
    const { delta: d } = store.rate(
      'math',
      { activity: 'sprint', ...fromPerformance(PAR[r.difficulty] + r.z * 200, cur.elo.math), questions: Math.max(5, r.score) },
      { kind: 'sprint', label: `${TOPIC_LABEL[r.topic]} sprint · ${r.score}` },
      { sprints: cur.sprints + 1, bestSprint: Math.max(cur.bestSprint, r.score) },
      null,
      r.tried,
    )
    setDelta(d)
  }

  const switcher = (
    <div className="filters course-switch" role="radiogroup" onKeyDown={arrowNav} aria-label="Kind of maths">
      {(
        [
          { id: 'arithmetic', name: 'Arithmetic', icon: Calculator },
          { id: 'fermi', name: 'Estimation', icon: Globe },
        ] as const
      ).map((w) => (
        <button key={w.id} role="radio" aria-checked={which === w.id} className={`filter ${which === w.id ? 'is-on' : ''}`} onClick={() => pick(w.id)}>
          <w.icon size={15} /> {w.name}
        </button>
      ))}
    </div>
  )

  if (which === 'fermi')
    return (
      <CoursePage
        key="fermi"
        course={FERMI}
        title="Quick maths · Estimation"
        switcher={switcher}
        overlay={round ? <EstimationRound onExit={() => setRound(false)} /> : null}
        stats={[{ value: s.bestFermi === null ? '—' : `${s.bestFermi}/${ROUND.count}`, label: 'best estimation round' }]}
        training={
          <div className="cols">
            <div className="card tile">
              <Globe size={22} className="coral" />
              <h3>Estimation round: 8 in 8 minutes</h3>
              <p className="muted">
                Rates, volumes, lifetimes and market sizing, mixed. One try each, and an answer counts when it is within the stated
                factor of the reference.
              </p>
              <p className="fine">
                Reference figures rest on round everyday assumptions, shown with the working. Use them to practise the method and don’t
                quote them as statistics.
              </p>
              <button className="btn btn--coral" onClick={() => setRound(true)}>
                Start the round
              </button>
            </div>
            <div className="card tile">
              <h3>How an estimate is marked</h3>
              <p className="muted">
                Early lessons want you within a quarter or so. Where you have to bring your own numbers, anything within a factor of
                3 or 4 counts, because the skill is the order of magnitude and a clear chain of steps.
              </p>
            </div>
          </div>
        }
      />
    )

  return (
    <CoursePage
      key="arithmetic"
      course={MATH}
      switcher={switcher}
      title="Quick maths"
      overlay={firm ? <FirmTest onExit={() => setFirm(false)} /> : null}
      stats={[
        { value: s.bestSprint, label: 'best 60s sprint' },
        { value: s.bestFirm ?? '—', label: 'best numerical test' },
        { value: `${s.wins}–${s.losses}`, label: 'battles won–lost' },
      ]}
      training={
        <div className="cols">
          <div className="card card--play">
            <div className="filters" role="radiogroup" onKeyDown={arrowNav} aria-label="Sprint topic">
              {TOPICS.map((t) => (
                <button
                  key={t}
                  role="radio"
                  aria-checked={topic === t}
                  className={`filter ${topic === t ? 'is-on' : ''}`}
                  onClick={() => {
                    setTopic(t)
                    setDelta(null)
                  }}
                >
                  {TOPIC_LABEL[t]}
                </button>
              ))}
            </div>
            <Sprint
              key={topic}
              seconds={60}
              topic={topic}
              onFinish={sprintDone}
              footer={() =>
                delta !== null && (
                  <p className={`delta ${delta >= 0 ? 'delta--up' : 'delta--down'}`}>
                    Rating <b className="num">{delta >= 0 ? `+${delta}` : delta}</b>
                  </p>
                )
              }
            />
          </div>
          <div className="stack">
            <div className="card tile">
              <Zap size={22} className="coral" />
              <h3>Numerical test: 80 in 8 minutes</h3>
              <p className="muted">
                Decimals, products, division and percentages at speed. One try per question, and a wrong answer costs a point.
              </p>
              <p className="fine">Written in the style of trading-firm screening tests, with questions we wrote ourselves.</p>
              <button className="btn btn--coral" onClick={() => setFirm(true)}>
                Start the test
              </button>
            </div>
            <div className="card tile">
              <Swords size={22} className="coral" />
              <h3>1v1 battle</h3>
              <p className="muted">Race a bot at your level against the clock. Most right answers wins.</p>
              <Link to="/app/battle" className="btn btn--ghost">
                Pick an opponent
              </Link>
            </div>
          </div>
        </div>
      }
    />
  )
}
