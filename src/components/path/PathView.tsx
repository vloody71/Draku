import { useMemo } from 'react'
import { Check, ChevronsDown, Star } from 'lucide-react'
import {
  LESSON_SIZE,
  TEST_PASS,
  TEST_SIZE,
  lessonDone,
  methodsIn,
  starsOf,
  zoneCleared,
  zoneInfo,
  zoneKey,
  zoneOpen,
  type Course,
  type Zone,
} from '../../lib/course'
import {
  PRACTICE_SIZE,
  SPEED_SIZE,
  botFor,
  buildPath,
  clock,
  currentNode,
  nodeState,
  nodeTitle,
  parFor,
  type PathNode as Node,
  type SpecialNode,
} from '../../lib/path'
import { useStore, type State } from '../../lib/store'
import PathNode from './PathNode'
import { KIND_ICON } from './icons'

interface Props {
  course: Course
  onOpen: (node: Node) => void
  onJump: (zone: Zone) => void
}

/** the line under a node's title, says what it is when open, the best result when done and what opens it when locked */
function subline(c: Course, n: Node, s: State): string {
  const st = nodeState(c, n, s)
  if (n.kind === 'lesson') {
    if (st === 'done') return `Best ${s.lessons[n.method.id].best}/${LESSON_SIZE}`
    return st === 'locked' ? 'Pass the lesson before it' : `Lesson · ${LESSON_SIZE} questions`
  }
  const best = s.nodes[n.id]?.best ?? 0
  switch (n.kind) {
    case 'practice':
      if (st === 'done') return `Best ${Math.round(best * PRACTICE_SIZE)}/${PRACTICE_SIZE}`
      return st === 'locked' ? `Pass the ${n.methods.length} lessons before it` : `${PRACTICE_SIZE} mixed questions`
    case 'speed':
      if (st === 'done') return `Best ${Math.round(best * SPEED_SIZE)}/${SPEED_SIZE}`
      return st === 'locked' ? 'Pass the lessons before it' : `${SPEED_SIZE} questions · par ${clock(parFor(c, n.zone, SPEED_SIZE))}`
    case 'bot': {
      const bot = botFor(zoneInfo(c, n.zone).rating)
      if (st === 'done') return 'Won · rematch any time'
      return st === 'locked' ? 'Pass every lesson in this zone' : `Bot match · rated ${bot.elo}`
    }
    case 'checkpoint':
      if (st === 'done') return 'Passed'
      return st === 'locked' ? 'Clear the zone before it' : `${TEST_SIZE} questions · ${TEST_PASS} to pass`
  }
}

/** how far a node has got, 0 to 1, for the ring round it */
function progressOf(c: Course, n: Node, s: State): number {
  if (n.kind === 'lesson') {
    const stat = s.lessons[n.method.id]
    return stat?.bonus ? 1 : (stat?.best ?? 0) / LESSON_SIZE
  }
  if (n.kind === 'checkpoint') return s.zoneTests.includes(zoneKey(c, n.zone)) ? 1 : 0
  return s.nodes[n.id]?.best ?? 0
}

/** a course's path, made of zones of lessons with practice, speed drills, bot matches and a checkpoint between them */
export default function PathView({ course, onOpen, onJump }: Props) {
  const s = useStore()
  const nodes = useMemo(() => buildPath(course), [course])
  const here = currentNode(course, s, nodes)

  return course.zones.map((z, zi) => {
    const list = nodes.filter((n) => n.zone === z.id)
    if (list.length === 0) return null
    const lessons = methodsIn(course, z.id)
    const open = zoneOpen(course, z.id, s)
    const cleared = zoneCleared(course, z.id, s)
    const checkpoint = list.find((n): n is SpecialNode => n.kind === 'checkpoint')
    return (
      <section key={z.id} className={`zone pzone ${open ? '' : 'is-locked'}`} aria-label={`${z.name} zone`}>
        <header className="card zone__head">
          <div>
            <span className="tag tag--skill">
              Zone {zi + 1} · <span className="num">{z.rating}</span>
            </span>
            <h3>{z.name}</h3>
            <p className="muted">{z.blurb}</p>
          </div>
          <div className="zone__side">
            <span className="chip" aria-label="Lessons passed">
              <b className="num">
                {lessons.filter((m) => lessonDone(m.id, s)).length}/{lessons.length}
              </b>
            </span>
            <span className="chip zone__stars" aria-label="Stars earned">
              <Star size={13} strokeWidth={2.4} aria-hidden="true" />
              <b className="num">
                {lessons.reduce((k, m) => k + starsOf(s.lessons[m.id]), 0)}/{lessons.length * 3}
              </b>
            </span>
            {cleared ? (
              <span className="tag tag--skill">
                <Check size={12} /> Cleared
              </span>
            ) : open ? (
              checkpoint && (
                <button className="btn btn--ghost btn--sm" onClick={() => onOpen(checkpoint)}>
                  Test out
                </button>
              )
            ) : (
              <button className="btn btn--skill btn--sm" onClick={() => onJump(z.id)}>
                <ChevronsDown size={16} /> Jump here?
              </button>
            )}
          </div>
        </header>

        <ol className="trail">
          {list.map((n, i) => (
            <PathNode
              key={n.id}
              shape={n.kind}
              state={nodeState(course, n, s)}
              here={here?.id === n.id}
              icon={KIND_ICON[n.kind]}
              title={nodeTitle(course, n)}
              sub={subline(course, n, s)}
              index={i}
              progress={progressOf(course, n, s)}
              stars={n.kind === 'lesson' ? starsOf(s.lessons[n.method.id]) : undefined}
              onOpen={() => onOpen(n)}
            />
          ))}
        </ol>
      </section>
    )
  })
}
