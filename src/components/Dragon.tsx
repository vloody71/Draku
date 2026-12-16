import type { Mood } from '../lib/dragon'

interface Props {
  /** 0 egg, 1 hatchling, 2 drake, 3 wyvern, 4 elder */
  stage: number
  size?: number
  className?: string
  /** play a short hop, e.g. after a correct answer */
  cheer?: boolean
  /** energy level (calm by default), low droops and dims, bright sparkles */
  mood?: Mood
  /** what to call it for screen readers */
  name?: string
}

/** a small four-point sparkle centred on (x, y) */
const spark = (x: number, y: number, r: number, a = r * 0.28) =>
  `M${x} ${y - r}L${x + a} ${y - a}L${x + r} ${y}L${x + a} ${y + a}L${x} ${y + r}L${x - a} ${y + a}L${x - r} ${y}L${x - a} ${y - a}Z`

/* each stage has to read differently at a glance, even at 40px. It gets bigger, the wings grow from nubs to a full span,
   the horns and tail get longer and the elder wears gold. Everything below is drawn in the same 200×200 box */

/** overall size, scaled from the ground line */
const BODY = [0, 0.6, 0.78, 0.9, 1]
/** wing size, and how far each wing is raised (degrees) */
const WING = [0, 0.3, 0.6, 0.98, 1.2]
const LIFT = [0, 0, 4, 12, 16]

const WINE = '#8f1535'
const WINE_DARK = '#5a0d20'
const CORAL = '#de7c66'
const CORAL_LIGHT = '#e99a87'
const GOLD = '#f0b54a'
const GOLD_DARK = '#a8701f'

/** the left wing with its shoulder at (72, 118), the right one is its mirror image */
const WING_PATH = 'M74 120C66 100 52 84 38 72L14 66Q26 78 18 92Q32 96 30 108Q44 108 46 122Q58 120 74 130Z'
const WING_BONES = 'M38 72L18 92M38 72L30 108M38 72L46 122'

const TAIL = [
  '',
  '',
  // drake, short with a small spade
  'M128 156c14 8 26 6 32-4 2 10-4 20-18 23-6 1-11-1-16-6z',
  // wyvern, long and sweeping up
  'M126 152c22 14 44 10 52-12 5 15 1 32-19 38-15 4-27 0-37-10z',
  // elder, longest
  'M124 150c26 18 50 14 58-14 6 20 0 38-22 44-18 4-32-2-42-14z',
]
const TAIL_TIP = [
  '',
  '',
  'M158 150l12-6-4 13z',
  'M176 142l4-18 9 15z',
  'M178 138l3-21 11 16z',
]

function Wings({ s, edge }: { s: number; edge: string }) {
  const wing = (
    <g transform={`translate(72 118) rotate(${LIFT[s]}) scale(${WING[s]}) translate(-72 -118)`}>
      <path d={WING_PATH} fill={WINE_DARK} stroke={edge} strokeWidth={s >= 4 ? 2.4 : 1.6} strokeLinejoin="round" />
      {s >= 3 && <path d={WING_BONES} fill="none" stroke={edge} strokeWidth="1.4" strokeLinecap="round" opacity=".75" />}
    </g>
  )
  return (
    <>
      <g className="dragon__wing dragon__wing--l" style={{ transformOrigin: '72px 118px' }}>
        {wing}
      </g>
      <g className="dragon__wing dragon__wing--r" style={{ transformOrigin: '128px 118px' }}>
        <g transform="matrix(-1 0 0 1 200 0)">{wing}</g>
      </g>
    </>
  )
}

function Horns({ s }: { s: number }) {
  if (s === 1)
    return (
      <>
        <circle cx="80" cy="54" r="5" fill={CORAL} />
        <circle cx="120" cy="54" r="5" fill={CORAL} />
      </>
    )
  if (s === 2)
    return (
      <>
        <path d="M76 62L68 40l18 12z" fill={CORAL} />
        <path d="M124 62l8-22-18 12z" fill={CORAL} />
        <path d="M93 50l7-13 7 13z" fill={CORAL} />
      </>
    )
  if (s === 3)
    return (
      <>
        <path d="M78 60C70 46 64 34 58 18c12 8 22 20 28 34z" fill={CORAL} />
        <path d="M122 60c8-14 14-26 20-42-12 8-22 20-28 34z" fill={CORAL} />
        <path d="M92 50l8-20 8 20z" fill={CORAL} />
        <path d="M80 52l3-13 9 9z" fill={CORAL_LIGHT} />
        <path d="M120 52l-3-13-9 9z" fill={CORAL_LIGHT} />
      </>
    )
  // elder has long curled horns with gold tips and a second pair at the cheeks
  return (
    <>
      <path d="M78 60C64 44 54 28 50 10c16 6 30 22 38 42z" fill={CORAL} />
      <path d="M122 60c14-16 24-32 28-50-16 6-30 22-38 42z" fill={CORAL} />
      <path d="M50 10l9 4-5 8z" fill={GOLD} />
      <path d="M150 10l-9 4 5 8z" fill={GOLD} />
      <path d="M64 92L42 86l20 16z" fill={CORAL} />
      <path d="M136 92l22-6-20 16z" fill={CORAL} />
    </>
  )
}

export default function Dragon({ stage, size = 160, className = '', cheer = false, mood = 'calm', name = 'Draku the dragon' }: Props) {
  const s = Math.max(0, Math.min(4, stage))
  const edge = s === 4 ? GOLD : CORAL
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`dragon dragon--${mood} ${cheer ? 'dragon--cheer' : ''} ${className}`}
      role="img"
      aria-label={`${s === 0 ? 'Dragon egg' : name}${mood === 'low' ? ', tired' : mood === 'bright' ? ', full of energy' : ''}`}
    >
      <ellipse cx="100" cy="184" rx={[34, 28, 40, 50, 62][s]} ry="6" fill="#000" opacity=".35" />
      {s === 0 ? (
        <g className="dragon__egg">
          <path d="M100 42c26 0 46 38 46 74 0 30-20 52-46 52s-46-22-46-52c0-36 20-74 46-74z" fill={WINE} />
          <path
            d="M62 112l14-10 10 12 14-12 12 12 12-12 14 10"
            fill="none"
            stroke={CORAL}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="dragon__crack"
          />
          <circle cx="82" cy="78" r="5" fill={CORAL} opacity=".55" />
          <circle cx="118" cy="140" r="6" fill={CORAL} opacity=".4" />
          <circle cx="76" cy="142" r="3" fill={CORAL} opacity=".5" />
          <circle cx="122" cy="88" r="3" fill={CORAL} opacity=".5" />
        </g>
      ) : (
        <g transform={`translate(100 182) scale(${BODY[s]}) translate(-100 -182)`}>
          <g className="dragon__float">
            {s === 4 && <circle cx="100" cy="98" r="92" fill={CORAL} opacity=".1" />}
            <Wings s={s} edge={edge} />
            {/* tail */}
            {s >= 2 && (
              <g className="dragon__tail">
                <path d={TAIL[s]} fill={WINE} />
                {s === 4 && <path d="M146 166l6-12 6 11zM161 164l7-11 4 12zM173 155l8-9 2 12z" fill={CORAL} />}
                <path d={TAIL_TIP[s]} fill={s === 4 ? GOLD : CORAL} />
              </g>
            )}
            {/* body */}
            <ellipse cx="100" cy="142" rx={s === 4 ? 40 : 38} ry="36" fill={WINE} />
            <ellipse cx="100" cy="150" rx="23" ry="24" fill="#f2c4b5" />
            <path d="M82 142h36M80 152h40M84 162h32" stroke={s === 4 ? '#d9a35a' : '#d9957f'} strokeWidth="2" strokeLinecap="round" />
            {s === 4 && <path d="M100 122l7 8-7 8-7-8z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="1.2" strokeLinejoin="round" />}
            {/* feet */}
            <ellipse cx="80" cy="178" rx="13" ry="7" fill="#6f1029" />
            <ellipse cx="120" cy="178" rx="13" ry="7" fill="#6f1029" />
            {s >= 3 && <path d="M70 182l2-6 3 6zM78 183l2-6 3 6zM118 183l2-6 3 6zM126 182l2-6 3 6z" fill={s === 4 ? GOLD : CORAL_LIGHT} />}
            {/* the hatchling still sits in the bottom half of its shell */}
            {s === 1 && (
              <g>
                <path
                  d="M52 136L62 146L72 134L84 146L96 132L108 146L120 134L132 146L142 134L150 142C152 150 152 156 150 162C146 180 126 190 100 190C74 190 54 180 50 162C48 156 48 148 52 136Z"
                  fill={WINE}
                  stroke={CORAL}
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <circle cx="74" cy="168" r="5" fill={CORAL} opacity=".5" />
                <circle cx="126" cy="160" r="4" fill={CORAL} opacity=".45" />
                <circle cx="106" cy="178" r="3" fill={CORAL} opacity=".5" />
              </g>
            )}
            <Horns s={s} />
            {/* head */}
            <path d="M100 46c24 0 40 16 40 38 0 20-16 34-40 34s-40-14-40-34c0-22 16-38 40-38z" fill="#a3173a" />
            <ellipse cx="100" cy="100" rx="24" ry="14" fill="#b92a4c" />
            <circle cx="92" cy="98" r="2.4" fill="#3d0a16" />
            <circle cx="108" cy="98" r="2.4" fill="#3d0a16" />
            <path d={mood === 'low' ? 'M91 110q9-5 18 0' : 'M90 107q10 6 20 0'} fill="none" stroke="#3d0a16" strokeWidth="2.4" strokeLinecap="round" />
            {s === 4 && (
              <path d="M80 108c-10 1-17 6-21 13M120 108c10 1 17 6 21 13" fill="none" stroke={CORAL_LIGHT} strokeWidth="2.2" strokeLinecap="round" />
            )}
            {/* eyes */}
            <g className="dragon__eyes">
              <ellipse cx="82" cy="76" rx={s === 1 ? 10 : 9} ry={s === 1 ? 12.5 : 11} fill="#fbf5ee" />
              <ellipse cx="118" cy="76" rx={s === 1 ? 10 : 9} ry={s === 1 ? 12.5 : 11} fill="#fbf5ee" />
              <ellipse cx="84" cy="78" rx={s === 1 ? 5.5 : 4.5} ry={s === 1 ? 7 : 6} fill="#17141a" />
              <ellipse cx="116" cy="78" rx={s === 1 ? 5.5 : 4.5} ry={s === 1 ? 7 : 6} fill="#17141a" />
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
            {s >= 3 && <path d="M72 62q10-6 18 0M110 62q8-6 18 0" fill="none" stroke="#6f1029" strokeWidth="2.6" strokeLinecap="round" />}
            {/* a piece of shell still stuck on the hatchling's head */}
            {s === 1 && (
              <path d="M82 52C84 38 116 38 118 52L111 47L105 54L99 46L93 54L87 47Z" fill={WINE} stroke={CORAL} strokeWidth="2.4" strokeLinejoin="round" />
            )}
            {s === 4 && (
              <g>
                <path d="M74 48l4-24 11 11 11-19 11 19 11-11 4 24z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="1.6" strokeLinejoin="round" />
                <path d="M76 48h48" stroke={GOLD_DARK} strokeWidth="1.6" />
                <circle cx="100" cy="38" r="3.6" fill={CORAL} />
                <circle cx="86" cy="41" r="2.4" fill={CORAL} />
                <circle cx="114" cy="41" r="2.4" fill={CORAL} />
              </g>
            )}
            {s >= 3 && (
              <path className="dragon__flame" d="M124 104c10-2 18 2 22 8-6 0-8 3-9 7-3-3-7-4-11-3z" fill={s === 4 ? GOLD : CORAL_LIGHT} />
            )}
          </g>
        </g>
      )}
      {mood === 'bright' && (
        <g className="dragon__sparks" fill={CORAL_LIGHT}>
          <path d={spark(34, 58, 9)} />
          <path d={spark(170, 46, 7)} />
          <path d={spark(160, 150, 6)} />
        </g>
      )}
    </svg>
  )
}
