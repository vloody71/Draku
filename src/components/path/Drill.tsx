import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, ChevronsDown, RotateCcw } from 'lucide-react'
import { TEST_PASS, TEST_SIZE, methodsIn, zoneInfo, zoneKey, type Course, type Method, type Zone } from '../../lib/course'
import {
  JUMP_PASS,
  JUMP_SIZE,
  NODE_PASS,
  PRACTICE_SIZE,
  SPEED_SIZE,
  clock,
  jumpCleared,
  jumpId,
  jumpMethods,
  jumpSkips,
  mixLevel,
  parFor,
  speedLimit,
  unpassedIn,
  type SpecialNode,
} from '../../lib/path'
import { deck } from '../../lib/prep'
import type { Activity, Change } from '../../lib/rating'
import { useScrollTop } from '../../lib/scroll'
import { store, type HistoryItem, type State } from '../../lib/store'
import MissReview from '../MissReview'
import MyDragon from '../MyDragon'
import Practice, { type PracticeResult } from '../Practice'
import { KIND_ICON, type Icon } from './icons'
import { NodeDot } from './PathNode'
import RatingChange from './RatingChange'

type Kind = 'practice' | 'speed' | 'checkpoint' | 'jump'

/** everything one run needs, fixed when the screen opens so a passed jump does not change its own test */
interface Spec {
  kind: Kind
  /** where its progress is saved */
  id: string
  zone: Zone
  title: string
  tag: string
  icon: Icon
  about: ReactNode
  methods: Method[]
  count: number
  pass: number
  /** time limit, speed drills only */
  limit?: number
  par: number
  level: number
  /** zones a pass clears */
  clears: Zone[]
}

const names = (c: Course, zs: Zone[]) => {
  const list = zs.map((z) => zoneInfo(c, z).name.toLowerCase())
  return list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`
}

function specFor(c: Course, s: State, node?: SpecialNode, jumpTo?: Zone): Spec {
  if (jumpTo) {
    const skips = jumpSkips(c, jumpTo, s)
    const methods = jumpMethods(c, skips)
    const last = skips[skips.length - 1] ?? jumpTo
    const target = zoneInfo(c, jumpTo).name
    return {
      kind: 'jump',
      id: jumpId(c, jumpTo),
      zone: jumpTo,
      title: `Jump to ${target}`,
      tag: 'Jump test',
      icon: ChevronsDown,
      about: (
        <>
          {JUMP_SIZE} mixed questions from the {names(c, skips)} {skips.length === 1 ? 'zone' : 'zones'}, one try each, no hints. Get {JUMP_PASS} right and{' '}
          {skips.length === 1 ? 'that zone counts' : 'those zones count'} as cleared, so {target} opens. Fall short and nothing changes except your rating.
        </>
      ),
      methods,
      count: JUMP_SIZE,
      pass: JUMP_PASS,
      par: parFor(c, last, JUMP_SIZE),
      level: mixLevel(c, methods),
      clears: skips,
    }
  }
  const n = node!
  const z = zoneInfo(c, n.zone)
  const base = { id: n.id, zone: n.zone, level: z.rating, methods: n.methods, icon: KIND_ICON[n.kind], clears: [] as Zone[] }
  switch (n.kind) {
    case 'practice':
      return {
        ...base,
        kind: 'practice',
        title: 'Practice',
        tag: `${z.name} · practice`,
        about: (
          <>
            {PRACTICE_SIZE} questions mixed from {n.methods.map((m) => m.title).join(', ')}. After a miss you can try again, ask Alden or open the steps. Each
            help takes a little off the rating you get.
          </>
        ),
        count: PRACTICE_SIZE,
        pass: Math.ceil(NODE_PASS * PRACTICE_SIZE),
        par: parFor(c, n.zone, PRACTICE_SIZE, true),
      }
    case 'speed': {
      const par = parFor(c, n.zone, SPEED_SIZE)
      return {
        ...base,
        kind: 'speed',
        title: 'Speed drill',
        tag: `${z.name} · speed drill`,
        about: (
          <>
            {SPEED_SIZE} questions from this zone, one try each. Par is <b className="num">{clock(par)}</b>, the pace of a steady player at this level, and the
            clock stops you at <b className="num">{clock(speedLimit(c, n.zone))}</b>. Beating par adds a little to the rating.
          </>
        ),
        count: SPEED_SIZE,
        pass: Math.ceil(NODE_PASS * SPEED_SIZE),
        limit: speedLimit(c, n.zone),
        par,
      }
    }
    default:
      return {
        ...base,
        kind: 'checkpoint',
        title: `${z.name} checkpoint`,
        tag: `${z.name} · checkpoint`,
        methods: methodsIn(c, n.zone),
        about: (
          <>
            {TEST_SIZE} mixed questions from the whole zone, one try each, no hints. Get {TEST_PASS} right to clear it, which opens every lesson here and the
            next zone. You can take it before you have done the lessons.
          </>
        ),
        count: TEST_SIZE,
        pass: TEST_PASS,
        par: parFor(c, n.zone, TEST_SIZE),
        clears: [n.zone],
      }
  }
}

const ACTIVITY: Record<Kind, Activity> = { practice: 'practice', speed: 'speed', checkpoint: 'checkpoint', jump: 'jump' }
const HISTORY: Record<Kind, HistoryItem['kind']> = { practice: 'lesson', speed: 'sprint', checkpoint: 'test', jump: 'test' }

interface Props {
  course: Course
  /** a practice, speed drill or checkpoint node */
  node?: SpecialNode
  /** or a jump test into this zone */
  jumpTo?: Zone
  onExit: () => void
  /** the next stop on the path, offered after a pass */
  next?: { title: string; go: () => void } | null
}

type Result = PracticeResult & { change: Change }

/** practice, speed drill, checkpoint or jump test, the question sets on the path that aren't lessons */
export default function Drill({ course, node, jumpTo, onExit, next }: Props) {
  const [spec] = useState(() => specFor(course, store.get(), node, jumpTo))
  const [stage, setStage] = useState<'intro' | 'run' | 'done'>('intro')
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  // a fresh shuffle each run, so every method comes up before any comes up twice
  const [make, setMake] = useState(() => deck(spec.methods))
  useScrollTop(stage)

  function start() {
    setMake(() => deck(spec.methods))
    setRun(run + 1)
    setResult(null)
    setStage('run')
  }

  function finish(r: PracticeResult) {
    const cur = store.get()
    const passed = r.correct >= spec.pass
    let patch: Partial<State> = store.nodePatch(spec.id, r.correct / spec.count)
    let unlocks = 0
    if (passed && spec.clears.length) {
      unlocks = unpassedIn(course, spec.clears, cur)
      patch = {
        ...patch,
        zoneTests:
          spec.kind === 'jump' ? jumpCleared(course, spec.clears, cur) : [...new Set([...cur.zoneTests, ...spec.clears.map((z) => zoneKey(course, z))])],
      }
    }
    const change = store.rate(
      course.skill,
      {
        activity: ACTIVITY[spec.kind],
        level: spec.level,
        score: r.correct / spec.count,
        questions: spec.count,
        seconds: r.seconds,
        par: spec.par,
        helps: r.helps ?? 0,
        unlocks,
        repeats: cur.nodes[spec.id]?.runs ?? 0,
      },
      { kind: HISTORY[spec.kind], label: `${spec.title} · ${r.correct}/${spec.count}` },
      patch,
      null,
      r.correct + r.wrong > 0,
    )
    setResult({ ...r, change })
    setStage('done')
  }

  const passed = !!result && result.correct >= spec.pass
  const shape = spec.kind === 'jump' ? 'checkpoint' : spec.kind

  return (
    <div className={`page page--narrow cpage sk-${course.skill}`}>
      <button className="link" onClick={onExit}>
        <ArrowLeft size={15} /> Back to the path
      </button>
      <div className="card card--play lesson">
        <div className="pz__head">
          <span className="tag tag--skill">{spec.tag}</span>
          <span className="tag num">{spec.level}</span>
        </div>

        {stage === 'intro' && (
          <div className="drill__intro">
            <span className={`pnode pnode--${shape} is-open drill__badge`} aria-hidden="true">
              <NodeDot shape={shape} state="open" icon={spec.icon} />
            </span>
            <h2 className="lesson__title">{spec.title}</h2>
            <p className="muted">{spec.about}</p>
            <ul className="drill__facts">
              <li>
                <b className="num">{spec.count}</b> questions
              </li>
              <li>
                <b className="num">{spec.pass}</b> to pass
              </li>
              <li>
                par <b className="num">{clock(spec.par)}</b>
              </li>
            </ul>
            <button className="btn btn--skill" onClick={start}>
              Start
            </button>
          </div>
        )}

        {stage === 'run' && (
          <>
            <h2 className="lesson__title">{spec.title}</h2>
            {spec.limit && <p className="fine">Par {clock(spec.par)}. The clock above is your limit.</p>}
            <Practice
              key={run}
              make={make}
              count={spec.count}
              seconds={spec.limit}
              onMiss={spec.kind === 'practice' ? 'explain' : 'skip'}
              hint={course.entryHint}
              onDone={finish}
            />
          </>
        )}

        {stage === 'done' && result && (
          <div className="sprint__done">
            <MyDragon size={90} cheer={passed} sad={!passed} />
            <p className="sprint__score">
              <b className="num">
                {result.correct}/{spec.count}
              </b>
              {spec.kind === 'practice' ? 'right first time' : 'right'}
            </p>
            <p className="muted">{verdict(course, spec, result, passed)}</p>
            <p className="fine num">
              Time {clock(result.seconds)} · par {clock(spec.par)}
            </p>
            <RatingChange change={result.change} />
            <div className="arena__again">
              {passed && next && (
                <button className="btn btn--skill" onClick={next.go}>
                  Next: {next.title} <ArrowRight size={16} />
                </button>
              )}
              {/* a jump that worked has nothing left to skip */}
              {!(passed && spec.kind === 'jump') && (
                <button className={`btn ${passed ? 'btn--ghost' : 'btn--skill'}`} onClick={start}>
                  <RotateCcw size={16} /> {passed ? 'Go again' : 'Try again'}
                </button>
              )}
              <button className="btn btn--ghost" onClick={onExit}>
                Back to the path
              </button>
            </div>
            {spec.kind !== 'practice' && <MissReview misses={result.misses} />}
          </div>
        )}
      </div>
    </div>
  )
}

function verdict(c: Course, spec: Spec, r: PracticeResult, passed: boolean) {
  const short = `You need ${spec.pass}.`
  switch (spec.kind) {
    case 'practice':
      return passed ? 'Practice done.' : `${short} Go over the lessons above it, then try again.`
    case 'speed':
      if (!passed) return r.seen < spec.count ? `The clock ran out at question ${r.seen}. ${short}` : short
      return r.seconds <= spec.par ? 'Under par.' : 'Passed, over par. Faster next time adds a little more.'
    case 'checkpoint':
      return passed ? 'Zone cleared. The next zone is open.' : `${short} The lessons in this zone teach each method.`
    case 'jump':
      return passed ? `Skipped ahead. ${zoneInfo(c, spec.zone).name} is open.` : `${short} The zones you tried to skip stay where they were.`
  }
}
