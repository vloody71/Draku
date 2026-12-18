import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useScrollTop } from '../lib/scroll'
import { Eye, Flag, RotateCcw, Swords } from 'lucide-react'
import Dragon from '../components/Dragon'
import FigureView, { TileView } from '../components/FigureView'
import MissReview from '../components/MissReview'
import StudyView from '../components/StudyView'
import { MODES, RD_SETTLED, RD_START, afterWrong, botWait, glicko, outcome, stakes, type Mode } from '../lib/battle'
import { isRight, nextItem, parseAnswer, type Item, type Miss } from '../lib/course'
import { BOTS, matchReactions, stageFor, type Bot } from '../lib/dragon'
import { DIFF_LABEL, type Difficulty } from '../lib/math'
import { peak, store, useStore } from '../lib/store'
import { arrowNav } from '../lib/keys'

type Phase = 'pick' | 'run' | 'done'
type End = 'time' | 'resigned'

const nearestBot = (rating: number) => BOTS.reduce((a, b) => (Math.abs(b.elo - rating) < Math.abs(a.elo - rating) ? b : a))
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0')

export default function Battle() {
  const s = useStore()
  const [phase, setPhase] = useState<Phase>('pick')
  useScrollTop(phase)
  const [mode, setMode] = useState<Mode>(MODES[0])
  const [bot, setBot] = useState<Bot>(() => nearestBot(s.elo[MODES[0].skill]))
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [item, setItem] = useState<Item | null>(null)
  const [studying, setStudying] = useState(false)
  const [value, setValue] = useState('')
  const [me, setMe] = useState(0)
  const [them, setThem] = useState(0)
  const [asked, setAsked] = useState(0)
  const [left, setLeft] = useState(mode.seconds)
  const [delta, setDelta] = useState(0)
  const [end, setEnd] = useState<End>('time')
  const [misses, setMisses] = useState<Miss[]>([])
  const meRef = useRef(0)
  /** any answer given, as a match left untouched is no training */
  const triedRef = useRef(false)
  const themRef = useRef(0)
  const make = useRef<() => Item>(() => ({ text: '', answer: 0, steps: [] }))
  const input = useRef<HTMLInputElement>(null)
  /** the match in progress so it can be settled from anywhere, even when the page is left */
  const live = useRef<{ mode: Mode; bot: Bot } | null>(null)
  const rating = s.elo[mode.skill]
  const rd = s.rd[mode.skill] ?? RD_START
  const provisional = rd > RD_SETTLED
  const at = stakes(rating, bot.elo, rd)

  function show(next: Item) {
    setItem(next)
    setStudying(!!next.study)
    setValue('')
    setAsked((n) => n + 1)
  }

  function pickMode(m: Mode) {
    setMode(m)
    // each skill has its own rating, so the suggested opponent follows the skill
    setBot(nearestBot(s.elo[m.skill]))
  }

  function start() {
    meRef.current = 0
    triedRef.current = false
    themRef.current = 0
    setMe(0)
    setThem(0)
    setAsked(0)
    setMisses([])
    setLeft(mode.seconds)
    setEnd('time')
    make.current = mode.make(difficulty)
    show(make.current())
    live.current = { mode, bot }
    setPhase('run')
  }

  /** record the result once, resigning or leaving is a loss whatever the score */
  function settle(how: End) {
    const match = live.current
    if (!match) return 0
    live.current = null
    const a = meRef.current
    const b = themRef.current
    const score = how === 'resigned' ? 0 : outcome(a, b)
    const cur = store.get()
    const skill = match.mode.skill
    const done = cur.battles[skill] ?? 0
    const next = glicko(cur.elo[skill], cur.rd[skill] ?? RD_START, match.bot.elo, score)
    const d = next.delta
    const parts = [{ label: 'Battle result', value: next.delta }]
    store.record(
      skill,
      d,
      { kind: 'battle', label: `${match.mode.name} vs ${match.bot.name} (bot) · ${how === 'resigned' ? 'resigned' : `${a}–${b}`}`, parts },
      {
        wins: cur.wins + (score === 1 ? 1 : 0),
        losses: cur.losses + (score === 0 ? 1 : 0),
        battles: { ...cur.battles, [skill]: done + 1 },
        rd: { ...cur.rd, [skill]: next.rd },
      },
      triedRef.current,
    )
    return d
  }

  function resign() {
    setDelta(settle('resigned'))
    setEnd('resigned')
    setPhase('done')
  }

  // leaving the page or closing the tab mid-match is a resignation, as on a chess site
  useEffect(() => {
    const leave = () => void settle('resigned')
    window.addEventListener('pagehide', leave)
    return () => {
      window.removeEventListener('pagehide', leave)
      leave()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- settle reads refs and the store only
  }, [])

  useEffect(() => {
    if (phase !== 'run') return
    const end = performance.now() + mode.seconds * 1000
    let botTimer = 0

    const botAnswer = () => {
      botTimer = window.setTimeout(
        () => {
          themRef.current += 1
          setThem(themRef.current)
          botAnswer()
        },
        botWait(bot, mode, difficulty, Math.random()),
      )
    }
    botAnswer()

    const clock = setInterval(() => {
      const ms = end - performance.now()
      if (ms > 0) return setLeft(ms / 1000)
      clearInterval(clock)
      clearTimeout(botTimer)
      setLeft(0)
      setDelta(settle('time'))
      setPhase('done')
    }, 100)

    return () => {
      clearInterval(clock)
      clearTimeout(botTimer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- settle reads refs and the store only
  }, [phase, bot, mode, difficulty])

  useEffect(() => {
    if (phase === 'run' && !studying) input.current?.focus()
  }, [phase, asked, studying])

  useEffect(() => {
    if (phase !== 'run' || !studying || !item?.study) return
    const id = setTimeout(() => setStudying(false), item.study.seconds * 1000)
    return () => clearTimeout(id)
  }, [phase, studying, item])

  /** score the answer and deal the next question, a wrong pick costs a point and a wrong typed answer just moves on */
  function answer(right: boolean, given: string | number) {
    if (!item) return
    triedRef.current = true
    if (right) meRef.current += 1
    else {
      meRef.current = afterWrong(meRef.current, item)
      setMisses((m) => [...m, { item, given }])
    }
    setMe(meRef.current)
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
  // the player's dragon follows the best rating ever reached, as everywhere else, not the rating of the skill picked here
  const myStage = stageFor(peak(s)).id
  const mood = matchReactions(phase === 'done', end === 'resigned', me, them)
  const botStage = stageFor(bot.elo).id
  const won = end === 'time' && me > them
  const drawn = end === 'time' && me === them

  return (
    <div className={`page sk-${mode.skill}`}>
      <header className="page__head">
        <div>
          <p className="eyebrow">1v1 battle · {mode.name}</p>
          <h1>
            Rating{' '}
            <span className="sc num">
              {rating}
              {provisional && '?'}
            </span>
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
              <button
                key={m.id}
                role="radio"
                aria-checked={mode.id === m.id}
                className={`filter filter--skill sk-${m.skill} ${mode.id === m.id ? 'is-on' : ''}`}
                onClick={() => pickMode(m)}
              >
                {m.name} <b className="num">{s.elo[m.skill]}</b>
              </button>
            ))}
          </div>
          <p className="muted battle__blurb">
            <b className="num">{mode.seconds} seconds.</b> {mode.blurb}
            {mode.id === 'figures' || mode.id === 'memory'
              ? ' A wrong pick costs a point, so do not click at random.'
              : !mode.auto && ' A wrong answer moves you on without a point.'}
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
              <dl className="stakes" aria-label={`What is at stake against ${bot.name}`}>
                <div>
                  <dt>Win</dt>
                  <dd className="num delta--up">{signed(at.win)}</dd>
                </div>
                <div>
                  <dt>Draw</dt>
                  <dd className="num">{signed(at.draw)}</dd>
                </div>
                <div>
                  <dt>Loss</dt>
                  <dd className="num delta--down">{signed(at.loss)}</dd>
                </div>
              </dl>
              <p className="fine">
                {provisional
                  ? 'Your battle rating on this skill is still settling, so it shows a “?” and moves a little more per match.'
                  : 'Rating points at stake against this bot.'}{' '}
                Resigning or leaving mid-match counts as a loss.
              </p>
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
            </div>
            <button className="btn btn--skill" onClick={start}>
              <Swords size={18} /> Fight {bot.name}
            </button>
          </div>
          <p className="fine">
            These opponents are bots with fixed ratings, like the computer players on a chess site. They answer at a set pace for each skill and level. Matches
            against real players come with accounts.
          </p>
        </>
      )}

      {phase !== 'pick' && (
        <div className="card card--play arena">
          <div className="arena__sides">
            <div className="arena__side">
              <Dragon stage={myStage} size={84} cheer={mood.me === 'cheer'} sad={mood.me === 'sad'} key={`me${me}${phase}`} />
              <b>{s.name}</b>
              <span className="arena__score num">{me}</span>
            </div>
            <div className={`arena__clock num ${left < 6 && phase === 'run' ? 'is-hot' : ''}`}>{left.toFixed(1)}</div>
            <div className="arena__side">
              <Dragon stage={botStage} size={84} key={`bot${them}${phase}`} cheer={mood.them === 'cheer'} sad={mood.them === 'sad'} />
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
                  <input
                    ref={input}
                    className="sprint__input num"
                    inputMode={mode.auto ? 'decimal' : 'text'}
                    autoComplete="off"
                    aria-label="Your answer"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                  />
                  {!mode.auto && <button className="btn btn--coral">Enter</button>}
                </form>
              )}
              {mode.hint && !item.options && !item.choices && <p className="fine">{mode.hint}</p>}
            </div>
          )}

          {phase === 'run' && (
            <button type="button" className="link arena__resign" onClick={resign}>
              <Flag size={14} /> Resign ({signed(at.loss)})
            </button>
          )}

          {phase === 'done' && (
            <div className="sprint__done">
              <p className="sprint__score" role="status">
                {end === 'resigned' ? 'You resigned.' : won ? 'You win.' : drawn ? 'Draw.' : `${bot.name} wins.`}
              </p>
              <p className={`delta ${delta > 0 ? 'delta--up' : delta < 0 ? 'delta--down' : ''}`}>
                {mode.skill === 'patterns' ? 'Patterns' : mode.name} rating{' '}
                <b className="num">
                  {rating}
                  {provisional && '?'}
                </b>{' '}
                <span className="num">({signed(delta)})</span>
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
