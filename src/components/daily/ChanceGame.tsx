import { useState } from 'react'
import { ArrowRight, Play } from 'lucide-react'
import { chancePct, chancePoints, type ChanceRound } from '../../lib/challenges'
import Stars from './Stars'

/** a hundred tries of the event, drawn as dots that fill in one after another */
function Hundred({ round }: { round: ChanceRound }) {
  // the dots are only a picture of the chance, so they use Math.random, not the day's seed
  const play = () => Array.from({ length: 100 }, () => round.trial(Math.random))
  const [{ run, hits }, setRuns] = useState(() => ({ run: 0, hits: play() }))
  const n = hits.filter(Boolean).length
  return (
    <div className="cg__sim">
      <div className="cg__dots" key={run} role="img" aria-label={`In 100 tries it happened ${n} times`}>
        {hits.map((h, i) => (
          <i key={i} className={h ? 'is-hit' : ''} style={{ animationDelay: `${i * 12}ms` }} />
        ))}
      </div>
      <p className="cg__count">
        It happened in <b className="num">{n}</b> of these 100 tries.{' '}
        <button className="link" onClick={() => setRuns({ run: run + 1, hits: play() })}>
          <Play size={13} /> Run 100 more
        </button>
      </p>
    </div>
  )
}

/**
 * Three chance questions. Slide to a guess and lock it in, then the exact answer appears on the same scale with a
 * hundred simulated tries underneath. Each guess earns up to three points by how close it was.
 */
export default function ChanceGame({ rounds, onDone }: { rounds: ChanceRound[]; onDone: (points: number[], offs: number[]) => void }) {
  const [at, setAt] = useState(0)
  const [guess, setGuess] = useState(50)
  const [locked, setLocked] = useState(false)
  const [points, setPoints] = useState<number[]>([])
  const [offs, setOffs] = useState<number[]>([])
  const q = rounds[at]
  const answer = q.p * 100
  const last = at === rounds.length - 1

  function lock() {
    setLocked(true)
    setPoints([...points, chancePoints(guess, q.p)])
    setOffs([...offs, Math.round(Math.abs(guess - answer))])
  }

  function next() {
    if (last) return onDone(points, offs)
    setAt(at + 1)
    setGuess(50)
    setLocked(false)
  }

  return (
    <div className="cg">
      <div className="cg__rounds" aria-label={`Question ${at + 1} of ${rounds.length}`}>
        {rounds.map((_, i) => (
          <span key={i} className={i < at || (i === at && locked) ? 'is-done' : i === at ? 'is-now' : ''} />
        ))}
      </div>
      <p className="cg__q">{q.text}</p>

      <div className="cg__scale">
        <div className="cg__track">
          <span className="cg__fill" style={{ width: `${guess}%` }} />
          {locked && <span className="cg__answer" style={{ left: `${answer}%` }} aria-hidden />}
          <span className="cg__guess" style={{ left: `${guess}%` }} aria-hidden />
        </div>
        <input
          className="cg__range"
          type="range"
          min={0}
          max={100}
          step={1}
          value={guess}
          disabled={locked}
          aria-label="Your guess, as a percentage"
          aria-valuetext={`${guess}%`}
          onChange={(e) => setGuess(Number(e.target.value))}
        />
        <div className="cg__ends" aria-hidden>
          <span>Never</span>
          <span>Half the time</span>
          <span>Always</span>
        </div>
      </div>

      {!locked ? (
        <div className="cg__lock">
          <b className="cg__pct num">{guess}%</b>
          <button className="btn btn--coral" onClick={lock}>
            Lock in {guess}%
          </button>
        </div>
      ) : (
        <div className="cg__reveal" role="status">
          <div className="cg__vs">
            <span>
              You said <b className="num">{guess}%</b>
            </span>
            <span>
              Answer <b className="num">{chancePct(q.p)}</b>
            </span>
            <Stars n={points[at]} size={20} />
          </div>
          <p className="muted">{q.how}</p>
          <Hundred round={q} />
          <button className="btn btn--coral" onClick={next}>
            {last ? 'See your stars' : 'Next question'} <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
