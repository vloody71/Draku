import type { Mood } from '../lib/dragon'

interface Props {
  /** 0 egg, 1 hatchling, 2 drake, 3 wyvern, 4 elder */
  stage: number
  size?: number
  className?: string
  /** play a short hop, e.g. after a correct answer */
  cheer?: boolean
  /** energy level: low droops and dims, bright sparkles. Defaults to calm. */
  mood?: Mood
  /** what to call it for screen readers */
  name?: string
}

/** a small four-point sparkle centred on (x, y) */
const spark = (x: number, y: number, r: number, a = r * 0.28) =>
  `M${x} ${y - r}L${x + a} ${y - a}L${x + r} ${y}L${x + a} ${y + a}L${x} ${y + r}L${x - a} ${y + a}L${x - r} ${y}L${x - a} ${y - a}Z`

const WING = [0, 0.55, 0.85, 1.1, 1.3]
const BODY = [0, 0.72, 0.84, 0.94, 1]

export default function Dragon({ stage, size = 160, className = '', cheer = false, mood = 'calm', name = 'Draku the dragon' }: Props) {
  const s = Math.max(0, Math.min(4, stage))
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`dragon dragon--${mood} ${cheer ? 'dragon--cheer' : ''} ${className}`}
      role="img"
      aria-label={`${s === 0 ? 'Dragon egg' : name}${mood === 'low' ? ', tired' : mood === 'bright' ? ', full of energy' : ''}`}
    >
      <ellipse cx="100" cy="184" rx={s === 0 ? 34 : 30 + s * 6} ry="6" fill="#000" opacity=".35" />
      {s === 0 ? (
        <g className="dragon__egg">
          <path
            d="M100 42c26 0 46 38 46 74 0 30-20 52-46 52s-46-22-46-52c0-36 20-74 46-74z"
            fill="#8f1535"
          />
          <path
            d="M62 112l14-10 10 12 14-12 12 12 12-12 14 10"
            fill="none"
            stroke="#de7c66"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="dragon__crack"
          />
          <circle cx="82" cy="78" r="5" fill="#de7c66" opacity=".55" />
          <circle cx="118" cy="140" r="6" fill="#de7c66" opacity=".4" />
          <circle cx="76" cy="142" r="3" fill="#de7c66" opacity=".5" />
          <circle cx="122" cy="88" r="3" fill="#de7c66" opacity=".5" />
        </g>
      ) : (
        <g transform={`translate(100 182) scale(${BODY[s]}) translate(-100 -182)`}>
          <g className="dragon__float">
            {s === 4 && <circle cx="100" cy="100" r="88" fill="#de7c66" opacity=".1" />}
            {/* wings */}
            <g className="dragon__wing dragon__wing--l" style={{ transformOrigin: '72px 118px' }}>
              <path
                transform={`translate(72 118) scale(${WING[s]}) translate(-72 -118)`}
                d="M72 118C52 96 30 84 8 86c8 8 10 16 8 24 8-4 14-2 18 6 6-4 12-2 16 4 6-2 14-2 22-2z"
                fill="#5a0d20"
                stroke="#de7c66"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </g>
            <g className="dragon__wing dragon__wing--r" style={{ transformOrigin: '128px 118px' }}>
              <path
                transform={`translate(128 118) scale(${WING[s]}) translate(-128 -118)`}
                d="M128 118c20-22 42-34 64-32-8 8-10 16-8 24-8-4-14-2-18 6-6-4-12-2-16 4-6-2-14-2-22-2z"
                fill="#5a0d20"
                stroke="#de7c66"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </g>
            {/* tail */}
            <path
              className="dragon__tail"
              d="M130 156c22 6 38-2 40-18 2 12-2 30-22 36-10 3-20 0-26-6z"
              fill="#8f1535"
            />
            <path d="M170 138l8-10 2 14z" fill="#de7c66" />
            {/* body */}
            <ellipse cx="100" cy="142" rx="38" ry="36" fill="#8f1535" />
            <ellipse cx="100" cy="150" rx="23" ry="24" fill="#f2c4b5" />
            <path d="M82 142h36M80 152h40M84 162h32" stroke="#d9957f" strokeWidth="2" strokeLinecap="round" />
            {/* feet */}
            <ellipse cx="80" cy="178" rx="13" ry="7" fill="#6f1029" />
            <ellipse cx="120" cy="178" rx="13" ry="7" fill="#6f1029" />
            {/* horns */}
            <path
              d={s >= 3 ? 'M74 62L60 26l26 24z' : 'M76 62L68 40l18 12z'}
              fill="#de7c66"
            />
            <path
              d={s >= 3 ? 'M126 62l14-36-26 24z' : 'M124 62l8-22-18 12z'}
              fill="#de7c66"
            />
            {s >= 2 && <path d="M92 50l8-14 8 14z" fill="#de7c66" />}
            {/* head */}
            <path
              d="M100 46c24 0 40 16 40 38 0 20-16 34-40 34s-40-14-40-34c0-22 16-38 40-38z"
              fill="#a3173a"
            />
            <ellipse cx="100" cy="100" rx="24" ry="14" fill="#b92a4c" />
            <circle cx="92" cy="98" r="2.4" fill="#3d0a16" />
            <circle cx="108" cy="98" r="2.4" fill="#3d0a16" />
            <path d={mood === 'low' ? 'M91 110q9-5 18 0' : 'M90 107q10 6 20 0'} fill="none" stroke="#3d0a16" strokeWidth="2.4" strokeLinecap="round" />
            {/* eyes */}
            <g className="dragon__eyes">
              <ellipse cx="82" cy="76" rx="9" ry="11" fill="#fbf5ee" />
              <ellipse cx="118" cy="76" rx="9" ry="11" fill="#fbf5ee" />
              <ellipse cx="84" cy="78" rx="4.5" ry="6" fill="#17141a" />
              <ellipse cx="116" cy="78" rx="4.5" ry="6" fill="#17141a" />
              <circle cx="85.5" cy="75" r="1.8" fill="#fff" />
              <circle cx="117.5" cy="75" r="1.8" fill="#fff" />
              {mood === 'low' && (
                <>
                  {/* heavy eyelids */}
                  <path d="M72 79a10 14 0 0 1 20 0z" fill="#a3173a" />
                  <path d="M108 79a10 14 0 0 1 20 0z" fill="#a3173a" />
                </>
              )}
            </g>
            {s === 4 && (
              <path
                d="M78 44l6-16 8 10 8-14 8 14 8-10 6 16z"
                fill="#e99a87"
                stroke="#b85c48"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            )}
            {s >= 3 && (
              <path
                className="dragon__flame"
                d="M124 104c10-2 18 2 22 8-6 0-8 3-9 7-3-3-7-4-11-3z"
                fill="#e99a87"
              />
            )}
          </g>
        </g>
      )}
      {mood === 'bright' && (
        <g className="dragon__sparks" fill="#e99a87">
          <path d={spark(34, 58, 9)} />
          <path d={spark(170, 46, 7)} />
          <path d={spark(160, 150, 6)} />
        </g>
      )}
    </svg>
  )
}
