import egg from '../assets/dragon/egg.webp'
import hatchling from '../assets/dragon/hatchling.webp'
import drake from '../assets/dragon/drake.webp'
import wyvern from '../assets/dragon/wyvern.webp'
import elder from '../assets/dragon/elder.webp'
import type { Mood } from '../lib/dragon'

interface Props {
  stage: number
  size?: number
  className?: string
  cheer?: boolean
  /** a miss or a lost round, the dragon sinks a little and comes back */
  sad?: boolean
  mood?: Mood
  name?: string
}

// Keep the art on one baseline. Eye positions are in the original sprite coordinates.
const forms = [
  { src: egg, width: 273, height: 268, span: 126, eyes: [] },
  {
    src: hatchling,
    width: 190,
    height: 224,
    span: 138,
    eyes: [
      [108, 81, 14, 17],
      [141, 68, 11, 14],
    ],
  },
  {
    src: drake,
    width: 195,
    height: 247,
    span: 157,
    eyes: [
      [125, 55, 14, 16],
      [154, 45, 10, 12],
    ],
  },
  {
    src: wyvern,
    width: 224,
    height: 279,
    span: 173,
    eyes: [
      [132, 57, 11, 13],
      [157, 52, 8, 9],
    ],
  },
  {
    src: elder,
    width: 317,
    height: 317,
    span: 186,
    eyes: [
      [158, 87, 12, 14],
      [189, 85, 10, 12],
    ],
  },
]

/** fetch every stage once the page is idle, so a change of stage never shows an empty frame */
if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
  const warm = () => forms.forEach((f) => (new Image().src = f.src))
  if ('requestIdleCallback' in window) window.requestIdleCallback(warm)
  else setTimeout(warm, 1500)
}

export default function Dragon({ stage, size = 160, className = '', cheer = false, sad = false, mood = 'calm', name = 'Draku the dragon' }: Props) {
  const id = Math.max(0, Math.min(forms.length - 1, Math.floor(stage)))
  const form = forms[id] ?? forms[0]
  // list rows and other tiny ones stand still, a column of moving dragons is noise
  const still = size <= 48
  const isEgg = form.src === egg
  const span = size <= 64 ? 190 : form.span
  const scale = span / Math.max(form.width, form.height)
  const x = (200 - form.width * scale) / 2
  const y = 186 - form.height * scale
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`dragon dragon--s${id} dragon--${mood} ${still ? 'dragon--still' : ''} ${cheer ? 'dragon--cheer' : ''} ${sad && !cheer ? 'dragon--sad' : ''} ${className}`}
      role="img"
      aria-label={`${isEgg ? 'Dragon egg' : name}${mood === 'low' ? ', tired' : mood === 'bright' ? ', full of energy' : ''}`}
    >
      <ellipse cx="100" cy="188" rx={span * 0.31} ry="5" fill="#000" opacity=".35" />
      <g className="dragon__body">
        <g transform={`translate(${x} ${y}) scale(${scale})`}>
          <image href={form.src} width={form.width} height={form.height} preserveAspectRatio="xMidYMid meet" />
          {form.eyes.map(([cx, cy, rx, ry]) => (
            <g key={cx} transform={`translate(${cx} ${cy}) rotate(-18)`}>
              <g className="dragon__lid">
                <ellipse rx={rx} ry={ry} fill="#8f1535" />
                <path d={`M-${rx - 2} 0 Q0 6 ${rx - 2} 0`} fill="none" stroke="#430e22" strokeWidth="3" strokeLinecap="round" />
              </g>
            </g>
          ))}
        </g>
      </g>
      {mood === 'bright' && (
        <g className="dragon__sparks" fill="#e99a87">
          <path d="M30 38l3 8 7 3-7 3-3 8-3-8-7-3 7-3z" />
          <path d="M178 32l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
          <path d="M18 117l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
        </g>
      )}
    </svg>
  )
}
