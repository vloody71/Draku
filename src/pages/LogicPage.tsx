import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, BarChart3, BookOpen, CalendarDays, Check, Lock, Map, RotateCcw, Timer } from 'lucide-react'
import BellCurve from '../components/BellCurve'
import MethodCard from '../components/MethodCard'
import PuzzlePlay from '../components/PuzzlePlay'
import PathNode from '../components/path/PathNode'
import RatingChange from '../components/path/RatingChange'
import { PUZZLE_ICON, puzzleKind } from '../components/path/icons'
import { LOGIC_ZONES, TOOLS, currentPuzzle, logicZoneOpen, puzzleItem, puzzleOfTheDay, puzzleState, puzzlesIn, type Tool } from '../lib/logic'
import { addMistake } from '../lib/mistakes'
import { PUZZLES, PUZZLE_TAGS, type Puzzle } from '../lib/puzzles'
import type { Change } from '../lib/rating'
import { toTop } from '../lib/scroll'
import { eloZ, percentile } from '../lib/stats'
import { dayKey, store, useStore } from '../lib/store'
import { arrowNav } from '../lib/keys'
import { setQuery, tabFromUrl } from '../lib/url'

type Tab = 'path' | 'methods' | 'train' | 'records'

const TABS: { id: Tab; name: string; icon: typeof Map }[] = [
  { id: 'path', name: 'Path', icon: Map },
  { id: 'methods', name: 'Methods', icon: BookOpen },
  { id: 'train', name: 'Training', icon: Timer },
  { id: 'records', name: 'Records', icon: BarChart3 },
]

const DAY = 86_400_000

export default function LogicPage() {
  const s = useStore()
  const [tab, setTab] = useState<Tab>(tabFromUrl)
  function pickTab(t: Tab) {
    setTab(t)
    setQuery({ tab: t === 'path' ? null : t })
  }
  const [openId, setOpenId] = useState<string | null>(null)
  /** after an answer: the rating change, or why there was none */
  const [after, setAfter] = useState<{ change: Change } | { unrated: string } | null>(null)
  const [picked, setPicked] = useState<Tool>(TOOLS[0])
  // the local day number, fixed for the visit
  const [today] = useState(() => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000) / DAY))
  // today's puzzle is saved the first time it is shown, so it stays the same once solved
  const saved = s.dailyPuzzle?.day === dayKey() ? PUZZLES.find((p) => p.id === s.dailyPuzzle?.id) : undefined
  const daily = saved ?? puzzleOfTheDay(s, today)
  useEffect(() => {
    store.setDailyPuzzle(daily.id)
  }, [daily.id])
  const puzzle = PUZZLES.find((p) => p.id === openId)

  function open(id: string | null) {
    setOpenId(id)
    setAfter(null)
  }

  // Opening a puzzle starts at the top; coming back puts the puzzle the path points at in view.
  const opened = useRef(false)
  useLayoutEffect(() => {
    if (openId) {
      opened.current = true
      toTop()
      return
    }
    if (!opened.current) return
    opened.current = false
    const here = document.querySelector('.pnode.is-here')
    if (here) here.scrollIntoView({ block: 'center', behavior: 'instant' })
    else toTop()
  }, [openId])

  /**
   * The first try at a puzzle is rated. Solving one you missed is rated too, at the lower rate for a repeat, since the
   * answer has been seen. A second miss, or any replay of a solved puzzle, is not rated. The puzzle of the day pays its
   * daily bonus on the first rated try that day.
   */
  function result(correct: boolean, picked?: number) {
    if (!puzzle) return
    const isDaily = puzzle.id === daily.id
    // a wrong option joins the same review as every other mistake; the playable labs have no option to record
    if (!correct && picked !== undefined) addMistake({ item: puzzleItem(puzzle), given: picked })
    const cur = store.get()
    const first = !cur.attempted.includes(puzzle.id)
    if (cur.solved.includes(puzzle.id) || (!first && !correct)) {
      if (isDaily) store.markDaily('logic')
      setAfter({ unrated: cur.solved.includes(puzzle.id) ? 'Not rated: you have solved this one before.' : 'Not rated: a second miss on the same puzzle costs nothing.' })
      return
    }
    const change = store.rate(
      'logic',
      { activity: 'puzzle', level: puzzle.rating, score: correct ? 1 : 0, questions: 1, repeats: first ? 0 : 1 },
      { kind: 'logic', label: `${puzzle.title} · ${correct ? 'solved' : 'missed'}${first ? '' : ' on a second go'}` },
      {
        attempted: first ? [...cur.attempted, puzzle.id] : cur.attempted,
        solved: correct ? [...cur.solved, puzzle.id] : cur.solved,
      },
      isDaily ? 'logic' : undefined,
    )
    setAfter({ change })
  }

  if (puzzle) {
    const next = currentPuzzle(s)
    return (
      <div className="page page--narrow cpage sk-logic">
        <button className="link" onClick={() => open(null)}>
          <ArrowLeft size={15} /> Back to the path
        </button>
        <div className="card card--play">
          <PuzzlePlay
            key={puzzle.id}
            puzzle={puzzle}
            onResult={result}
            footer={
              after && (
                <>
                  {'change' in after ? <RatingChange change={after.change} /> : <p className="fine">{after.unrated}</p>}
                  {next && next.id !== puzzle.id && (
                    <button className="btn btn--skill btn--block" onClick={() => open(next.id)}>
                      Next: {next.title} <ArrowRight size={16} />
                    </button>
                  )}
                </>
              )
            }
          />
        </div>
      </div>
    )
  }

  const rating = s.elo.logic
  const current = currentPuzzle(s)
  const missed = PUZZLES.filter((p) => puzzleState(p, s) === 'missed')
  const firstTry = s.attempted.length ? Math.round((s.attempted.filter((id) => s.solved.includes(id)).length / s.attempted.length) * 100) : null

  const label = (p: Puzzle, st: ReturnType<typeof puzzleState>) =>
    st === 'done'
      ? 'Solved · replay any time'
      : st === 'missed'
        ? 'Missed · solve it for a smaller gain'
        : st === 'locked'
          ? 'Try the puzzle before it'
          : `${puzzleKind(p) === 'Lab' ? 'Playable lab' : puzzleKind(p)} · ${p.rating}`

  return (
    <div className="page cpage sk-logic">
      <header className="page__head">
        <div>
          <p className="eyebrow">Logic</p>
          <h1>
            Rating <span className="sc num">{rating}</span>
          </h1>
        </div>
        <span className="chip">
          Solved{' '}
          <b className="num">
            {s.solved.length}/{PUZZLES.length}
          </b>
        </span>
      </header>

      <div className="tabs tabs--page" role="tablist" onKeyDown={arrowNav}>
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'is-on' : ''} onClick={() => pickTab(t.id)}>
            <t.icon size={15} /> {t.name}
          </button>
        ))}
      </div>

      {tab === 'path' &&
        LOGIC_ZONES.map((z, zi) => {
          const list = puzzlesIn(z.id)
          const solved = list.filter((p) => s.solved.includes(p.id)).length
          return (
            <section key={z.id} className={`zone ${logicZoneOpen(z.id, s) ? '' : 'is-locked'}`}>
              <header className="card zone__head">
                <div>
                  <span className="tag tag--skill">
                    Zone {zi + 1} ·{' '}
                    <span className="num">
                      {list[0].rating}–{list[list.length - 1].rating}
                    </span>
                  </span>
                  <h3>{z.name}</h3>
                  <p className="muted">{z.blurb}</p>
                </div>
                <div className="zone__side">
                  <span className="chip">
                    <b className="num">
                      {solved}/{list.length}
                    </b>
                  </span>
                  {solved === list.length && (
                    <span className="tag tag--skill">
                      <Check size={12} /> Cleared
                    </span>
                  )}
                </div>
              </header>

              <ol className="trail">
                {list.map((p, i) => {
                  const st = puzzleState(p, s)
                  return (
                    <PathNode
                      key={p.id}
                      shape="puzzle"
                      state={st}
                      here={current?.id === p.id}
                      icon={PUZZLE_ICON[puzzleKind(p)]}
                      title={p.title}
                      sub={label(p, st)}
                      index={i}
                      onOpen={() => open(p.id)}
                    />
                  )
                })}
              </ol>
            </section>
          )
        })}

      {tab === 'methods' && (
        <div className="cols cols--lib">
          <div className="lib">
            <div className="lib__zone">
              <p className="eyebrow">Thinking tools</p>
              {TOOLS.map((t) => (
                <button key={t.id} className={`lib__item ${picked.id === t.id ? 'is-on' : ''}`} onClick={() => setPicked(t)}>
                  <b>{t.title}</b>
                </button>
              ))}
            </div>
          </div>
          <div className="card card--play lesson">
            <div className="pz__head">
              <span className="tag">Thinking tool</span>
            </div>
            <h2 className="lesson__title">{picked.title}</h2>
            <MethodCard key={picked.id} method={picked} />
            <div className="stack">
              <p className="eyebrow">Puzzles that reward it</p>
              <div className="filters">
                {PUZZLES.filter((p) => picked.puzzles.includes(p.id)).map((p) => {
                  const st = puzzleState(p, s)
                  return (
                    <button key={p.id} className="filter" disabled={st === 'locked'} onClick={() => open(p.id)}>
                      {st === 'locked' ? <Lock size={13} /> : st === 'done' ? <Check size={13} /> : null}
                      {p.title}
                      <b className="num">{p.rating}</b>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'train' && (
        <div className="cols">
          <div className="card tile">
            <CalendarDays size={22} className="sc" />
            <h3>Puzzle of the day</h3>
            <p className="muted">
              Today: <b>{daily.title}</b>, rated <span className="num">{daily.rating}</span>.{' '}
              {s.solved.includes(daily.id) ? 'Solved. A new one comes tomorrow.' : 'Your first rated try today adds a small daily bonus.'}
            </p>
            <button className="btn btn--skill" onClick={() => open(daily.id)}>
              {s.solved.includes(daily.id) ? 'Replay it' : 'Solve it'}
            </button>
          </div>
          <div className="card tile">
            <RotateCcw size={22} className="sc" />
            <h3>Second look</h3>
            <p className="muted">
              {missed.length
                ? 'Puzzles you missed the first time. Solving one now still earns rating, less than a first-try solve, and a second miss costs nothing.'
                : 'Nothing here. Puzzles you miss on the first try wait here for another go.'}
            </p>
            <div className="filters">
              {missed.map((p) => (
                <button key={p.id} className="filter" onClick={() => open(p.id)}>
                  {p.title}
                  <b className="num">{p.rating}</b>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'records' && (
        <>
          <div className="cols">
            <div className="card">
              <h3>Where your rating sits</h3>
              <BellCurve z={eloZ(rating)} />
              <p className="muted">
                Ahead of <b className="sc num">{percentile(eloZ(rating))}%</b> of players on a modelled curve. There are no real players to
                compare with yet.
              </p>
            </div>
            <div className="statgrid">
              {[
                { value: rating, label: 'rating' },
                { value: `${s.solved.length}/${PUZZLES.length}`, label: 'puzzles solved' },
                { value: firstTry === null ? '—' : `${firstTry}%`, label: 'solved of those tried' },
                { value: `${LOGIC_ZONES.filter((z) => puzzlesIn(z.id).every((p) => s.solved.includes(p.id))).length}/${LOGIC_ZONES.length}`, label: 'zones cleared' },
              ].map((x) => (
                <div key={x.label} className="card stat">
                  <b className="num">{x.value}</b>
                  <small>{x.label}</small>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3>By type</h3>
            <p className="muted">How many puzzles of each kind you have solved.</p>
            <ul className="mlist">
              {PUZZLE_TAGS.map((t) => {
                const all = PUZZLES.filter((p) => p.tag === t)
                const done = all.filter((p) => s.solved.includes(p.id)).length
                return (
                  <li key={t}>
                    <span>
                      <b>{t}</b>
                      <small>
                        {all.length} {all.length === 1 ? 'puzzle' : 'puzzles'}
                      </small>
                    </span>
                    <span className="mlist__bar">
                      <i style={{ width: `${(done / all.length) * 100}%` }} />
                    </span>
                    <b className="num">
                      {done}/{all.length}
                    </b>
                    <span className="num muted" />
                  </li>
                )
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}
