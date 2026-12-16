import { useState } from 'react'
import { RotateCcw } from 'lucide-react'

const CAP = [3, 5] as const
const TARGET = 4
const BEST = 6

/** playable water-jug puzzle, measure exactly 4 litres with a 3 and a 5 litre jug */
export default function Jugs({ onSolved }: { onSolved?: (moves: number) => void }) {
  const [level, setLevel] = useState<[number, number]>([0, 0])
  const [moves, setMoves] = useState(0)
  const won = level.includes(TARGET)

  function apply(next: [number, number]) {
    if (won || (next[0] === level[0] && next[1] === level[1])) return
    const m = moves + 1
    setLevel(next)
    setMoves(m)
    if (next.includes(TARGET)) onSolved?.(m)
  }

  function fill(i: 0 | 1) {
    const next: [number, number] = [...level]
    next[i] = CAP[i]
    apply(next)
  }
  function empty(i: 0 | 1) {
    const next: [number, number] = [...level]
    next[i] = 0
    apply(next)
  }
  function pour(from: 0 | 1) {
    const to = from === 0 ? 1 : 0
    const amount = Math.min(level[from], CAP[to] - level[to])
    const next: [number, number] = [...level]
    next[from] -= amount
    next[to] += amount
    apply(next)
  }

  return (
    <div className="jugs">
      <div className="jugs__scene">
        {([0, 1] as const).map((i) => (
          <div key={i} className="jugs__col">
            <div className="jugs__jug" style={{ height: CAP[i] * 30 }} aria-label={`${CAP[i]} litre jug holds ${level[i]} litres`}>
              <span className="jugs__water" style={{ height: `${(level[i] / CAP[i]) * 100}%` }} />
              <b className="num">{level[i]}</b>
            </div>
            <small>{CAP[i]} litre jug</small>
            <div className="jugs__btns">
              <button className="btn btn--ghost btn--sm" onClick={() => fill(i)} disabled={won || level[i] === CAP[i]}>
                Fill
              </button>
              <button className="btn btn--ghost btn--sm" onClick={() => empty(i)} disabled={won || level[i] === 0}>
                Empty
              </button>
              <button
                className="btn btn--coral btn--sm"
                onClick={() => pour(i)}
                disabled={won || level[i] === 0 || level[i === 0 ? 1 : 0] === CAP[i === 0 ? 1 : 0]}
              >
                Pour {i === 0 ? '→' : '←'}
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="ferry__bar">
        <span className="chip">
          Moves <b className="num">{moves}</b>
        </span>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => {
            setLevel([0, 0])
            setMoves(0)
          }}
        >
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      {won ? (
        <p className="ferry__msg ferry__msg--good">
          Exactly 4 litres in {moves} moves{moves === BEST ? ', the fewest possible.' : `. It can be done in ${BEST}.`} It works because 5 − 3 leaves 2, and
          with those 2 in the small jug there is room for exactly 1 more.
        </p>
      ) : (
        <p className="ferry__msg">Fill, empty, or pour one jug into the other until one of them holds exactly 4 litres.</p>
      )}
    </div>
  )
}
