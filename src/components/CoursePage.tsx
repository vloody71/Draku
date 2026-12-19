import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, BookOpen, Check, Map, Timer } from 'lucide-react'
import { LESSON_SIZE, lessonDone, methodsIn, passedCount, zoneCleared, zoneInfo, type Course, type Method, type Zone } from '../lib/course'
import { buildPath, nodeAfter, nodeState, nodeTitle, type PathNode, type SpecialNode } from '../lib/path'
import { toTop } from '../lib/scroll'
import { eloZ, percentile } from '../lib/stats'
import { useStore } from '../lib/store'
import BellCurve from './BellCurve'
import Lesson from './Lesson'
import MethodCard from './MethodCard'
import BotRace from './path/BotRace'
import Drill from './path/Drill'
import PathView from './path/PathView'
import { arrowNav } from '../lib/keys'
import { setQuery, tabFromUrl } from '../lib/url'

type Tab = 'path' | 'methods' | 'train' | 'records'
type Open = { kind: 'lesson'; method: Method; startAt?: 'practice' } | { kind: 'node'; node: SpecialNode } | { kind: 'jump'; zone: Zone } | null

const TABS: { id: Tab; name: string; icon: typeof Map }[] = [
  { id: 'path', name: 'Path', icon: Map },
  { id: 'methods', name: 'Methods', icon: BookOpen },
  { id: 'train', name: 'Training', icon: Timer },
  { id: 'records', name: 'Records', icon: BarChart3 },
]

/* ------------------------------- page ------------------------------- */

interface Props {
  course: Course
  title: string
  /** the Training tab, which differs per skill */
  training: ReactNode
  /** a full-screen activity started from the Training tab, replaces the page while set */
  overlay?: ReactNode
  /** shown above the tabs, e.g. a switch between two courses of one skill */
  switcher?: ReactNode
  /** extra tiles for the Records tab */
  stats?: { value: ReactNode; label: string }[]
}

/** a skill taught as a course, with Path, Methods, Training and Records tabs over one set of lessons */
export default function CoursePage({ course, title, training, overlay, switcher, stats = [] }: Props) {
  const s = useStore()
  const [tab, setTab] = useState<Tab>(tabFromUrl)
  function pickTab(t: Tab) {
    setTab(t)
    setQuery({ tab: t === 'path' ? null : t })
  }
  // a link can open one lesson directly, ?lesson=<id>
  const [open, setOpen] = useState<Open>(() => {
    const id = new URLSearchParams(window.location.search).get('lesson')
    const method = course.methods.find((m) => m.id === id)
    return method ? { kind: 'lesson', method } : null
  })
  // it opens once, so leaving the lesson and reloading lands on the path
  useEffect(() => setQuery({ lesson: null }), [])
  const [picked, setPicked] = useState<Method>(course.methods[0])
  const nodes = useMemo(() => buildPath(course), [course])

  // opening a lesson or a node starts at the top, coming back puts the node the path points at in view
  const opened = useRef(false)
  useLayoutEffect(() => {
    if (open) {
      opened.current = true
      toTop()
      return
    }
    if (!opened.current) return
    opened.current = false
    const here = document.querySelector('.pnode.is-here')
    if (here) here.scrollIntoView({ block: 'center', behavior: 'instant' })
    else toTop()
  }, [open])

  function openNode(n: PathNode) {
    setOpen(n.kind === 'lesson' ? { kind: 'lesson', method: n.method } : { kind: 'node', node: n })
  }

  /** the stop after this one on the path, if it is open */
  function nextAfter(id: string) {
    const n = nodeAfter(nodes, id)
    return n && nodeState(course, n, s) !== 'locked' ? { title: nodeTitle(course, n), go: () => openNode(n) } : null
  }

  const skin = `sk-${course.skill}`
  if (overlay) return <div className={`cpage ${skin}`}>{overlay}</div>
  if (open?.kind === 'lesson') {
    const id = nodes.find((n) => n.kind === 'lesson' && n.method.id === open.method.id)?.id
    return (
      <Lesson
        key={`${open.method.id}${open.startAt ?? ''}`}
        course={course}
        method={open.method}
        startAt={open.startAt}
        onExit={() => setOpen(null)}
        onOpen={(m) => setOpen({ kind: 'lesson', method: m })}
        next={id ? nextAfter(id) : undefined}
      />
    )
  }
  if (open?.kind === 'node') {
    const props = { course, node: open.node, onExit: () => setOpen(null), next: nextAfter(open.node.id) }
    return open.node.kind === 'bot' ? <BotRace key={open.node.id} {...props} /> : <Drill key={open.node.id} {...props} />
  }
  if (open?.kind === 'jump') {
    // after a passed jump, the way on is the first stop of the zone it opened
    const first = nodes.find((n) => n.zone === open.zone)
    const next = first && nodeState(course, first, s) !== 'locked' ? { title: nodeTitle(course, first), go: () => openNode(first) } : null
    return <Drill key={`jump${open.zone}`} course={course} jumpTo={open.zone} onExit={() => setOpen(null)} next={next} />
  }

  const rating = s.elo[course.skill]
  const passed = passedCount(course, s)
  const tried = course.methods.filter((m) => s.lessons[m.id])

  return (
    <div className={`page cpage ${skin}`}>
      <header className="page__head">
        <div>
          <p className="eyebrow">{title}</p>
          <h1>
            Rating <span className="sc num">{rating}</span>
          </h1>
        </div>
        <span className="chip">
          Lessons{' '}
          <b className="num">
            {passed}/{course.methods.length}
          </b>
        </span>
      </header>

      {switcher}

      <div className="tabs tabs--page" role="tablist" onKeyDown={arrowNav}>
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'is-on' : ''} onClick={() => pickTab(t.id)}>
            <t.icon size={15} /> {t.name}
          </button>
        ))}
      </div>

      {tab === 'path' && <PathView course={course} onOpen={openNode} onJump={(zone) => setOpen({ kind: 'jump', zone })} />}

      {tab === 'methods' && (
        <div className="cols cols--lib">
          <div className="lib">
            {course.zones.map((z) => (
              <div key={z.id} className="lib__zone">
                <p className="eyebrow">{z.name}</p>
                {methodsIn(course, z.id).map((m) => (
                  <button key={m.id} className={`lib__item ${picked.id === m.id ? 'is-on' : ''}`} onClick={() => setPicked(m)}>
                    <b>{m.title}</b>
                    {lessonDone(m.id, s) && <Check size={15} />}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="card card--play lesson">
            <div className="pz__head">
              <span className="tag tag--skill">{zoneInfo(course, picked.zone).name}</span>
              <span className="tag">Method</span>
            </div>
            <h2 className="lesson__title">{picked.title}</h2>
            <MethodCard key={picked.id} method={picked} onPractise={() => setOpen({ kind: 'lesson', method: picked, startAt: 'practice' })} />
          </div>
        </div>
      )}

      {tab === 'train' && training}

      {tab === 'records' && (
        <>
          <div className="cols">
            <div className="card">
              <h3>Where your rating sits</h3>
              <BellCurve z={eloZ(rating)} />
              <p className="muted">
                Ahead of <b className="sc num">{percentile(eloZ(rating))}%</b> of players on a modelled curve. Real players are on the{' '}
                <Link to="/app/ranks">ladder</Link>.
              </p>
            </div>
            <div className="statgrid">
              {[
                { value: rating, label: 'rating' },
                { value: `${passed}/${course.methods.length}`, label: 'lessons passed' },
                { value: `${course.zones.filter((z) => zoneCleared(course, z.id, s)).length}/${course.zones.length}`, label: 'zones cleared' },
                ...stats,
              ].map((x) => (
                <div key={x.label} className="card stat">
                  <b className="num">{x.value}</b>
                  <small>{x.label}</small>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3>Method by method</h3>
            <p className="muted">Best first-try score and fastest passing time for each lesson you have tried.</p>
            <ul className="mlist">
              {tried.map((m) => {
                const st = s.lessons[m.id]
                return (
                  <li key={m.id}>
                    <span>
                      <b>{m.title}</b>
                      <small>
                        {zoneInfo(course, m.zone).name} · {st.runs} {st.runs === 1 ? 'run' : 'runs'}
                      </small>
                    </span>
                    <span className="mlist__bar">
                      <i style={{ width: `${(st.best / LESSON_SIZE) * 100}%` }} />
                    </span>
                    <b className="num">
                      {st.best}/{LESSON_SIZE}
                    </b>
                    <span className="num muted">{st.bestTime === null ? '—' : `${st.bestTime}s`}</span>
                  </li>
                )
              })}
            </ul>
            {tried.length === 0 && <p className="fine">Nothing yet. Finish a lesson on the path and it shows up here.</p>}
          </div>
        </>
      )}
    </div>
  )
}
