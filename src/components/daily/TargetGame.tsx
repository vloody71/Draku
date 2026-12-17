import { useRef, useState } from 'react'
import { RotateCcw, Undo2 } from 'lucide-react'
import { OPS, cantCombine, combine, type Made, type Op, type TargetGame as Game } from '../../lib/challenges'

interface Tile extends Made {
  id: number
}

/** a board and the working that made it, one per move so a move can be taken back */
interface Snap {
  board: Tile[]
  steps: string[]
}

const closest = (values: number[], target: number) => values.reduce((b, v) => (Math.abs(v - target) < Math.abs(b - target) ? v : b), values[0])

/**
 * The tile game. Tap a number, an operation, then another number, and the two become one tile. Make the target
 * exactly, or stop when you're close and keep the closest number you made.
 */
export default function TargetGame({ game, onDone }: { game: Game; onDone: (best: number) => void }) {
  const first = (): Snap => ({ board: game.tiles.map((v, id) => ({ id, v, e: String(v) })), steps: [] })
  const [now, setNow] = useState<Snap>(first)
  const [past, setPast] = useState<Snap[]>([])
  const [picked, setPicked] = useState<number | null>(null)
  const [op, setOp] = useState<Op | null>(null)
  const [say, setSay] = useState('')
  const [best, setBest] = useState(() => closest(game.tiles, game.target))
  const [won, setWon] = useState(false)
  const [newest, setNewest] = useState<number | null>(null)
  const nextId = useRef(game.tiles.length)
  const off = Math.abs(best - game.target)

  function tap(t: Tile) {
    if (won) return
    setSay('')
    if (picked === t.id) {
      setPicked(null)
      setOp(null)
      return
    }
    const a = now.board.find((x) => x.id === picked)
    if (!a || !op) {
      setPicked(t.id)
      return
    }
    const why = cantCombine(a.v, t.v, op)
    if (why) return setSay(why)
    const made = { ...combine(a, t, op)!, id: nextId.current++ }
    // the new tile takes the first tile's place, so the row doesn't jump about
    const board = now.board.flatMap((x) => (x.id === a.id ? [made] : x.id === t.id ? [] : [x]))
    setPast([...past, now])
    setNow({ board, steps: [...now.steps, `${a.v} ${op} ${t.v} = ${made.v}`] })
    setNewest(made.id)
    setOp(null)
    const nextBest = closest([best, made.v], game.target)
    setBest(nextBest)
    if (made.v === game.target) {
      setPicked(null)
      setWon(true)
      setSay(`${game.target}. Target hit!`)
      window.setTimeout(() => onDone(game.target), 700)
    } else setPicked(made.id)
  }

  function undo() {
    const prev = past[past.length - 1]
    if (!prev || won) return
    setNow(prev)
    setPast(past.slice(0, -1))
    setPicked(null)
    setOp(null)
    setSay('')
  }

  function restart() {
    if (won) return
    setNow(first())
    setPast([])
    setPicked(null)
    setOp(null)
    setSay('')
  }

  return (
    <div className="tg">
      <div className="tg__goal">
        <span className="tg__label">Target</span>
        <b className={`tg__target num ${won ? 'is-hit' : ''}`}>{game.target}</b>
        <span className="tg__best">
          {off === 0 ? (
            'Made it exactly'
          ) : (
            <>
              Closest so far: <b className="num">{best}</b>, {off} away
            </>
          )}
        </span>
      </div>

      <div className="tg__tiles" role="group" aria-label="Number tiles">
        {now.board.map((t) => (
          <button
            key={t.id}
            className={`tg__tile num ${picked === t.id ? 'is-picked' : ''} ${newest === t.id ? 'is-new' : ''} ${won && t.v === game.target ? 'is-hit' : ''}`}
            aria-pressed={picked === t.id}
            onClick={() => tap(t)}
            disabled={won}
          >
            {t.v}
          </button>
        ))}
      </div>

      <div className="tg__ops" role="group" aria-label="Operations">
        {OPS.map((o) => (
          <button
            key={o}
            className={`tg__op ${op === o ? 'is-on' : ''}`}
            aria-pressed={op === o}
            aria-label={{ '+': 'add', '−': 'take away', '×': 'times', '÷': 'divide by' }[o]}
            disabled={picked === null || won}
            onClick={() => {
              setSay('')
              setOp(op === o ? null : o)
            }}
          >
            {o}
          </button>
        ))}
      </div>

      <p className={`tg__say ${won ? 'is-good' : ''}`} role="status">
        {say || (picked === null ? 'Tap a number to start.' : op === null ? 'Now pick + − × or ÷.' : 'Now tap the second number.')}
      </p>

      {now.steps.length > 0 && (
        <ol className="tg__steps" aria-label="Your working">
          {now.steps.map((s, i) => (
            <li key={i} className="num">
              {s}
            </li>
          ))}
        </ol>
      )}

      <div className="tg__bar">
        <button className="btn btn--ghost btn--sm" onClick={undo} disabled={past.length === 0 || won}>
          <Undo2 size={15} /> Undo
        </button>
        <button className="btn btn--ghost btn--sm" onClick={restart} disabled={past.length === 0 || won}>
          <RotateCcw size={15} /> Start over
        </button>
        <button className="btn btn--coral btn--sm tg__stop" onClick={() => onDone(best)} disabled={won}>
          Stop at {best}
        </button>
      </div>
    </div>
  )
}
