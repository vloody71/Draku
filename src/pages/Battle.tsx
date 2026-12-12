import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Eye, RotateCcw, Swords } from 'lucide-react'
import Dragon from '../components/Dragon'
import FigureView, { TileView } from '../components/FigureView'
import MissReview from '../components/MissReview'
import StudyView from '../components/StudyView'
import { MODES, botWait, outcome, type Mode } from '../lib/battle'
import { isRight, nextItem, parseAnswer, type Item, type Miss } from '../lib/course'
import { BOTS, stageFor, type Bot } from '../lib/dragon'
import { DIFF_LABEL, type Difficulty } from '../lib/math'
import { eloDelta, expected, store, useStore } from '../lib/store'
import { arrowNav } from '../lib/keys'

type Phase = 'pick' | 'run' | 'done'

export default function Battle() {
  const s = useStore()
  const [phase, setPhase] = useState<Phase>('pick')
  const [mode, setMode] = useState<Mode>(MODES[0])
  const [bot, setBot] = useState<Bot>(() => BOTS.reduce((a, b) => (Math.abs(b.elo - s.elo.math) < Math.abs(a.elo - s.elo.math) ? b : a)))
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [item, setItem] = useState<Item | null>(null)
  const [studying, setStudying] = useState(false)
  const [value, setValue] = useState('')
  const [me, setMe] = useState(0)
  const [them, setThem] = useState(0)
  const [asked, setAsked] = useState(0)
  const [left, setLeft] = useState(mode.seconds)
  const [delta, setDelta] = useState(0)
  const [misses, setMisses] = useState<Miss[]>([])
  const meRef = useRef(0)
  const themRef = useRef(0)
  const make = useRef<() => Item>(() => ({ text: '', answer: 0, steps: [] }))
  const input = useRef<HTMLInputElement>(null)
  const rating = s.elo[mode.skill]

  function show(next: Item) {
    setItem(next)
    setStudying(!!next.study)
    setValue('')
    setAsked((n) => n + 1)
  }

  function start() {
    meRef.current = 0
    themRef.current = 0
    setMe(0)
    setThem(0)
    setAsked(0)
    setMisses([])
    setLeft(mode.seconds)
    make.current = mode.make(difficulty)
    show(make.current())
    setPhase('run')
  }

  useEffect(() => {
    if (phase !== 'run') return
    const end = performance.now() + mode.seconds * 1000
    let botTimer = 0

    const botAnswer = () => {
      botTimer = window.setTimeout(() => {
        themRef.current += 1
        setThem(themRef.current)
        botAnswer()
      }, botWait(bot, mode, difficulty, Math.random()))
    }
    botAnswer()

    const clock = setInterval(() => {
      const ms = end - performance.now()
      if (ms > 0) return setLeft(ms / 1000)
      clearInterval(clock)
      clearTimeout(botTimer)
      const a = meRef.current
      const b = themRef.current
      const score = outcome(a, b)
      const cur = store.get()
      const d = eloDelta(cur.elo[mode.skill], bot.elo, score)
      setDelta(d)
      setLeft(0)
      store.record(
        mode.skill,
        d,
        { kind: 'battle', label: `${mode.name} vs ${bot.name} (bot) · ${a}–${b}` },
        { wins: cur.wins + (score === 1 ? 1 : 0), losses: cur.losses + (score === 0 ? 1 : 0) },
      )
      store.markDaily('battle')
      setPhase('done')
    }, 100)

    return () => {
      clearInterval(clock)
      clearTimeout(botTimer)
    }
  }, [phase, bot, mode, difficulty])

  useEffect(() => {
    if (phase === 'run' && !studying) input.current?.focus()
  }, [phase, asked, studying])

  useEffect(() => {
    if (phase !== 'run' || !studying || !item?.study) return
    const id = setTimeout(() => setStudying(false), item.study.seconds * 1000)
    return () => clearTimeout(id)
  }, [phase, studying, item])

  /** Score the answer and deal the next question. A wrong answer moves on without a point. */
  function answer(right: boolean, given: string | number) {
    if (!item) return
    if (right) {
      meRef.current += 1
      setMe(meRef.current)
    } else setMisses((m) => [...m, { item, given }])
    show(nextItem(make.current, item))
  }

  function onChange(v: string) {
    const clean = v.replace(/,/g, '.').replace(/[^\d./-]/g, '')
    if (mode.auto && item && parseAnswer(clean) !== null && isRight(clean, item)) return answer(true, clean)
    setValue(clean)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!item || mode.auto || parseAnswer(value) === null) return
    answer(isRight(value, item), value)
  }

  const top = Math.max(me, them, mode.auto ? 12 : 5)
  const myStage = stageFor(rating).id
  const botStage = stageFor(bot.elo).id

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <p className="eyebrow">1v1 battle · {mode.name}</p>
          <h1>
            Rating <span className="coral num">{rating}</span>
          </h1>
        </div>
        <span className="chip">
          <b className="num">
            {s.wins}W · {s.losses}L
          </b>
        </span>
      </header>

      {phase === 'pick' && (
        <>
          <div className="filters" role="radiogroup" onKeyDown={arrowNav} aria-label="What to battle on">
            {MODES.map((m) => (
              <button key={m.id} role="radio" aria-checked={mode.id === m.id} className={`filter ${mode.id === m.id ? 'is-on' : ''}`} onClick={() => setMode(m)}>
                {m.name} <b className="num">{s.elo[m.skill]}</b>
              </button>
            ))}
          </div>
          <p className="muted battle__blurb">
            <b className="num">{mode.seconds} seconds.</b> {mode.blurb}
            {!mode.auto && ' A wrong answer moves you on without a point.'}
          </p>
          <div className="bots">
            {BOTS.map((b) => (
              <button key={b.id} className={`card bot ${bot.id === b.id ? 'is-on' : ''}`} onClick={() => setBot(b)}>
                <Dragon stage={stageFor(b.elo).id} size={72} />
                <b>{b.name}</b>
                <span className="tag">BOT</span>
                <span className="num coral">{b.elo}</span>
                <small className="muted">{b.line}</small>
              </button>
            ))}
          </div>
          <div className="card versus">
            <div>
              <p className="muted">
                Odds vs {bot.name}, from ratings alone: <b className="num coral">{Math.round(expected(rating, bot.elo) * 100)}%</b>
              </p>
              <div className="seg" role="radiogroup" onKeyDown={arrowNav} aria-label="Difficulty">
                {(Object.keys(DIFF_LABEL) as Difficulty[]).map((d) => (
                  <button key={d} role="radio" aria-checked={difficulty === d} className={`seg__btn ${difficulty === d ? 'is-on' : ''}`} onClick={() => setDifficulty(d)}>
                    {DIFF_LABEL[d]}
                  </button>
                ))}
              </div>
            </div>
            <button className="btn btn--coral" onClick={start}>
              <Swords size={18} /> Fight {bot.name}
            </button>
          </div>
          <p className="fine">
            These opponents are bots with fixed ratings, like the computer players on a chess site. They answer at a set pace for each
            skill and level. Matches against real players come with accounts.
          </p>
        </>
      )}

      {phase !== 'pick' && (
        <div className="card card--play arena">
          <div className="arena__sides">
            <div className="arena__side">
              <Dragon stage={myStage} size={84} cheer={me > them} key={`me${me}`} />
              <b>{s.name}</b>
              <span className="arena__score num">{me}</span>
            </div>
            <div className={`arena__clock num ${left < 6 && phase === 'run' ? 'is-hot' : ''}`}>{left.toFixed(1)}</div>
            <div className="arena__side">
              <Dragon stage={botStage} size={84} key={`bot${them}`} cheer={them > me} />
              <b>
                {bot.name} <span className="tag">BOT</span>
              </b>
              <span className="arena__score num">{them}</span>
            </div>
          </div>
          <div className="arena__bars">
            <i className="race__bar race__bar--live" style={{ transform: `scaleX(${me / top})` }} />
            <i className="race__bar race__bar--live race__bar--them" style={{ transform: `scaleX(${them / top})` }} />
          </div>

          {phase === 'run' && item && studying && item.study && (
            <div key={`s${asked}`} className="prac__study">
              <p className="sprint__kicker">
                <Eye size={14} /> Memorise this
              </p>
              <StudyView study={item.study} />
              <div className="study__clock" style={{ ['--t' as string]: `${item.study.seconds}s` }}>
                <span />
              </div>
              <button className="btn btn--ghost btn--sm" onClick={() => setStudying(false)}>
                I have it
              </button>
            </div>
          )}

          {phase === 'run' && item && !studying && (
            <div className="sprint__run">
              <p key={asked} className={`sprint__problem num ${mode.auto ? '' : 'prac__problem is-long'} ${item.study ? 'is-ask' : ''}`}>
                {item.text}
              </p>
              {item.figure && <FigureView key={`f${asked}`} figure={item.figure} />}
              {item.options ? (
                <div className={`fig-options ${item.study ? 'fig-options--big' : ''}`} role="group" aria-label="Choose a tile">
                  {item.options.map((o, i) => (
                    <button key={i} className="fig-opt" onClick={() => answer(i === item.answer, i)}>
                      <TileView tile={o} />
                    </button>
                  ))}
                </div>
              ) : item.choices ? (
                <div className="pz__options prac__choices" role="group" aria-label="Choose an answer">
                  {item.choices.map((c, i) => (
                    <button key={c} className="pz__opt" onClick={() => answer(i === item.answer, i)}>
                      {c}
                    </button>
                  ))}
                </div>
              ) : (
                <form className={mode.auto ? '' : 'prac__form'} onSubmit={submit}>
                  <input ref={input} className="sprint__input num" inputMode={mode.auto ? 'decimal' : 'text'} autoComplete="off" aria-label="Your answer" value={value} onChange={(e) => onChange(e.target.value)} />
                  {!mode.auto && <button className="btn btn--coral">Enter</button>}
                </form>
              )}
              {mode.hint && !item.options && !item.choices && <p className="fine">{mode.hint}</p>}
            </div>
          )}

          {phase === 'done' && (
            <div className="sprint__done">
              <p className="sprint__score" role="status">{me > them ? 'You win.' : me === them ? 'Draw.' : `${bot.name} wins.`}</p>
              <p className={`delta ${delta > 0 ? 'delta--up' : delta < 0 ? 'delta--down' : ''}`}>
                {mode.name} rating <b className="num">{delta > 0 ? `+${delta}` : delta < 0 ? delta : 'unchanged'}</b>
              </p>
              <MissReview misses={misses} />
              <div className="arena__again">
                <button className="btn btn--coral" onClick={start}>
                  <RotateCcw size={16} /> Rematch
                </button>
                <button className="btn btn--ghost" onClick={() => setPhase('pick')}>
                  Change opponent
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
