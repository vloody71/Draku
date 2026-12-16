import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Pause, Play } from 'lucide-react'
import type { Skill } from '../../lib/store'
import { useInView, useReducedMotion } from './motion'

/**
 * three methods drawn out and played step by step like a short loop of a whiteboard, nothing to click apart from
 * the pause button. With reduced motion every method is shown finished with all of its steps written underneath
 */

interface Scene {
  id: string
  skill: Skill
  label: string
  title: string
  steps: string[]
  draw: (step: number) => ReactNode
}

/** a class that switches on once the scene reaches `from` */
const at = (step: number, from: number) => (step >= from ? 'is-on' : '')

/* ---------- 47 × 6 as a rectangle where 47 wide is 40 + 7, so the area is 240 + 42 ---------- */

function Area({ step }: { step: number }) {
  // 6 px per unit across, so the two parts are 240 and 42 px wide
  const x = 22
  const y = 34
  const h = 84
  return (
    <svg viewBox="0 0 330 180" className="wm__svg">
      <text x={x + 141} y={y - 12} className={`wm__label wm__fade ${step >= 1 ? '' : 'is-on'}`} textAnchor="middle">
        47
      </text>
      <text x={x + 120} y={y - 12} className={`wm__label wm__fade ${at(step, 1)}`} textAnchor="middle">
        40
      </text>
      <text x={x + 261} y={y - 12} className={`wm__label wm__fade ${at(step, 1)}`} textAnchor="middle">
        7
      </text>
      <text x={x - 10} y={y + h / 2 + 6} className="wm__label" textAnchor="middle">
        6
      </text>
      <rect x={x} y={y} width={282} height={h} rx="6" className="wm__box" />
      <rect x={x} y={y} width={240} height={h} rx="6" className={`wm__part wm__fade ${at(step, 2)}`} />
      <rect x={x + 240} y={y} width={42} height={h} rx="6" className={`wm__part wm__part--b wm__fade ${at(step, 3)}`} />
      <line x1={x + 240} y1={y - 4} x2={x + 240} y2={y + h + 4} className={`wm__cut ${at(step, 1)}`} />
      <text x={x + 120} y={y + h / 2 + 4} className={`wm__value wm__pop ${at(step, 2)}`} textAnchor="middle">
        40 × 6 = 240
      </text>
      <text x={x + 261} y={y + h / 2 + 4} className={`wm__value wm__value--sm wm__pop ${at(step, 3)}`} textAnchor="middle">
        42
      </text>
      <text x={x + 141} y={y + h + 44} className={`wm__sum wm__pop ${at(step, 4)}`} textAnchor="middle">
        240 + 42 = <tspan className="wm__hit">282</tspan>
      </text>
    </svg>
  )
}

/* ---------- 15% of 240 as 10% and then half of that ---------- */

function Bars({ step }: { step: number }) {
  // 280 px is the whole 240, so 10% is 28 px and 5% is 14 px
  const x = 22
  const rows = [
    { y: 74, w: 28, text: '10% = 24', from: 1, half: false },
    { y: 110, w: 14, text: '5% = 12', from: 2, half: true },
  ]
  return (
    <svg viewBox="0 0 330 180" className="wm__svg">
      <text x={x} y={22} className="wm__label wm__label--on">
        100% = 240
      </text>
      <rect x={x} y={32} width={280} height={26} rx="5" className="wm__bar wm__bar--whole" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={x + 28 * (i + 1)} y1={36} x2={x + 28 * (i + 1)} y2={54} className={`wm__tick ${at(step, 1)}`} />
      ))}
      <rect x={x} y={32} width={28} height={26} rx="5" className={`wm__bar wm__fade ${at(step, 1)}`} />
      {rows.map((r) => (
        <g key={r.y} className={`wm__pop ${at(step, r.from)}`}>
          <rect x={x} y={r.y} width={r.w} height={24} rx="5" className={`wm__bar ${r.half ? 'wm__bar--half' : ''}`} />
          <text x={x + 44} y={r.y + 18} className="wm__label wm__label--on">
            {r.text}
          </text>
        </g>
      ))}
      <g className={`wm__pop ${at(step, 3)}`}>
        <rect x={x} y={146} width={28} height={24} rx="5" className="wm__bar" />
        <rect x={x + 28} y={146} width={14} height={24} rx="5" className="wm__bar wm__bar--half" />
        <text x={x + 58} y={165} className="wm__sum">
          15% = 24 + 12 = <tspan className="wm__hit">36</tspan>
        </text>
      </g>
    </svg>
  )
}

/* ---------- two dice, the six pairs that make 7 out of 36 ---------- */

const SEVENS = [0, 1, 2, 3, 4, 5].map((r) => ({ r, c: 5 - r }))

function Dice({ step }: { step: number }) {
  const cell = 21
  const gap = 3
  const x0 = 40
  const y0 = 26
  return (
    <svg viewBox="0 0 330 180" className="wm__svg">
      {[1, 2, 3, 4, 5, 6].map((n, i) => (
        <g key={n}>
          <text x={x0 + i * (cell + gap) + cell / 2} y={y0 - 8} className="wm__axis" textAnchor="middle">
            {n}
          </text>
          <text x={x0 - 10} y={y0 + i * (cell + gap) + cell / 2 + 4} className="wm__axis" textAnchor="middle">
            {n}
          </text>
        </g>
      ))}
      {Array.from({ length: 36 }, (_, k) => {
        const r = Math.floor(k / 6)
        const c = k % 6
        const seven = r + c === 5
        const order = SEVENS.findIndex((p) => p.r === r && p.c === c)
        return (
          <rect
            key={k}
            x={x0 + c * (cell + gap)}
            y={y0 + r * (cell + gap)}
            width={cell}
            height={cell}
            rx="4"
            className={`wm__cell ${seven && step >= 1 ? 'is-seven' : ''} ${!seven && step >= 2 ? 'is-dim' : ''}`}
            style={seven ? { transitionDelay: step === 1 ? `${order * 160}ms` : '0ms' } : undefined}
          />
        )
      })}
      {SEVENS.map(({ r, c }) => (
        <text
          key={r}
          x={x0 + c * (cell + gap) + cell / 2}
          y={y0 + r * (cell + gap) + cell / 2 + 4}
          className={`wm__in wm__fade ${at(step, 2)}`}
          textAnchor="middle"
        >
          7
        </text>
      ))}
      <g className={`wm__pop ${at(step, 3)}`}>
        <text x={250} y={84} className="wm__frac" textAnchor="middle">
          6/36
        </text>
        <text x={250} y={122} className="wm__sum" textAnchor="middle">
          = <tspan className="wm__hit">1/6</tspan>
        </text>
      </g>
    </svg>
  )
}

const SCENES: Scene[] = [
  {
    id: 'area',
    skill: 'math',
    label: 'Quick maths',
    title: '47 × 6 as a rectangle',
    steps: [
      'Picture 47 × 6 as a rectangle, 47 wide and 6 tall.',
      'Cut 47 into 40 and 7.',
      'The big part is 40 × 6 = 240.',
      'The thin part is 7 × 6 = 42.',
      'Add the parts: 240 + 42 = 282.',
    ],
    draw: (n) => <Area step={n} />,
  },
  {
    id: 'percent',
    skill: 'math',
    label: 'Quick maths',
    title: '15% of 240 in two pieces',
    steps: [
      'The whole bar is 240.',
      '10% is one tenth: 24.',
      '5% is half of that: 12.',
      'So 15% is 24 + 12 = 36.',
    ],
    draw: (n) => <Bars step={n} />,
  },
  {
    id: 'dice',
    skill: 'prob',
    label: 'Probability',
    title: 'Two dice, a total of 7',
    steps: [
      'Two dice give 6 × 6 = 36 pairs, all equally likely.',
      'Light up the pairs that add to 7.',
      'There are six: 1+6, 2+5, 3+4, 4+3, 5+2, 6+1.',
      '6 out of 36, so P(7) = 6/36 = 1/6.',
    ],
    draw: (n) => <Dice step={n} />,
  },
]

/** time on each step, and the extra pause on the finished picture before the next method */
const STEP_MS = 1900
const HOLD_MS = 2600

export default function WorkedMethods() {
  const still = useReducedMotion()
  const [pos, setPos] = useState({ scene: 0, step: 0 })
  const [paused, setPaused] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const seen = useInView(box)
  const running = !still && !paused && seen

  useEffect(() => {
    if (!running) return
    const last = pos.step >= SCENES[pos.scene].steps.length - 1
    const id = window.setTimeout(
      () => setPos((p) => (last ? { scene: (p.scene + 1) % SCENES.length, step: 0 } : { ...p, step: p.step + 1 })),
      last ? STEP_MS + HOLD_MS : STEP_MS,
    )
    return () => window.clearTimeout(id)
  }, [pos, running])

  if (still)
    return (
      <div className="wm wm--still">
        {SCENES.map((sc) => (
          <figure key={sc.id} className={`wm__scene sk-${sc.skill}`}>
            <figcaption>
              <span className="tag tag--skill">{sc.label}</span> <b>{sc.title}</b>
            </figcaption>
            <div aria-hidden>{sc.draw(sc.steps.length - 1)}</div>
            <ol className="wm__list">
              {sc.steps.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </figure>
        ))}
      </div>
    )

  const sc = SCENES[pos.scene]
  return (
    <div className={`wm sk-${sc.skill}`} ref={box}>
      {/* the whole explanation as text for screen readers, the drawing and moving caption are hidden from them */}
      <div className="sr-only">
        {SCENES.map((x) => (
          <div key={x.id}>
            <p>{x.title}</p>
            <ol>
              {x.steps.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      <div className="wm__head" aria-hidden>
        <span className="tag tag--skill" key={sc.id}>
          {sc.label}
        </span>
        <b className="wm__title">{sc.title}</b>
        <span className="wm__scenes">
          {SCENES.map((x, i) => (
            <i key={x.id} className={i === pos.scene ? 'is-on' : i < pos.scene ? 'is-past' : ''} />
          ))}
        </span>
      </div>
      <div className="wm__board" key={sc.id} aria-hidden>
        {sc.draw(pos.step)}
      </div>
      <div className="wm__foot">
        <p className="wm__caption" key={`${sc.id}${pos.step}`} aria-hidden>
          <span className="wm__n num">
            {pos.step + 1}/{sc.steps.length}
          </span>
          {sc.steps[pos.step]}
        </p>
        <button
          type="button"
          className="duel__pause"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play the worked examples' : 'Pause the worked examples'}
          title={paused ? 'Play' : 'Pause'}
        >
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
    </div>
  )
}
