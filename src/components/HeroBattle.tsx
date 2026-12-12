import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Swords } from 'lucide-react'
import Dragon from './Dragon'
import { nextProblem, type Problem } from '../lib/math'

type Side = 'you' | 'bot'
const ROUNDS = 12

/** Self-playing 1v1 for the landing hero. It is a scripted demo: nothing is rated or saved. */
export default function HeroBattle() {
  const [problem, setProblem] = useState<Problem>(() => nextProblem('easy'))
  const [winner, setWinner] = useState<Side | null>(null)
  const [score, setScore] = useState({ you: 0, bot: 0 })

  useEffect(() => {
    // With reduced motion the card stays on its first problem instead of cycling.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let timer = 0
    const answer = () => {
      const who: Side = Math.random() < 0.6 ? 'you' : 'bot'
      setWinner(who)
      setScore((s) => {
        const next = { ...s, [who]: s[who] + 1 }
        return next.you + next.bot > ROUNDS ? { you: 0, bot: 0, [who]: 1 } : next
      })
      timer = window.setTimeout(ask, 900)
    }
    const ask = () => {
      setWinner(null)
      setProblem((p) => nextProblem('easy', 'mixed', p))
      timer = window.setTimeout(answer, 1400)
    }
    timer = window.setTimeout(answer, 1400)
    return () => clearTimeout(timer)
  }, [])

  return (
    <div className="card card--play duel">
      <div className="duel__top">
        <span className="tag tag--coral">
          <span className="dot" /> Demo match
        </span>
        <span className="tag">Quick maths · 1v1</span>
      </div>

      <div className="arena__sides">
        <div className="arena__side">
          <Dragon stage={2} size={104} cheer={winner === 'you'} key={`you${score.you}`} />
          <b>You</b>
          <span className="arena__score num">{score.you}</span>
        </div>
        <span className="duel__vs">VS</span>
        <div className="arena__side">
          <Dragon stage={3} size={104} cheer={winner === 'bot'} key={`bot${score.bot}`} />
          <b>
            Pyra <span className="tag">BOT</span>
          </b>
          <span className="arena__score num">{score.bot}</span>
        </div>
      </div>

      <div className="arena__bars" aria-hidden>
        <i className="race__bar race__bar--live" style={{ transform: `scaleX(${Math.max(score.you / ROUNDS, 0.02)})` }} />
        <i className="race__bar race__bar--live race__bar--them" style={{ transform: `scaleX(${Math.max(score.bot / ROUNDS, 0.02)})` }} />
      </div>

      <div className="duel__q" aria-live="off">
        <span className="num">{problem.text} =</span>
        <span className={`duel__a num ${winner ? `is-${winner}` : ''}`}>{winner ? problem.answer : '?'}</span>
      </div>
      <p className="duel__who">
        {winner === 'you' ? 'You got there first.' : winner === 'bot' ? 'Pyra got there first.' : 'A demo race. In the app you race a bot against the clock.'}
      </p>

      <Link to="/app/battle" className="btn btn--coral btn--block">
        <Swords size={17} /> Battle a bot
      </Link>
    </div>
  )
}
