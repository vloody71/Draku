import { useRef, useState, type FocusEvent } from 'react'
import { Check, ChevronLeft, ChevronRight, Minus, Pause, Play } from 'lucide-react'
import { useInView, useReducedMotion } from './motion'

export interface Difference {
  title: string
  /** one plain line on how DRAKU does it */
  text: string
  brain: boolean
  duel: boolean
  prep: boolean
}

const KINDS = [
  { key: 'brain', name: 'Brain-training apps' },
  { key: 'duel', name: 'Maths-duel apps' },
  { key: 'prep', name: 'Test-prep sites' },
] as const

/** how long each step stays up while the guide plays by itself */
const STEP_MS = 5200

const who = (d: Difference) => {
  const have = KINDS.filter((k) => d[k.key]).map((k, i) => (i === 0 ? k.name : k.name.toLowerCase()))
  return have.length ? `${have.join(', ')} and DRAKU have it.` : 'Only DRAKU has it.'
}

/**
 * The differences one at a time: it moves on by itself with a progress bar, stops while the pointer or keyboard focus is
 * inside it, and has previous and next buttons. Every step stays in the page for screen readers. With reduced motion
 * it is a plain list.
 */
export default function CompareGuide({ items }: { items: Difference[] }) {
  const still = useReducedMotion()
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  // filled when a button changed the step, so that change is announced; steps that move on by themselves are not
  const [told, setTold] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const seen = useInView(box)
  const running = playing && !hover && !focus && seen
  const n = items.length

  const go = (to: number) => {
    setI(((to % n) + n) % n)
    setTold(true)
  }
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false)
  }

  if (still)
    return (
      <ol className="guide guide--list">
        {items.map((d, k) => (
          <li key={d.title} className="card guide__item">
            <Step d={d} k={k} n={n} />
          </li>
        ))}
      </ol>
    )

  return (
    <div
      ref={box}
      className="guide"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={onBlur}
    >
      <div className="guide__bar">
        <div className="guide__progress">
          {items.map((d, k) => (
            <button
              key={d.title}
              type="button"
              className={`guide__seg ${k < i ? 'is-past' : ''} ${k === i ? 'is-on' : ''}`}
              onClick={() => go(k)}
              aria-label={`Step ${k + 1}: ${d.title}`}
              aria-current={k === i ? 'step' : undefined}
            >
              {k === i && (
                <i
                  key={i}
                  className="guide__fill"
                  style={{ animationDuration: `${STEP_MS}ms`, animationPlayState: running ? 'running' : 'paused' }}
                  onAnimationEnd={() => {
                    setI((p) => (p + 1) % n)
                    setTold(false)
                  }}
                />
              )}
            </button>
          ))}
        </div>
        <div className="guide__controls">
          <span className="guide__count num" aria-hidden>
            {i + 1} / {n}
          </span>
          <button type="button" className="guide__btn" onClick={() => go(i - 1)} aria-label="Previous difference">
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            className="guide__btn"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Stop moving on by itself' : 'Move on by itself'}
            aria-pressed={!playing}
            title={playing ? 'Pause' : 'Play'}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button type="button" className="guide__btn" onClick={() => go(i + 1)} aria-label="Next difference">
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <ol className="guide__steps">
        {items.map((d, k) => (
          <li key={k === i ? `${d.title}-on` : d.title} className={`guide__item ${k === i ? 'is-on' : ''}`}>
            <Step d={d} k={k} n={n} />
          </li>
        ))}
      </ol>
      <p className="sr-only" aria-live="polite">
        {told ? `Step ${i + 1} of ${n}: ${items[i].title}. ${who(items[i])}` : ''}
      </p>
    </div>
  )
}

function Step({ d, k, n }: { d: Difference; k: number; n: number }) {
  return (
    <>
      <div className="guide__copy">
        <span className="guide__num num" aria-hidden>
          {String(k + 1).padStart(2, '0')}
        </span>
        <div>
          <h3>
            <span className="sr-only">
              Step {k + 1} of {n}:{' '}
            </span>
            {d.title}
          </h3>
          <p className="muted">{d.text}</p>
        </div>
      </div>
      <ul className="guide__kinds">
        {KINDS.map((kind, j) => (
          <li key={kind.key} className={`guide__kind ${d[kind.key] ? 'has' : ''}`} style={{ animationDelay: `${j * 90}ms` }}>
            <span className="guide__mark" aria-hidden>
              {d[kind.key] ? <Check size={15} /> : <Minus size={15} />}
            </span>
            {kind.name}
            <span className="sr-only">{d[kind.key] ? ': yes' : ': no'}</span>
          </li>
        ))}
        <li className="guide__kind has is-us" style={{ animationDelay: '270ms' }}>
          <span className="guide__mark" aria-hidden>
            <Check size={15} />
          </span>
          DRAKU
          <span className="sr-only">: yes</span>
        </li>
      </ul>
    </>
  )
}
