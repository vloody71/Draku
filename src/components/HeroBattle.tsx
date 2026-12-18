import { useEffect, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pause, Play, Swords } from 'lucide-react'
import Dragon from './Dragon'
import { MODES } from '../lib/battle'
import { MATCHES, PER_MATCH, type DemoQ } from '../lib/demo'
import { BOTS, stageFor, type Bot } from '../lib/dragon'
import { DIFF_LABEL, type Difficulty } from '../lib/math'
import { useInView, useReducedMotion } from './landing/motion'

type Side = 'you' | 'bot'

/** rating the demo plays "you" at, sets your dragon's stage and how often you beat each bot */
const YOU = 1250

const WEAKEST = BOTS.reduce((a, b) => (b.elo < a.elo ? b : a))
const STRONGEST = BOTS.reduce((a, b) => (b.elo > a.elo ? b : a))
const modeName = (id: string) => MODES.find((m) => m.id === id)?.name ?? id

/** how long the question sits before someone answers, longer for harder questions so they can be read */
const THINK: Record<Difficulty, number> = { easy: 1100, medium: 1600, hard: 2000 }

/** how long an answered question stays up, long enough to read its working line by line */
const READ = (q: DemoQ) => 1300 + 850 * q.steps.length
/** when each working line fades in, seconds after the answer lands */
const LINE_AT = (i: number) => 0.25 + 0.55 * i

/** your chance of answering first from the rating gap, gentler than a real expected score so the demo stays a race */
const youFirst = (b: Bot) => 1 / (1 + 10 ** ((b.elo - YOU) / 800))

const skillOf = (mode: string) => MODES.find((m) => m.id === mode)?.skill ?? 'math'

type Phase = 'ask' | 'type' | 'done' | 'result'

interface State {
  m: number
  round: number
  q: DemoQ
  phase: Phase
  winner: Side | null
  typed: number
  /** who took each question of this match so far */
  won: Side[]
}

type Action = { t: 'type'; winner: Side } | { t: 'key' } | { t: 'next'; q: DemoQ } | { t: 'result' } | { t: 'match'; q: DemoQ }

function reduce(s: State, a: Action): State {
  switch (a.t) {
    case 'type':
      return { ...s, phase: 'type', winner: a.winner, typed: 0 }
    case 'key': {
      const typed = s.typed + 1
      if (typed < s.q.answer.length || !s.winner) return { ...s, typed }
      return { ...s, typed, phase: 'done', won: [...s.won, s.winner] }
    }
    case 'next':
      return { ...s, round: s.round + 1, q: a.q, phase: 'ask', winner: null, typed: 0 }
    case 'result':
      return { ...s, phase: 'result' }
    case 'match':
      return { m: (s.m + 1) % MATCHES.length, round: 0, q: a.q, phase: 'ask', winner: null, typed: 0, won: [] }
  }
}

/** with reduced motion the card shows one answered question with its working and stays there */
function start(still: boolean): State {
  const q = MATCHES[0].make()
  return still
    ? { m: 0, round: 0, q, phase: 'done', winner: 'you', typed: q.answer.length, won: ['you'] }
    : { m: 0, round: 0, q, phase: 'ask', winner: null, typed: 0, won: [] }
}

/**
 * self-playing 1v1 for the landing hero against the app's real bots, shows the method and working after each
 * question like the lessons do. Scripted demo, nothing is rated or saved
 */
export default function HeroBattle() {
  const still = useReducedMotion()
  const [s, dispatch] = useReducer(reduce, still, start)
  const [paused, setPaused] = useState(false)
  const card = useRef<HTMLDivElement>(null)
  const seen = useInView(card)
  const running = !still && !paused && seen

  const match = MATCHES[s.m]
  const you = stageFor(YOU)
  const them = match.bot
  const level = DIFF_LABEL[match.level]
  const score = { you: s.won.filter((w) => w === 'you').length, bot: s.won.filter((w) => w === 'bot').length }
  const answered = s.phase === 'done' || s.phase === 'result'

  useEffect(() => {
    if (!running) return
    const m = MATCHES[s.m]
    const step: Record<Phase, [number, () => void]> = {
      ask: [THINK[m.level] + Math.random() * 500, () => dispatch({ t: 'type', winner: Math.random() < youFirst(m.bot) ? 'you' : 'bot' })],
      type: [140, () => dispatch({ t: 'key' })],
      done: [READ(s.q), () => (s.round + 1 < PER_MATCH ? dispatch({ t: 'next', q: m.make(s.q) }) : dispatch({ t: 'result' }))],
      result: [2100, () => dispatch({ t: 'match', q: MATCHES[(s.m + 1) % MATCHES.length].make() })],
    }
    const [ms, go] = step[s.phase]
    const id = window.setTimeout(go, ms)
    return () => window.clearTimeout(id)
  }, [s, running])

  const name = (w: Side) => (w === 'you' ? 'You' : them.name)
  const shown = s.phase === 'ask' ? '' : s.q.answer.slice(0, s.typed)
  const lead = score.you > score.bot ? 'you' : 'bot'
  const who =
    s.phase === 'ask'
      ? `Question ${s.round + 1} of ${PER_MATCH}. First right answer scores.`
      : s.phase === 'type'
        ? `${name(s.winner!)} ${s.winner === 'you' ? 'are' : 'is'} typing…`
        : s.phase === 'done'
          ? `${name(s.winner!)} got there first.`
          : `${lead === 'you' ? 'You win' : `${them.name} wins`} ${Math.max(score.you, score.bot)}–${Math.min(score.you, score.bot)}. Next bot coming up.`

  return (
    <div ref={card} className={`card card--play duel sk-${skillOf(match.mode)}`} role="group" aria-label="Demo match">
      <p className="sr-only">
        This demo plays itself. You race the app’s bots, from {WEAKEST.name} at {WEAKEST.elo} to {STRONGEST.name} at {STRONGEST.elo}, on quick maths, sequences
        and probability at different levels. After each question it shows the method and the working, the way the lessons do. Nothing here is rated or saved.
      </p>
      <div className="duel__top" aria-hidden>
        <span className="tag tag--skill duel__mode" key={`mode${s.m}`}>
          <span className="dot" /> {modeName(match.mode)} · {level}
        </span>
        <span className="duel__demo">Demo match</span>
      </div>

      <div className={`duel__stage ${s.phase === 'result' ? 'is-leaving' : ''}`} key={s.m} aria-hidden>
        <div className="arena__sides">
          <div className="arena__side">
            <Dragon
              stage={you.id}
              size={88}
              cheer={s.phase === 'done' && s.winner === 'you'}
              sad={s.phase === 'done' && s.winner === 'bot'}
              key={`you${s.m}-${score.you}`}
            />
            <b>You</b>
            <span className="duel__elo num">{YOU}</span>
            <span className="arena__score num">{score.you}</span>
          </div>
          <div className="duel__mid">
            <span className="duel__vs">VS</span>
            <span className="duel__pips">
              {Array.from({ length: PER_MATCH }, (_, i) => (
                <i key={i} className={s.won[i] ? `is-${s.won[i]}` : i === s.round ? 'is-now' : ''} />
              ))}
            </span>
          </div>
          <div className="arena__side">
            <Dragon
              stage={stageFor(them.elo).id}
              size={88}
              cheer={s.phase === 'done' && s.winner === 'bot'}
              sad={s.phase === 'done' && s.winner === 'you'}
              key={`bot${s.m}-${score.bot}`}
            />
            <b>
              {them.name} <span className="tag">BOT</span>
            </b>
            <span className="duel__elo num">{them.elo}</span>
            <span className="arena__score num duel__score--bot">{score.bot}</span>
          </div>
        </div>

        <div className="duel__q" key={`q${s.round}`}>
          <span className="duel__note">{s.q.note ?? ' '}</span>
          <div className="duel__line">
            <span className={`num duel__text ${s.q.text.length > 14 ? 'is-long' : ''}`}>
              {s.q.text}
              {s.q.bare ? '' : ' ='}
            </span>
            <span className={`duel__a num ${s.winner ? `is-${s.winner}` : ''} ${s.phase === 'type' ? 'is-typing' : ''}`}>
              {shown || (s.phase === 'ask' ? '?' : '')}
            </span>
          </div>
          {/* idea and working share one spot so the card keeps its height */}
          <div className={`duel__work ${answered ? 'is-open' : ''}`}>
            <span className="duel__method">{s.q.method}</span>
            <div className="duel__slot">
              <p className="duel__idea">{s.q.idea}</p>
              <ol className="duel__steps">
                {s.q.steps.map((line, i) => (
                  <li key={i} style={{ animationDelay: `${LINE_AT(i)}s` }}>
                    {line}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>

      <p className="duel__who" aria-hidden>
        {who}
      </p>

      <div className="duel__foot">
        <Link to="/app/battle" className="btn btn--ghost duel__go">
          <Swords size={17} /> Battle a bot
        </Link>
        {!still && (
          <button
            type="button"
            className="duel__pause"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? 'Play the demo match' : 'Pause the demo match'}
            title={paused ? 'Play' : 'Pause'}
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
        )}
      </div>
    </div>
  )
}
