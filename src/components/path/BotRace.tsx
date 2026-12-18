import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, Eye, Flag, RotateCcw, Swords } from 'lucide-react'
import { afterWrong, outcome } from '../../lib/battle'
import { isRight, nextItem, parseAnswer, zoneInfo, type Course, type Item, type Miss } from '../../lib/course'
import { matchReactions, stageFor } from '../../lib/dragon'
import { BOT_WEIGHT, botFor, botPace, botStakes, clock, raceSeconds, type SpecialNode } from '../../lib/path'
import { deck } from '../../lib/prep'
import { signed, type Change } from '../../lib/rating'
import { useScrollTop } from '../../lib/scroll'
import { liveStreak, store, useStore } from '../../lib/store'
import Dragon from '../Dragon'
import FigureView, { TileView } from '../FigureView'
import MissReview from '../MissReview'
import MyDragon from '../MyDragon'
import StudyView from '../StudyView'
import RatingChange from './RatingChange'

interface Props {
  course: Course
  node: SpecialNode
  onExit: () => void
  /** the next stop on the path, offered after a win */
  next?: { title: string; go: () => void } | null
}

type End = 'time' | 'resigned'

/**
 * practice match on the path, a short race against the bot rated nearest the zone on the zone's methods.
 * Most right answers when the clock runs out wins. A wrong pick from options costs a point, a wrong typed answer
 * moves on without one. Leaving mid-race counts as resigning, same as in a battle
 */
export default function BotRace({ course, node, onExit, next }: Props) {
  const s = useStore()
  const zone = zoneInfo(course, node.zone)
  const bot = botFor(zone.rating)
  const seconds = raceSeconds(course, node.zone)
  const pace = botPace(course, node.zone, bot)
  const rating = s.elo[course.skill]
  const runs = s.nodes[node.id]?.runs ?? 0
  const at = botStakes({ rating, sessions: s.practised[course.skill] ?? 0, streak: liveStreak(s) }, bot, runs)

  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>('intro')
  const [item, setItem] = useState<Item | null>(null)
  const [studying, setStudying] = useState(false)
  const [value, setValue] = useState('')
  const [me, setMe] = useState(0)
  const [them, setThem] = useState(0)
  const [asked, setAsked] = useState(0)
  const [left, setLeft] = useState(seconds)
  const [end, setEnd] = useState<End>('time')
  const [misses, setMisses] = useState<Miss[]>([])
  const [change, setChange] = useState<Change | null>(null)
  const meRef = useRef(0)
  /** any answer given, as a match left untouched is no training */
  const triedRef = useRef(false)
  const themRef = useRef(0)
  const make = useRef(deck(node.methods))
  /** every question shown in this race, so it does not come round again while there are others */
  const shown = useRef<Item[]>([])
  const input = useRef<HTMLInputElement>(null)
  /** true while a race is on, so it is settled exactly once, including when the page is left */
  const live = useRef(false)
  /** answered by picking from options, where a wrong pick costs a point */
  const [picks] = useState(() =>
    node.methods.some((m) => {
      const it = m.make()
      return !!(it.options || it.choices)
    }),
  )
  useScrollTop(phase)

  function show(next: Item) {
    shown.current.push(next)
    setItem(next)
    setStudying(!!next.study)
    setValue('')
    setAsked((n) => n + 1)
  }

  function start() {
    meRef.current = 0
    triedRef.current = false
    themRef.current = 0
    setMe(0)
    setThem(0)
    setAsked(0)
    setMisses([])
    setChange(null)
    setLeft(seconds)
    setEnd('time')
    make.current = deck(node.methods)
    shown.current = []
    show(make.current())
    live.current = true
    setPhase('run')
  }

  /** records the result once, resigning or leaving is a loss whatever the score */
  function settle(how: End) {
    if (!live.current) return null
    live.current = false
    const a = meRef.current
    const b = themRef.current
    const score = how === 'resigned' ? 0 : outcome(a, b)
    const cur = store.get()
    return store.rate(
      course.skill,
      { activity: 'bot', level: bot.elo, score, questions: BOT_WEIGHT, repeats: cur.nodes[node.id]?.runs ?? 0 },
      { kind: 'battle', label: `${zone.name} match vs ${bot.name} (bot) · ${how === 'resigned' ? 'resigned' : `${a}–${b}`}` },
      store.nodePatch(node.id, score),
      null,
      triedRef.current,
    )
  }

  function finish(how: End) {
    setChange(settle(how))
    setEnd(how)
    setPhase('done')
  }

  // leaving the page or closing the tab mid-race counts as resigning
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
    const stop = performance.now() + seconds * 1000
    let botTimer = 0
    const botAnswer = () => {
      botTimer = window.setTimeout(
        () => {
          themRef.current += 1
          setThem(themRef.current)
          botAnswer()
        },
        pace * (0.65 + Math.random() * 0.7) * 1000,
      )
    }
    botAnswer()
    const tick = setInterval(() => {
      const ms = stop - performance.now()
      if (ms > 0) return setLeft(ms / 1000)
      clearInterval(tick)
      clearTimeout(botTimer)
      setLeft(0)
      finish('time')
    }, 100)
    return () => {
      clearInterval(tick)
      clearTimeout(botTimer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one timer per race; finish reads refs and the store only
  }, [phase])

  useEffect(() => {
    if (phase === 'run' && !studying) input.current?.focus()
  }, [phase, asked, studying])

  useEffect(() => {
    if (phase !== 'run' || !studying || !item?.study) return
    const id = setTimeout(() => setStudying(false), item.study.seconds * 1000)
    return () => clearTimeout(id)
  }, [phase, studying, item])

  function answer(right: boolean, given: string | number) {
    if (!item) return
    triedRef.current = true
    if (right) meRef.current += 1
    else {
      meRef.current = afterWrong(meRef.current, item)
      setMisses((m) => [...m, { item, given }])
    }
    setMe(meRef.current)
    show(nextItem(make.current, shown.current))
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!item || parseAnswer(value) === null) return
    answer(isRight(value, item), value)
  }

  const top = Math.max(me, them, 5)
  const won = end === 'time' && me > them
  const drawn = end === 'time' && me === them
  const mood = phase === 'intro' ? { me: 'none', them: 'none' } : matchReactions(phase === 'done', end === 'resigned', me, them)

  return (
    <div className={`page page--narrow cpage sk-${course.skill}`}>
      <button
        className="link"
        onClick={() => {
          if (phase === 'run') settle('resigned')
          onExit()
        }}
      >
        <ArrowLeft size={15} /> {phase === 'run' ? 'Resign and go back' : 'Back to the path'}
      </button>

      <div className="card card--play arena">
        <div className="pz__head">
          <span className="tag tag--skill">{zone.name} · bot match</span>
          <span className="tag num">{clock(seconds)}</span>
        </div>

        <div className="arena__sides">
          <div className="arena__side">
            <MyDragon size={84} cheer={mood.me === 'cheer'} sad={mood.me === 'sad'} key={`me${me}${phase}`} />
            <b>{s.name}</b>
            {phase === 'intro' ? <span className="num sc">{rating}</span> : <span className="arena__score num">{me}</span>}
          </div>
          {phase === 'intro' ? (
            <Swords className="sc" size={30} aria-hidden="true" />
          ) : (
            <div className={`arena__clock num ${left < 6 && phase === 'run' ? 'is-hot' : ''}`}>{left.toFixed(1)}</div>
          )}
          <div className="arena__side">
            <Dragon stage={stageFor(bot.elo).id} size={84} key={`bot${them}${phase}`} cheer={mood.them === 'cheer'} sad={mood.them === 'sad'} />
            <b>
              {bot.name} <span className="tag">BOT</span>
            </b>
            {phase === 'intro' ? <span className="num sc">{bot.elo}</span> : <span className="arena__score num">{them}</span>}
          </div>
        </div>

        {phase === 'intro' && (
          <div className="race__intro">
            <p className="muted">
              A {seconds}-second race on this zone’s {node.methods.length} methods. {bot.name} answers about every <b className="num">{Math.round(pace)}</b>{' '}
              seconds. Most right answers when time runs out wins.
              {picks ? ' A wrong pick costs a point, so do not guess.' : ' A wrong answer moves you on without a point.'}
            </p>
            <dl className="stakes" aria-label={`Rating at stake against ${bot.name}`}>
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
              {bot.name} is a bot with a fixed rating. {runs > 0 ? 'Rematches earn less each time you win. ' : ''}Leaving mid-race counts as a loss.
            </p>
            <button className="btn btn--skill" onClick={start}>
              <Swords size={18} /> Race {bot.name}
            </button>
          </div>
        )}

        {phase !== 'intro' && (
          <div className="arena__bars">
            <i className="race__bar race__bar--live" style={{ transform: `scaleX(${me / top})` }} />
            <i className="race__bar race__bar--live race__bar--them" style={{ transform: `scaleX(${them / top})` }} />
          </div>
        )}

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
            <p
              key={asked}
              className={`sprint__problem prac__problem num ${item.text.length > 24 || item.study ? 'is-long' : ''} ${item.study ? 'is-ask' : ''}`}
            >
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
              <form className="prac__form" onSubmit={submit}>
                <input
                  ref={input}
                  className="sprint__input num"
                  inputMode={item.within || item.tol !== undefined || item.answer < 0 || !Number.isInteger(item.answer) ? 'text' : 'decimal'}
                  autoComplete="off"
                  aria-label="Your answer"
                  value={value}
                  onChange={(e) =>
                    setValue(item.within ? e.target.value.replace(/[^\d.,a-zA-Z -]/g, '') : e.target.value.replace(/,/g, '.').replace(/[^\d./-]/g, ''))
                  }
                />
                <button className="btn btn--skill">Enter</button>
              </form>
            )}
            {course.entryHint && !item.options && !item.choices && <p className="fine">{course.entryHint}</p>}
          </div>
        )}

        {phase === 'run' && (
          <button type="button" className="link arena__resign" onClick={() => finish('resigned')}>
            <Flag size={14} /> Resign ({signed(at.loss)})
          </button>
        )}

        {phase === 'done' && (
          <div className="sprint__done">
            <p className="sprint__score">
              {end === 'resigned' ? 'You resigned.' : won ? 'You win.' : drawn ? 'Draw.' : `${bot.name} wins.`}
              {end === 'time' && <span className="race__final num">{`${me}–${them}`}</span>}
            </p>
            {change && <RatingChange change={change} />}
            <div className="arena__again">
              {won && next && (
                <button className="btn btn--skill" onClick={next.go}>
                  Next: {next.title} <ArrowRight size={16} />
                </button>
              )}
              <button className={`btn ${won ? 'btn--ghost' : 'btn--skill'}`} onClick={start}>
                <RotateCcw size={16} /> Rematch
              </button>
              <button className="btn btn--ghost" onClick={onExit}>
                Back to the path
              </button>
            </div>
            <MissReview misses={misses} />
          </div>
        )}
      </div>
    </div>
  )
}
