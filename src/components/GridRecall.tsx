import { useEffect, useRef, useState } from 'react'
import { useScrollTop } from '../lib/scroll'
import { Heart, RotateCcw, Zap } from 'lucide-react'
import { fromPerformance } from '../lib/rating'
import { store } from '../lib/store'

type Phase = 'idle' | 'show' | 'recall' | 'done'

/** Grid side and number of lit cells for a level (level 1 = 3 cells on a 3×3 grid). */
function memoryLevel(level: number) {
  const cells = level + 2
  const side = cells <= 4 ? 3 : cells <= 7 ? 4 : cells <= 11 ? 5 : 6
  return { cells, side }
}

function pickCells(side: number, count: number) {
  const all = Array.from({ length: side * side }, (_, i) => i)
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  return new Set(all.slice(0, count))
}

/** Grid recall: cells light up, then you tap them from memory. One more cell each level, three lives. */
export default function GridRecall() {
  const [phase, setPhase] = useState<Phase>('idle')
  // only on starting and finishing: the levels in between keep the grid where it is
  useScrollTop(phase === 'idle' || phase === 'done' ? phase : 'play')
  const [level, setLevel] = useState(1)
  const [lives, setLives] = useState(3)
  const [target, setTarget] = useState<Set<number>>(new Set())
  const [found, setFound] = useState<Set<number>>(new Set())
  const [wrong, setWrong] = useState<number | null>(null)
  const [delta, setDelta] = useState(0)
  const timer = useRef(0)
  const { side, cells } = memoryLevel(level)

  useEffect(() => () => clearTimeout(timer.current), [])

  function deal(lv: number) {
    const m = memoryLevel(lv)
    setLevel(lv)
    setTarget(pickCells(m.side, m.cells))
    setFound(new Set())
    setWrong(null)
    setPhase('show')
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPhase('recall'), 900 + m.cells * 140)
  }

  function start() {
    setLives(3)
    deal(1)
  }

  function finish(reached: number) {
    const cur = store.get()
    // each level reached is worth about 85 rating points of performance
    const { delta: d } = store.rate(
      'memory',
      { activity: 'sprint', ...fromPerformance(560 + reached * 85, cur.elo.memory), questions: Math.max(3, reached) },
      { kind: 'memory', label: `Grid recall · level ${reached}` },
      { bestMemory: Math.max(cur.bestMemory, reached) },
      'memory',
    )
    setDelta(d)
    setPhase('done')
  }

  function tap(i: number) {
    if (phase !== 'recall' || found.has(i)) return
    if (target.has(i)) {
      const next = new Set(found).add(i)
      setFound(next)
      if (next.size === target.size) {
        setPhase('show')
        timer.current = window.setTimeout(() => deal(level + 1), 550)
      }
      return
    }
    setWrong(i)
    const left = lives - 1
    setLives(left)
    setPhase('show')
    // Reveal the answer briefly, then either end the run or retry the level.
    timer.current = window.setTimeout(() => (left <= 0 ? finish(level - 1) : deal(level)), 1100)
  }

  const reveal = phase === 'show'

  return (
    <div className="card card--play">
      {phase === 'idle' && (
        <div className="sprint__idle">
          <p className="sprint__kicker">Grid recall</p>
          <div className="mem mem--demo" style={{ ['--side' as string]: 3 }} aria-hidden>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <span key={i} className={`mem__cell ${[1, 5, 6].includes(i) ? 'is-lit' : ''}`} />
            ))}
          </div>
          <button className="btn btn--coral btn--block" onClick={start}>
            <Zap size={18} /> Start
          </button>
          <p className="sprint__hint">Cells light up for a moment. Tap the same cells from memory. Three lives.</p>
        </div>
      )}

      {(phase === 'show' || phase === 'recall') && (
        <div className="sprint__run">
          <div className="sprint__top">
            <span className="chip">
              Level <b className="num">{level}</b> · <b className="num">{cells}</b> cells
            </span>
            <span className="chip" aria-label={`${lives} lives left`}>
              {[0, 1, 2].map((i) => (
                <Heart key={i} size={15} className={i < lives ? 'coral' : ''} fill={i < lives ? 'currentColor' : 'none'} />
              ))}
            </span>
          </div>
          <p className="sprint__kicker">{phase === 'recall' ? 'Your turn' : wrong !== null ? 'Not that one' : 'Watch'}</p>
          <div className="mem" style={{ ['--side' as string]: side }}>
            {Array.from({ length: side * side }, (_, i) => {
              const lit = (reveal && target.has(i)) || found.has(i)
              return (
                <button
                  key={`${level}-${i}`}
                  className={`mem__cell ${lit ? 'is-lit' : ''} ${wrong === i ? 'is-wrong' : ''}`}
                  onClick={() => tap(i)}
                  disabled={phase !== 'recall'}
                  aria-label={`Cell ${i + 1}`}
                />
              )
            })}
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="sprint__done">
          <p className="sprint__score">
            Level <b className="num">{Math.max(0, level - 1)}</b> cleared
          </p>
          <p className={`delta ${delta >= 0 ? 'delta--up' : 'delta--down'}`}>
            Rating <b className="num">{delta >= 0 ? `+${delta}` : delta}</b>
          </p>
          <p className="sprint__hint">Tip: group the cells into a shape — an L, a diagonal, a pair — instead of memorising each one.</p>
          <button className="btn btn--ghost btn--block" onClick={start}>
            <RotateCcw size={16} /> Go again
          </button>
        </div>
      )}
    </div>
  )
}
