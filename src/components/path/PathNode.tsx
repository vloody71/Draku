import type { CSSProperties } from 'react'
import { Check, Lock, RotateCcw, Star } from 'lucide-react'
import MyDragon from '../MyDragon'
import type { Icon } from './icons'

export type NodeShape = 'lesson' | 'practice' | 'speed' | 'bot' | 'checkpoint' | 'puzzle'
export type NodeLook = 'done' | 'open' | 'locked' | 'missed'

/** outlines on a 100 × 100 box, drawn with a thick round-joined stroke so the corners come out rounded */
const OUTLINE: Record<NodeShape, string> = {
  // circle
  lesson: 'M5 50a45 45 0 1 0 90 0a45 45 0 1 0-90 0z',
  // rounded square
  practice: 'M30 5H70A25 25 0 0 1 95 30V70A25 25 0 0 1 70 95H30A25 25 0 0 1 5 70V30A25 25 0 0 1 30 5z',
  // diamond
  speed: 'M50 3L97 50L50 97L3 50z',
  // shield
  bot: 'M50 4L93 17V50C93 73 74 89 50 97C26 89 7 73 7 50V17z',
  // medal, a circle with a ring drawn inside it
  checkpoint: 'M5 50a45 45 0 1 0 90 0a45 45 0 1 0-90 0z',
  // hexagon
  puzzle: 'M50 3L94 27V73L50 97L6 73V27z',
}
const RING = 'M17 50a33 33 0 1 0 66 0a33 33 0 1 0-66 0z'

/**
 * How far the node has got, drawn as a ring round it that fills clockwise from the top: a lesson's best score out of
 * ten, a drill's best share, a won bot match or a passed checkpoint. It turns gold once the lesson's bonus is won.
 */
function ProgressRing({ value, gold }: { value: number; gold: boolean }) {
  const done = Math.round(Math.max(0, Math.min(1, value)) * 100)
  return (
    <svg className={`pnode__prog ${gold ? 'is-gold' : ''}`} viewBox="0 0 100 100" aria-hidden="true">
      <circle className="pnode__track" cx="50" cy="52" r="46" pathLength={100} />
      {done > 0 && <circle className="pnode__arc" cx="50" cy="52" r="46" pathLength={100} strokeDasharray={`${done} 100`} />}
    </svg>
  )
}

/** the node's shape with its icon and a badge for done, missed or locked */
export function NodeDot({
  shape,
  state,
  icon: Glyph,
  progress,
  gold = false,
}: {
  shape: NodeShape
  state: NodeLook
  icon: Icon
  progress?: number
  gold?: boolean
}) {
  return (
    <span className="pnode__dot">
      {progress !== undefined && <ProgressRing value={progress} gold={gold} />}
      <svg className="pnode__shape" viewBox="0 0 100 100" aria-hidden="true">
        <path className="pnode__edge" d={OUTLINE[shape]} />
        <path className="pnode__fill" d={OUTLINE[shape]} />
        {shape === 'checkpoint' && <path className="pnode__ring" d={RING} />}
      </svg>
      <Glyph size={shape === 'checkpoint' ? 34 : 28} strokeWidth={2.4} aria-hidden="true" />
      {state === 'done' && (
        <span className="pnode__badge">
          <Check size={13} strokeWidth={3.5} aria-hidden="true" />
        </span>
      )}
      {state === 'missed' && (
        <span className="pnode__badge">
          <RotateCcw size={12} strokeWidth={3} aria-hidden="true" />
        </span>
      )}
      {state === 'locked' && (
        <span className="pnode__badge pnode__badge--lock">
          <Lock size={11} strokeWidth={2.6} aria-hidden="true" />
        </span>
      )}
    </span>
  )
}

/** how far each node of the winding trail sits from the left edge, in steps */
const BEND = [0, 1, 2, 3, 2, 1]

interface Props {
  shape: NodeShape
  state: NodeLook
  /** the node the path points at, it pulses and the dragon sits next to it */
  here?: boolean
  icon: Icon
  title: string
  sub: string
  /** position in its zone's trail, for the bend */
  index: number
  /** 0 to 1, how far it has got, left out for a locked node */
  progress?: number
  /** a lesson's stars, 0 to 3 */
  stars?: number
  onOpen: () => void
}

/** three stars under a lesson's title, the third gold */
function Stars({ n }: { n: number }) {
  return (
    <span className="pnode__stars" aria-label={`${n} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} size={13} strokeWidth={2.4} className={i <= n ? (i === 3 ? 'is-gold' : 'is-on') : ''} aria-hidden="true" />
      ))}
    </span>
  )
}

/** one stop on a winding path, each kind has its own icon and shape. Done, open and locked differ by fill */
export default function PathNode({ shape, state, here = false, icon, title, sub, index, progress, stars, onOpen }: Props) {
  return (
    <li className="pstep" style={{ '--bend': BEND[index % BEND.length] } as CSSProperties}>
      <button className={`pnode pnode--${shape} is-${state} ${here ? 'is-here' : ''}`} disabled={state === 'locked'} onClick={onOpen}>
        <NodeDot shape={shape} state={state} icon={icon} progress={state === 'locked' ? undefined : progress} gold={stars === 3} />
        <span className="node__label">
          <b>{title}</b>
          {stars !== undefined && state !== 'locked' && <Stars n={stars} />}
          <small>{sub}</small>
        </span>
      </button>
      {here && <MyDragon size={64} className="trail__dragon" />}
    </li>
  )
}
