import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useScrollTop } from '../lib/scroll'
import { RotateCcw, Zap } from 'lucide-react'
import { DIFF_LABEL, TOPIC_LABEL, nextProblem, type Difficulty, type Problem, type Topic } from '../lib/math'
import { percentile, sprintZ } from '../lib/stats'
import { spoken } from '../lib/spoken'
import BellCurve from './BellCurve'
import { arrowNav } from '../lib/keys'

export interface SprintResult {
  score: number
  /** anything was typed at all, so an untouched minute is no training */
  tried: boolean
  difficulty: Difficulty
  topic: Topic
  seconds: number
  z: number
  pct: number
}

interface Props {
  seconds?: number
  topic?: Topic
  initialDifficulty?: Difficulty
  /** called once when the clock runs out */
  onFinish?: (r: SprintResult) => void
  /** extra content under the result, e.g. rating change or a call to action */
  footer?: (r: SprintResult) => ReactNode
}

type Phase = 'idle' | 'run' | 'done'

export default function Sprint({ seconds = 60, topic = 'mixed', initialDifficulty = 'medium', onFinish, footer }: Props) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty)
  const [problem, setProblem] = useState<Problem | null>(null)
  const [value, setValue] = useState('')
  const [score, setScore] = useState(0)
  const [left, setLeft] = useState(seconds)
  const [flash, setFlash] = useState(0)
  const [result, setResult] = useState<SprintResult | null>(null)
  useScrollTop(phase)
  const input = useRef<HTMLInputElement>(null)
  const scoreRef = useRef(0)
  const triedRef = useRef(false)
  const finish = useRef(onFinish)
  useEffect(() => {
    finish.current = onFinish
  })

  const start = useCallback(() => {
    scoreRef.current = 0
    triedRef.current = false
    setScore(0)
    setValue('')
    setLeft(seconds)
    setResult(null)
    setProblem(nextProblem(difficulty, topic))
    setPhase('run')
  }, [difficulty, topic, seconds])

  useEffect(() => {
    if (phase !== 'run') return
    input.current?.focus()
    const end = performance.now() + seconds * 1000
    const id = setInterval(() => {
      const ms = end - performance.now()
      if (ms <= 0) {
        clearInterval(id)
        const s = scoreRef.current
        const z = sprintZ(s, difficulty, seconds)
        const r: SprintResult = { score: s, tried: triedRef.current, difficulty, topic, seconds, z, pct: percentile(z) }
        setLeft(0)
        setResult(r)
        setPhase('done')
        finish.current?.(r)
      } else {
        setLeft(ms / 1000)
      }
    }, 100)
    return () => clearInterval(id)
  }, [phase, seconds, difficulty, topic])

  function onChange(v: string) {
    const clean = v.replace(/[^\d.-]/g, '')
    if (clean) triedRef.current = true
    if (problem && clean !== '' && Number(clean) === problem.answer) {
      scoreRef.current += 1
      setScore(scoreRef.current)
      setFlash((f) => f + 1)
      setProblem(nextProblem(difficulty, topic, problem))
      setValue('')
    } else {
      setValue(clean)
    }
  }

  return (
    <div className={`sprint sprint--${phase}`}>
      {/* mounted in every phase, a screen reader only hears changes inside a region it already knows */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {phase === 'run' && problem && <span key={flash}>{spoken(problem.text)}</span>}
      </p>

      {phase === 'idle' && (
        <div className="sprint__idle">
          <p className="sprint__kicker">
            {seconds}-second sprint · {TOPIC_LABEL[topic]}
          </p>
          <p className="sprint__sample num">47 + 38 = ?</p>
          <div className="seg" role="radiogroup" onKeyDown={arrowNav} aria-label="Difficulty">
            {(Object.keys(DIFF_LABEL) as Difficulty[]).map((d) => (
              <button
                key={d}
                role="radio"
                aria-checked={difficulty === d}
                className={`seg__btn ${difficulty === d ? 'is-on' : ''}`}
                onClick={() => setDifficulty(d)}
              >
                {DIFF_LABEL[d]}
              </button>
            ))}
          </div>
          <button className="btn btn--coral btn--block" onClick={start}>
            <Zap size={18} /> Start sprint
          </button>
          <p className="sprint__hint">Type the answer. It moves on the moment you are right.</p>
        </div>
      )}

      {phase === 'run' && problem && (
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
            <span style={{ transform: `scaleX(${left / seconds})` }} />
          </div>
          <p key={flash} className="sprint__problem num">
            {problem.text}
          </p>
          <input
            ref={input}
            className="sprint__input num"
            inputMode="decimal"
            autoComplete="off"
            aria-label="Your answer"
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      )}

      {phase === 'done' && result && (
        <div className="sprint__done">
          <p className="sprint__kicker">
            {DIFF_LABEL[result.difficulty]} · {result.seconds}s
          </p>
          <p className="sprint__score">
            <b className="num">{result.score}</b> correct
          </p>
          <BellCurve z={result.z} />
          <p className="sprint__pct">
            Faster than <b className="coral num">{result.pct}%</b> on a modelled curve
            <span className="sprint__fine"> Not measured against real players.</span>
          </p>
          {footer?.(result)}
          <button className="btn btn--ghost btn--block" onClick={start}>
            <RotateCcw size={16} /> Go again
          </button>
        </div>
      )}
    </div>
  )
}
