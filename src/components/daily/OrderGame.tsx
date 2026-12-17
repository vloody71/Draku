import { useState } from 'react'
import { ArrowDown, ArrowUp, Check, X } from 'lucide-react'
import { decimal, inPlace, type OrderCard } from '../../lib/challenges'

/**
 * Five numbers to put in order, smallest at the top. Tap one card and then another to swap them, or move a card
 * with its arrows. One check, then every card shows its value.
 */
export default function OrderGame({ cards, onDone }: { cards: OrderCard[]; onDone: (placed: number) => void }) {
  const [order, setOrder] = useState(cards)
  const [held, setHeld] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const sorted = [...cards].sort((a, b) => a.value - b.value)

  function swap(i: number, j: number) {
    if (j < 0 || j >= order.length) return
    const next = [...order]
    ;[next[i], next[j]] = [next[j], next[i]]
    setOrder(next)
  }

  function tap(i: number) {
    if (checked) return
    if (held === null) return setHeld(i)
    if (held !== i) swap(held, i)
    setHeld(null)
  }

  function check() {
    setHeld(null)
    setChecked(true)
    onDone(inPlace(order))
  }

  return (
    <div className="og">
      <p className="og__help muted">
        {checked
          ? `${inPlace(order)} of ${order.length} in the right place.`
          : held === null
            ? 'Smallest at the top. Tap a card, then tap the card to swap it with.'
            : `Holding ${order[held].text}. Tap where it should go.`}
      </p>
      <ol className="og__list">
        {order.map((c, i) => {
          const right = checked && sorted[i] === c
          return (
            <li key={c.text} className={`og__row ${held === i ? 'is-held' : ''} ${checked ? (right ? 'is-right' : 'is-wrong') : ''}`}>
              <span className="og__rank num" aria-hidden>
                {i + 1}
              </span>
              <button
                className="og__card"
                onClick={() => tap(i)}
                disabled={checked}
                aria-pressed={held === i}
                aria-label={`${c.text}, place ${i + 1} of ${order.length}${checked ? `, equals ${decimal(c.value)}` : ''}`}
              >
                <b className="num">{c.text}</b>
                {checked && <span className="og__value num">= {decimal(c.value)}</span>}
              </button>
              {checked ? (
                <span className="og__mark" role="img" aria-label={right ? 'in the right place' : 'in the wrong place'}>
                  {right ? <Check size={18} /> : <X size={18} />}
                </span>
              ) : (
                <span className="og__moves">
                  <button aria-label={`Move ${c.text} up`} onClick={() => swap(i, i - 1)} disabled={i === 0}>
                    <ArrowUp size={16} />
                  </button>
                  <button aria-label={`Move ${c.text} down`} onClick={() => swap(i, i + 1)} disabled={i === order.length - 1}>
                    <ArrowDown size={16} />
                  </button>
                </span>
              )}
            </li>
          )
        })}
      </ol>
      {checked ? (
        <p className="og__answer">
          In order: <span className="num">{sorted.map((c) => c.text).join('  <  ')}</span>
        </p>
      ) : (
        <button className="btn btn--coral" onClick={check}>
          Check my order
        </button>
      )}
    </div>
  )
}
