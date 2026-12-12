import { useState, type CSSProperties, type ReactNode } from 'react'
import { ArrowLeft, BarChart3, BookOpen, Check, Lock, Map, RotateCcw, Timer } from 'lucide-react'
import {
  LESSON_SIZE,
  TEST_PASS,
  TEST_SIZE,
  currentLesson,
  lessonDone,
  lessonState,
  methodsIn,
  passedCount,
  zoneCleared,
  zoneInfo,
  zoneItem,
  zoneKey,
  zoneOpen,
  type Course,
  type Method,
  type Zone,
} from '../lib/course'
import { eloZ, percentile } from '../lib/stats'
import { eloDelta, store, useStore } from '../lib/store'
import BellCurve from './BellCurve'
import MyDragon from './MyDragon'
import Lesson from './Lesson'
import MethodCard from './MethodCard'
import Practice, { type PracticeResult } from './Practice'
import { arrowNav } from '../lib/keys'
import { setQuery, tabFromUrl } from '../lib/url'

type Tab = 'path' | 'methods' | 'train' | 'records'
type Open = { kind: 'lesson'; method: Method; startAt?: 'practice' } | { kind: 'test'; zone: Zone } | null

const TABS: { id: Tab; name: string; icon: typeof Map }[] = [
  { id: 'path', name: 'Path', icon: Map },
  { id: 'methods', name: 'Methods', icon: BookOpen },
  { id: 'train', name: 'Training', icon: Timer },
  { id: 'records', name: 'Records', icon: BarChart3 },
]

/** how far each node of the winding path sits from the left edge, in steps */
const BEND = [0, 1, 2, 3, 2, 1]

/* ------------------------------- zone test-out ------------------------------- */

function ZoneTest({ course, zone, onExit }: { course: Course; zone: Zone; onExit: () => void }) {
  const z = zoneInfo(course, zone)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<(PracticeResult & { delta: number }) | null>(null)

  function finish(r: PracticeResult) {
    const cur = store.get()
    const passed = r.correct >= TEST_PASS
    const delta = eloDelta(cur.elo[course.skill], z.rating, r.correct / TEST_SIZE)
    const key = zoneKey(course, zone)
    store.record(
      course.skill,
      delta,
      { kind: 'test', label: `${z.name} zone test · ${r.correct}/${TEST_SIZE}` },
      passed && !cur.zoneTests.includes(key) ? { zoneTests: [...cur.zoneTests, key] } : {},
    )
    setResult({ ...r, delta })
  }

  const passed = result && result.correct >= TEST_PASS
  return (
    <div className="page page--narrow">
      <button className="link" onClick={onExit}>
        <ArrowLeft size={15} /> Back to the path
      </button>
      <div className="card card--play lesson">
        <div className="pz__head">
          <span className="tag">{z.name} zone</span>
          <span className="tag tag--coral">Test out</span>
        </div>
        <h2 className="lesson__title">Skip the {z.name.toLowerCase()} zone</h2>
        {!result ? (
          <>
            <p className="muted">
              {TEST_SIZE} mixed questions from this zone, no hints, one try each. Get {TEST_PASS} right and every lesson here
              opens, along with the next zone.
            </p>
            <Practice key={run} make={() => zoneItem(course, zone)} count={TEST_SIZE} onMiss="skip" hint={course.entryHint} onDone={finish} />
          </>
        ) : (
          <div className="sprint__done">
            <p className="sprint__score">
              <b className="num">
                {result.correct}/{TEST_SIZE}
              </b>
              {passed ? 'zone cleared' : 'not yet'}
            </p>
            <p className="muted">
              {passed ? `Done in ${result.seconds}s. The next zone is open.` : `You need ${TEST_PASS}. The lessons in this zone teach each method.`}
            </p>
            <p className={`delta ${result.delta >= 0 ? 'delta--up' : 'delta--down'}`}>
              Rating <b className="num">{result.delta >= 0 ? `+${result.delta}` : result.delta}</b>
            </p>
            <div className="arena__again">
              <button className="btn btn--coral" onClick={onExit}>
                Back to the path
              </button>
              {!passed && (
                <button
                  className="btn btn--ghost"
                  onClick={() => {
                    setResult(null)
                    setRun(run + 1)
                  }}
                >
                  <RotateCcw size={16} /> Try again
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/* ------------------------------- page ------------------------------- */

interface Props {
  course: Course
  title: string
  /** the Training tab, which differs per skill */
  training: ReactNode
  /** a full-screen activity started from the Training tab; replaces the page while set */
  overlay?: ReactNode
  /** shown above the tabs, e.g. a switch between two courses of one skill */
  switcher?: ReactNode
  /** extra tiles for the Records tab */
  stats?: { value: ReactNode; label: string }[]
}

/** A skill taught as a course: Path, Methods, Training and Records tabs over one set of lessons. */
export default function CoursePage({ course, title, training, overlay, switcher, stats = [] }: Props) {
  const s = useStore()
  const [tab, setTab] = useState<Tab>(tabFromUrl)
  function pickTab(t: Tab) {
    setTab(t)
    setQuery({ tab: t === 'path' ? null : t })
  }
  const [open, setOpen] = useState<Open>(null)
  const [picked, setPicked] = useState<Method>(course.methods[0])

  if (overlay) return <>{overlay}</>
  if (open?.kind === 'lesson')
    return (
      <Lesson
        key={open.method.id}
        course={course}
        method={open.method}
        startAt={open.startAt}
        onExit={() => setOpen(null)}
        onOpen={(m) => setOpen({ kind: 'lesson', method: m })}
      />
    )
  if (open?.kind === 'test') return <ZoneTest course={course} zone={open.zone} onExit={() => setOpen(null)} />

  const rating = s.elo[course.skill]
  const current = currentLesson(course, s)
  const passed = passedCount(course, s)
  const tried = course.methods.filter((m) => s.lessons[m.id])

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <p className="eyebrow">{title}</p>
          <h1>
            Rating <span className="coral num">{rating}</span>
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

      {tab === 'path' &&
        course.zones.map((z, zi) => {
          const list = methodsIn(course, z.id)
          const cleared = zoneCleared(course, z.id, s)
          return (
            <section key={z.id} className={`zone ${zoneOpen(course, z.id, s) ? '' : 'is-locked'}`}>
              <header className="card zone__head">
                <div>
                  <span className="tag tag--coral">
                    Zone {zi + 1} · <span className="num">{z.rating}</span>
                  </span>
                  <h3>{z.name}</h3>
                  <p className="muted">{z.blurb}</p>
                </div>
                <div className="zone__side">
                  <span className="chip">
                    <b className="num">
                      {list.filter((m) => lessonDone(m.id, s)).length}/{list.length}
                    </b>
                  </span>
                  {cleared ? (
                    <span className="tag tag--coral">
                      <Check size={12} /> Cleared
                    </span>
                  ) : zoneOpen(course, z.id, s) ? (
                    <button className="btn btn--ghost btn--sm" onClick={() => setOpen({ kind: 'test', zone: z.id })}>
                      Test out
                    </button>
                  ) : (
                    <span className="tag">
                      <Lock size={12} /> Clear {course.zones[zi - 1].name} first
                    </span>
                  )}
                </div>
              </header>

              <ol className="trail">
                {list.map((m, i) => {
                  const st = lessonState(course, m, s)
                  const here = current?.id === m.id
                  return (
                    <li key={m.id} style={{ '--bend': BEND[i % BEND.length] } as CSSProperties}>
                      <button className={`node is-${st} ${here ? 'is-here' : ''}`} disabled={st === 'locked'} onClick={() => setOpen({ kind: 'lesson', method: m })}>
                        <span className="node__dot num">{st === 'done' ? <Check size={24} /> : st === 'locked' ? <Lock size={20} /> : i + 1}</span>
                        <span className="node__label">
                          <b>{m.title}</b>
                          <small>
                            {st === 'done' ? `Best ${s.lessons[m.id].best}/${LESSON_SIZE}` : st === 'locked' ? 'Pass the lesson before it' : `Lesson · ${LESSON_SIZE} questions`}
                          </small>
                        </span>
                      </button>
                      {here && <MyDragon size={70} className="trail__dragon" />}
                    </li>
                  )
                })}
              </ol>
            </section>
          )
        })}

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
              <span className="tag">{zoneInfo(course, picked.zone).name}</span>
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
                Ahead of <b className="coral num">{percentile(eloZ(rating))}%</b> of players on a modelled curve, not a real one yet. It becomes
                the real distribution once there are real players.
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
            {tried.length === 0 && <p className="fine">Nothing yet. Pass a lesson on the path and it shows up here.</p>}
          </div>
        </>
      )}
    </div>
  )
}
