import type { CSSProperties } from 'react'
import { Check, Lock, RotateCcw } from 'lucide-react'
import MyDragon from '../MyDragon'
import type { Icon } from './icons'

export type NodeShape = 'lesson' | 'practice' | 'speed' | 'bot' | 'checkpoint' | 'puzzle'
export type NodeLook = 'done' | 'open' | 'locked' | 'missed'

/** Outlines on a 100 × 100 box. Drawn with a thick round-joined stroke, so the corners come out rounded. */
const OUTLINE: Record<NodeShape, string> = {
  // circle
  lesson: 'M5 50a45 45 0 1 0 90 0a45 45 0 1 0-90 0z',
  // rounded square
  practice: 'M30 5H70A25 25 0 0 1 95 30V70A25 25 0 0 1 70 95H30A25 25 0 0 1 5 70V30A25 25 0 0 1 30 5z',
  // diamond
  speed: 'M50 3L97 50L50 97L3 50z',
  // shield
  bot: 'M50 4L93 17V50C93 73 74 89 50 97C26 89 7 73 7 50V17z',
  // medal: a circle with a ring drawn inside it
  checkpoint: 'M5 50a45 45 0 1 0 90 0a45 45 0 1 0-90 0z',
  // hexagon
  puzzle: 'M50 3L94 27V73L50 97L6 73V27z',
}
const RING = 'M17 50a33 33 0 1 0 66 0a33 33 0 1 0-66 0z'

/** The node's shape with its icon and a badge for done, missed or locked. */
export function NodeDot({ shape, state, icon: Glyph }: { shape: NodeShape; state: NodeLook; icon: Icon }) {
  return (
    <span className="pnode__dot">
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
  /** the node the path points at: it pulses and the dragon sits next to it */
  here?: boolean
  icon: Icon
  title: string
  sub: string
  /** position in its zone's trail, for the bend */
  index: number
  onOpen: () => void
}

/** One stop on a winding path. Each kind has its own icon and shape; done, open and locked differ by fill. */
export default function PathNode({ shape, state, here = false, icon, title, sub, index, onOpen }: Props) {
  return (
    <li className="pstep" style={{ '--bend': BEND[index % BEND.length] } as CSSProperties}>
      <button className={`pnode pnode--${shape} is-${state} ${here ? 'is-here' : ''}`} disabled={state === 'locked'} onClick={onOpen}>
        <NodeDot shape={shape} state={state} icon={icon} />
        <span className="node__label">
          <b>{title}</b>
          <small>{sub}</small>
        </span>
      </button>
      {here && <MyDragon size={64} className="trail__dragon" />}
    </li>
  )
}
