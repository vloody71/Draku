import { useEffect, useReducer, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Pause, Play, Swords } from 'lucide-react'
import Dragon from './Dragon'
import { MODES } from '../lib/battle'
import { BOTS, stageFor, type Bot } from '../lib/dragon'
import { DIFF_LABEL, nextProblem, type Difficulty } from '../lib/math'
import { useInView, useReducedMotion } from './landing/motion'

type Side = 'you' | 'bot'

/** One demo question: what is asked, an optional line of context above it, and the answer as it is typed. */
interface Q {
  text: string
  note?: string
  answer: string
  /** the answer box simply fills the gap at the end, with no "=" in front of it */
  bare?: boolean
}

interface Match {
  bot: Bot
  mode: string
  level: Difficulty
  make: (prev?: Q) => Q
}

/** The rating the demo plays "you" at; it sets your dragon's stage and how often you beat each bot. */
const YOU = 1250
/** Questions per demo match before the next bot and mode come in. */
const PER_MATCH = 3

const pick = <T,>(xs: readonly T[], not?: T): T => {
  const pool = xs.length > 1 && not !== undefined ? xs.filter((x) => x !== not) : xs
  return pool[Math.floor(Math.random() * pool.length)]
}

const maths =
  (level: Difficulty) =>
  (prev?: Q): Q => {
    const p = nextProblem(level, 'mixed', prev && { text: prev.text, answer: Number(prev.answer) })
    return { text: p.text, answer: String(p.answer) }
  }

const fromList =
  (list: Q[]) =>
  (prev?: Q): Q =>
    pick(list, prev && list.find((q) => q.text === prev.text && q.note === prev.note))

const SEQUENCES: Record<Difficulty, Q[]> = {
  easy: [
    { text: '4, 9, 14, 19,', bare: true, note: 'Next number', answer: '24' },
    { text: '50, 44, 38, 32,', bare: true, note: 'Next number', answer: '26' },
    { text: '3, 6, 12, 24,', bare: true, note: 'Next number', answer: '48' },
    { text: '1, 4, 2, 5, 3,', bare: true, note: 'Next number', answer: '6' },
  ],
  medium: [
    { text: '2, 6, 12, 20,', bare: true, note: 'Next number', answer: '30' },
    { text: '5, 7, 11, 17, 25,', bare: true, note: 'Next number', answer: '35' },
    { text: '1, 1, 2, 3, 5,', bare: true, note: 'Next number', answer: '8' },
  ],
  hard: [
    { text: '1, 8, 27, 64,', bare: true, note: 'Next number', answer: '125' },
    { text: '2, 3, 5, 9, 17,', bare: true, note: 'Next number', answer: '33' },
    { text: '3, 4, 8, 17, 33,', bare: true, note: 'Next number', answer: '58' },
    { text: '1, 2, 6, 24,', bare: true, note: 'Next number', answer: '120' },
  ],
}

const PROBABILITY: Record<Difficulty, Q[]> = {
  easy: [
    { note: 'Two coin flips', text: 'P(two heads)', answer: '1/4' },
    { note: 'One die', text: 'P(a 5 or a 6)', answer: '1/3' },
    { note: 'One card', text: 'P(a heart)', answer: '1/4' },
  ],
  medium: [
    { note: 'Two dice', text: 'P(sum = 7)', answer: '1/6' },
    { note: 'Three coin flips', text: 'P(at least one head)', answer: '7/8' },
    { note: 'Two dice', text: 'P(a double)', answer: '1/6' },
    { note: 'Two dice', text: 'P(sum = 10)', answer: '1/12' },
  ],
  hard: [
    { note: 'Two dice', text: 'P(at least one 6)', answer: '11/36' },
    { note: 'Two cards', text: 'P(both aces)', answer: '1/221' },
    { note: 'Three dice', text: 'P(all different)', answer: '5/9' },
  ],
}

const bot = (id: string) => BOTS.find((b) => b.id === id) ?? BOTS[0]
const WEAKEST = BOTS.reduce((a, b) => (b.elo < a.elo ? b : a))
const STRONGEST = BOTS.reduce((a, b) => (b.elo > a.elo ? b : a))
const modeName = (id: string) => MODES.find((m) => m.id === id)?.name ?? id

/** The lineup the demo cycles through: every bot in the app, on different modes and levels. */
const MATCHES: Match[] = [
  { bot: bot('pyra'), mode: 'math', level: 'hard', make: maths('hard') },
  { bot: bot('cinder'), mode: 'sequences', level: 'easy', make: fromList(SEQUENCES.easy) },
  { bot: bot('obsidian'), mode: 'prob', level: 'medium', make: fromList(PROBABILITY.medium) },
  { bot: bot('ember'), mode: 'math', level: 'easy', make: maths('easy') },
  { bot: bot('vhalar'), mode: 'sequences', level: 'hard', make: fromList(SEQUENCES.hard) },
  { bot: bot('pyra'), mode: 'prob', level: 'hard', make: fromList(PROBABILITY.hard) },
  { bot: bot('cinder'), mode: 'math', level: 'medium', make: maths('medium') },
]

/** How long the question sits before someone answers: longer for harder questions, so they can be read. */
const THINK: Record<Difficulty, number> = { easy: 1100, medium: 1600, hard: 2000 }

/** Your chance of answering first, from the rating gap. Gentler than a real expected score, so the demo stays a race. */
const youFirst = (b: Bot) => 1 / (1 + 10 ** ((b.elo - YOU) / 800))

const skillOf = (mode: string) => MODES.find((m) => m.id === mode)?.skill ?? 'math'

type Phase = 'ask' | 'type' | 'done' | 'result'

interface State {
  m: number
  round: number
  q: Q
  phase: Phase
  winner: Side | null
  typed: number
  score: Record<Side, number>
}

type Action =
  | { t: 'type'; winner: Side }
  | { t: 'key' }
  | { t: 'next'; q: Q }
  | { t: 'result' }
  | { t: 'match'; q: Q }

function reduce(s: State, a: Action): State {
  switch (a.t) {
    case 'type':
      return { ...s, phase: 'type', winner: a.winner, typed: 0 }
    case 'key': {
      const typed = s.typed + 1
      if (typed < s.q.answer.length || !s.winner) return { ...s, typed }
      return { ...s, typed, phase: 'done', score: { ...s.score, [s.winner]: s.score[s.winner] + 1 } }
    }
    case 'next':
      return { ...s, round: s.round + 1, q: a.q, phase: 'ask', winner: null, typed: 0 }
    case 'result':
      return { ...s, phase: 'result' }
    case 'match':
      return { m: (s.m + 1) % MATCHES.length, round: 0, q: a.q, phase: 'ask', winner: null, typed: 0, score: { you: 0, bot: 0 } }
  }
}

/** With reduced motion the card shows one finished question and stays there. */
function start(still: boolean): State {
  const q = MATCHES[0].make()
  return still
    ? { m: 0, round: 0, q, phase: 'done', winner: 'you', typed: q.answer.length, score: { you: 1, bot: 0 } }
    : { m: 0, round: 0, q, phase: 'ask', winner: null, typed: 0, score: { you: 0, bot: 0 } }
}

/** Self-playing 1v1 for the landing hero, against the app's real bots. It is a scripted demo: nothing is rated or saved. */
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

  useEffect(() => {
    if (!running) return
    const m = MATCHES[s.m]
    const step: Record<Phase, [number, () => void]> = {
      ask: [THINK[m.level] + Math.random() * 500, () => dispatch({ t: 'type', winner: Math.random() < youFirst(m.bot) ? 'you' : 'bot' })],
      type: [140, () => dispatch({ t: 'key' })],
      done: [1100, () => (s.round + 1 < PER_MATCH ? dispatch({ t: 'next', q: m.make(s.q) }) : dispatch({ t: 'result' }))],
      result: [2100, () => dispatch({ t: 'match', q: MATCHES[(s.m + 1) % MATCHES.length].make() })],
    }
    const [ms, go] = step[s.phase]
    const id = window.setTimeout(go, ms)
    return () => window.clearTimeout(id)
  }, [s, running])

  const name = (w: Side) => (w === 'you' ? 'You' : them.name)
  const shown = s.phase === 'ask' ? '' : s.q.answer.slice(0, s.typed)
  const lead = s.score.you > s.score.bot ? 'you' : 'bot'
  const who =
    s.phase === 'ask'
      ? `Question ${s.round + 1} of ${PER_MATCH}. First right answer scores.`
      : s.phase === 'type'
        ? `${name(s.winner!)} ${s.winner === 'you' ? 'are' : 'is'} typing…`
        : s.phase === 'done'
          ? `${name(s.winner!)} got there first.`
          : `${lead === 'you' ? 'You win' : `${them.name} wins`} ${Math.max(s.score.you, s.score.bot)}–${Math.min(s.score.you, s.score.bot)}. Next bot coming up.`

  return (
    <div ref={card} className={`card card--play duel sk-${skillOf(match.mode)}`} role="group" aria-label="Demo match">
      <p className="sr-only">
        A demo that plays itself: you race the app’s bots, from {WEAKEST.name} at {WEAKEST.elo} to {STRONGEST.name} at{' '}
        {STRONGEST.elo}, on quick maths, sequences and probability at different levels. Nothing here is rated or saved.
      </p>
      <div className="duel__top" aria-hidden>
        <span className="tag tag--skill duel__mode" key={`mode${s.m}`}>
          <span className="dot" /> {modeName(match.mode)} · {level}
        </span>
        <span className="duel__round num">
          Match {s.m + 1}/{MATCHES.length}
        </span>
      </div>

      <div className={`duel__stage ${s.phase === 'result' ? 'is-leaving' : ''}`} key={s.m} aria-hidden>
        <div className="arena__sides">
          <div className="arena__side">
            <Dragon stage={you.id} size={96} cheer={s.phase === 'done' && s.winner === 'you'} key={`you${s.m}-${s.score.you}`} />
            <b>You</b>
            <span className="duel__elo num">{YOU}</span>
            <span className="arena__score num">{s.score.you}</span>
          </div>
          <span className="duel__vs">VS</span>
          <div className="arena__side">
            <Dragon stage={stageFor(them.elo).id} size={96} cheer={s.phase === 'done' && s.winner === 'bot'} key={`bot${s.m}-${s.score.bot}`} />
            <b>
              {them.name} <span className="tag">BOT</span>
            </b>
            <span className="duel__elo num">{them.elo}</span>
            <span className="arena__score num duel__score--bot">{s.score.bot}</span>
          </div>
        </div>

        <div className="arena__bars">
          <span className="duel__track">
            <i className="race__bar race__bar--live" style={{ transform: `scaleX(${s.score.you / PER_MATCH})` }} />
          </span>
          <span className="duel__track">
            <i className="race__bar race__bar--live race__bar--them" style={{ transform: `scaleX(${s.score.bot / PER_MATCH})` }} />
          </span>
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
        </div>
      </div>

      <p className="duel__who" aria-hidden>
        {who}
      </p>

      <div className="duel__foot">
        <Link to="/app/battle" className="btn btn--skill duel__go">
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
