import { useEffect, useRef, useState } from 'react'
import { useScrollTop } from '../lib/scroll'
import { RotateCcw, Zap } from 'lucide-react'
import { nextSequence, type Sequence } from '../lib/patterns'
import { fromPerformance } from '../lib/rating'
import { store } from '../lib/store'

const SECONDS = 60
type Phase = 'idle' | 'run' | 'done'

interface Miss {
  seq: Sequence
  picked: number
}

/** 60-second number-pattern rush where you pick the next term, gets harder every four solved */
export default function PatternRush() {
  const [phase, setPhase] = useState<Phase>('idle')
  useScrollTop(phase)
  const [seq, setSeq] = useState<Sequence | null>(null)
  const [score, setScore] = useState(0)
  const [left, setLeft] = useState(SECONDS)
  const [misses, setMisses] = useState<Miss[]>([])
  const [flash, setFlash] = useState<'ok' | 'no' | null>(null)
  const [delta, setDelta] = useState(0)
  const scoreRef = useRef(0)
  const missRef = useRef(0)

  function start() {
    scoreRef.current = 0
    missRef.current = 0
    setScore(0)
    setMisses([])
    setLeft(SECONDS)
    setSeq(nextSequence(0))
    setPhase('run')
  }

  useEffect(() => {
    if (phase !== 'run') return
    const end = performance.now() + SECONDS * 1000
    const id = setInterval(() => {
      const ms = end - performance.now()
      if (ms > 0) return setLeft(ms / 1000)
      clearInterval(id)
      setLeft(0)
      const cur = store.get()
      // each miss cancels half a point so guessing costs something
      const net = Math.max(0, scoreRef.current - missRef.current * 0.5)
      // each net answer in the minute is worth about 50 rating points of performance
      const { delta: d } = store.rate(
        'patterns',
        { activity: 'sprint', ...fromPerformance(650 + net * 50, cur.elo.patterns), questions: Math.max(5, scoreRef.current + missRef.current) },
        { kind: 'patterns', label: `Pattern rush · ${scoreRef.current} right, ${missRef.current} missed` },
        { bestPatterns: Math.max(cur.bestPatterns, scoreRef.current) },
        null,
        scoreRef.current + missRef.current > 0,
      )
      setDelta(d)
      setPhase('done')
    }, 100)
    return () => clearInterval(id)
  }, [phase])

  function pick(n: number) {
    if (!seq || phase !== 'run') return
    if (n === seq.answer) {
      scoreRef.current += 1
      setScore(scoreRef.current)
      setFlash('ok')
    } else {
      missRef.current += 1
      setMisses((m) => [...m, { seq, picked: n }])
      setFlash('no')
    }
    setSeq(nextSequence(scoreRef.current, seq))
    setTimeout(() => setFlash(null), 260)
  }

  return (
    <div className={`card card--play rush ${flash ? `rush--${flash}` : ''}`}>
      {phase === 'idle' && (
        <div className="sprint__idle">
          <p className="sprint__kicker">60-second pattern rush</p>
          <p className="sprint__sample num">3, 6, 12, 24, ?</p>
          <button className="btn btn--coral btn--block" onClick={start}>
            <Zap size={18} /> Start rush
          </button>
          <p className="sprint__hint">Pick the next number. It gets harder every four you solve, and a wrong pick costs half a point.</p>
        </div>
      )}

      {phase === 'run' && seq && (
        <div className="sprint__run">
          <div className="sprint__top">
            <span className="chip">
              Score <b className="num">{score}</b>
            </span>
            <span className={`chip ${left < 6 ? 'chip--hot' : ''}`}>
              <b className="num">{left.toFixed(1)}</b>s
            </span>
          </div>
          <div className="sprint__clock">
            <span style={{ transform: `scaleX(${left / SECONDS})` }} />
          </div>
          <div className="rush__terms" key={seq.terms.join()}>
            {seq.terms.map((t, i) => (
              <span key={i} className="rush__term num" style={{ animationDelay: `${i * 40}ms` }}>
                {t}
              </span>
            ))}
            <span className="rush__term rush__term--q num">?</span>
          </div>
          <div className="pz__options rush__options">
            {seq.options.map((o) => (
              <button key={o} className="pz__opt num" onClick={() => pick(o)}>
                {o}
              </button>
            ))}
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="sprint__done">
          <p className="sprint__score">
            <b className="num">{score}</b> patterns found
          </p>
          <p className={`delta ${delta >= 0 ? 'delta--up' : 'delta--down'}`}>
            Rating <b className="num">{delta >= 0 ? `+${delta}` : delta}</b>
          </p>
          {misses.length > 0 && (
            <div className="rush__review">
              <p className="sprint__kicker">The ones that got away</p>
              {misses.slice(0, 5).map((m, i) => (
                <div className="rush__miss" key={i}>
                  <span className="num">
                    {m.seq.terms.join(', ')}, <b className="coral">{m.seq.answer}</b>
                  </span>
                  <small>
                    You picked {m.picked}. {m.seq.rule}
                  </small>
                </div>
              ))}
            </div>
          )}
          <button className="btn btn--ghost btn--block" onClick={start}>
            <RotateCcw size={16} /> Go again
          </button>
        </div>
      )}
    </div>
  )
}
