import { useEffect, useRef, useState } from 'react'
import { useScrollTop } from '../lib/scroll'
import { ArrowLeft, Grid3x3, Hash, RotateCcw, Timer } from 'lucide-react'
import CoursePage from '../components/CoursePage'
import PatternRush from '../components/PatternRush'
import MissReview from '../components/MissReview'
import Practice, { type PracticeResult } from '../components/Practice'
import { FIGURES, sprintFigure } from '../lib/figures'
import { NUMBERS } from '../lib/sequences'
import { store, useStore } from '../lib/store'
import { arrowNav } from '../lib/keys'
import { focusChosen, setQuery } from '../lib/url'

type Which = 'figures' | 'numbers'
const SPRINT = { count: 12, seconds: 180, rating: 1150 }

/** 12 mixed figures on a 3 minute clock, one pick each */
function FigureSprint({ onExit }: { onExit: () => void }) {
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<(PracticeResult & { delta: number }) | null>(null)
  useScrollTop(!!result)

  function finish(r: PracticeResult) {
    const cur = store.get()
    const { delta } = store.rate(
      'patterns',
      { activity: 'sprint', level: SPRINT.rating, score: r.correct / SPRINT.count, questions: SPRINT.count, seconds: r.seconds, par: SPRINT.seconds },
      { kind: 'test', label: `Figure sprint · ${r.correct}/${SPRINT.count}` },
      { bestFigures: Math.max(cur.bestFigures ?? 0, r.correct) },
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
          <span className="tag">Figure sprint</span>
          <span className="tag tag--coral num">12 in 3:00</span>
        </div>
        {!result ? (
          <Practice key={run} make={sprintFigure} count={SPRINT.count} seconds={SPRINT.seconds} onMiss="skip" onDone={finish} />
        ) : (
          <div className="sprint__done">
            <p className="sprint__score">
              <b className="num">
                {result.correct}/{SPRINT.count}
              </b>
              in {result.seconds}s
            </p>
            <p className="muted">
              {result.seen < SPRINT.count ? `The clock ran out after ${result.seen} figures. ` : ''}Every figure type has a lesson on the path.
            </p>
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

export default function PatternsPage() {
  const s = useStore()
  const [which, setWhich] = useState<Which>(() => (new URLSearchParams(window.location.search).get('course') === 'numbers' ? 'numbers' : 'figures'))
  const [sprint, setSprint] = useState(false)
  const switched = useRef(false)
  useEffect(() => {
    if (switched.current) focusChosen('.course-switch')
  }, [which])

  function pick(w: Which) {
    switched.current = true
    setWhich(w)
    // a different course starts on its path
    setQuery({ course: w === 'numbers' ? w : null, tab: null })
  }

  const switcher = (
    <div className="filters course-switch" role="radiogroup" onKeyDown={arrowNav} aria-label="Kind of pattern">
      {(
        [
          { id: 'figures', name: 'Figures', icon: Grid3x3 },
          { id: 'numbers', name: 'Numbers', icon: Hash },
        ] as const
      ).map((w) => (
        <button key={w.id} role="radio" aria-checked={which === w.id} className={`filter ${which === w.id ? 'is-on' : ''}`} onClick={() => pick(w.id)}>
          <w.icon size={15} /> {w.name}
        </button>
      ))}
    </div>
  )

  if (which === 'numbers')
    return (
      <CoursePage
        key="numbers"
        course={NUMBERS}
        title="Patterns · Numbers"
        switcher={switcher}
        stats={[{ value: s.bestPatterns, label: 'best 60s rush' }]}
        training={
          <div className="cols">
            <PatternRush />
            <div className="card tile">
              <Timer size={22} className="coral" />
              <h3>How the rush works</h3>
              <p className="muted">
                Sixty seconds of number sequences with four answers to pick from. It gets harder every four you solve, and a wrong
                pick costs half a point.
              </p>
            </div>
          </div>
        }
      />
    )

  return (
    <CoursePage
      key="figures"
      course={FIGURES}
      title="Patterns · Figures"
      switcher={switcher}
      overlay={sprint ? <FigureSprint onExit={() => setSprint(false)} /> : null}
      stats={[{ value: s.bestFigures === null ? '—' : `${s.bestFigures}/${SPRINT.count}`, label: 'best figure sprint' }]}
      training={
        <div className="cols">
          <div className="card tile">
            <Grid3x3 size={22} className="coral" />
            <h3>Figure sprint: 12 in 3 minutes</h3>
            <p className="muted">
              Turns, loops, moving dots and matrices from every zone, mixed. One pick per figure and no hints, about fifteen
              seconds each.
            </p>
            <button className="btn btn--coral" onClick={() => setSprint(true)}>
              Start the sprint
            </button>
          </div>
          <div className="card tile">
            <h3>How to read a figure</h3>
            <p className="muted">
              Name what changes before you look at the answers: direction, number, shading or position. Then test one feature at a
              time. In a grid, read across, then down.
            </p>
          </div>
        </div>
      }
    />
  )
}
