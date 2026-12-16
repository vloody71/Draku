import { useState } from 'react'
import { RotateCcw, Ship } from 'lucide-react'

type Side = 'L' | 'R'
type Pos = Side | 'boat'
type Item = 'dragon' | 'goat' | 'grain'

const ITEMS: { id: Item; label: string; glyph: string }[] = [
  { id: 'dragon', label: 'Dragon', glyph: '🐉' },
  { id: 'goat', label: 'Goat', glyph: '🐐' },
  { id: 'grain', label: 'Grain', glyph: '🌾' },
]

const START: Record<Item, Pos> = { dragon: 'L', goat: 'L', grain: 'L' }

function danger(left: Item[]): string | null {
  if (left.includes('dragon') && left.includes('goat')) return 'Left alone, the dragon ate the goat.'
  if (left.includes('goat') && left.includes('grain')) return 'Left alone, the goat ate the grain.'
  return null
}

/** playable river-crossing puzzle, calls onSolved once everything is across */
export default function Ferry({ onSolved }: { onSolved?: (moves: number) => void }) {
  const [pos, setPos] = useState(START)
  const [boat, setBoat] = useState<Side>('L')
  const [moves, setMoves] = useState(0)
  const [lost, setLost] = useState<string | null>(null)
  const [won, setWon] = useState(false)
  const over = !!lost || won
  const cargo = ITEMS.find((i) => pos[i.id] === 'boat')

  function tap(id: Item) {
    if (over) return
    if (pos[id] === 'boat') setPos({ ...pos, [id]: boat })
    else if (pos[id] === boat && !cargo) setPos({ ...pos, [id]: 'boat' })
  }

  function cross() {
    if (over) return
    const to: Side = boat === 'L' ? 'R' : 'L'
    const next = { ...pos }
    if (cargo) next[cargo.id] = to
    const behind = ITEMS.filter((i) => next[i.id] === boat).map((i) => i.id)
    const m = moves + 1
    setPos(next)
    setBoat(to)
    setMoves(m)
    const bad = danger(behind)
    if (bad) setLost(bad)
    else if (ITEMS.every((i) => next[i.id] === 'R')) {
      setWon(true)
      onSolved?.(m)
    }
  }

  function reset() {
    setPos(START)
    setBoat('L')
    setMoves(0)
    setLost(null)
    setWon(false)
  }

  const bank = (side: Side) => (
    <div className={`ferry__bank ferry__bank--${side}`}>
      {ITEMS.filter((i) => pos[i.id] === side).map((i) => (
        <button
          key={i.id}
          className="ferry__item"
          onClick={() => tap(i.id)}
          disabled={over || boat !== side || (!!cargo && cargo.id !== i.id)}
          aria-label={`Load ${i.label}`}
        >
          <span aria-hidden>{i.glyph}</span>
          <small>{i.label}</small>
        </button>
      ))}
    </div>
  )

  return (
    <div className="ferry">
      <div className="ferry__scene">
        {bank('L')}
        <div className="ferry__river">
          <div className={`ferry__boat ferry__boat--${boat}`}>
            <span className="ferry__you" aria-hidden>
              🧙
            </span>
            {cargo ? (
              <button className="ferry__item ferry__item--boat" onClick={() => tap(cargo.id)} disabled={over} aria-label={`Unload ${cargo.label}`}>
                <span aria-hidden>{cargo.glyph}</span>
              </button>
            ) : (
              <span className="ferry__seat" />
            )}
          </div>
        </div>
        {bank('R')}
      </div>

      <div className="ferry__bar">
        <span className="chip">
          Crossings <b className="num">{moves}</b>
        </span>
        <button className="btn btn--coral btn--sm" onClick={cross} disabled={over}>
          <Ship size={16} /> Cross {boat === 'L' ? '→' : '←'}
        </button>
        <button className="btn btn--ghost btn--sm" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      {lost && <p className="ferry__msg ferry__msg--bad">{lost} Reset and try another order.</p>}
      {won && (
        <p className="ferry__msg ferry__msg--good">
          Everyone is across in {moves} crossings{moves === 7 ? ', the fewest possible.' : '. It can be done in 7.'}
        </p>
      )}
      {!over && <p className="ferry__msg">Tap a passenger on your bank to load it, then cross. The boat holds one.</p>}
    </div>
  )
}
