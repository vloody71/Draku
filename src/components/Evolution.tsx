import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { evolution } from '../lib/dragon'
import { dragonNameOf, peak, store, useStore } from '../lib/store'
import Dragon from './Dragon'

/** how long the result of the session stays on screen before the dragon takes over */
const WAIT = 900

/**
 * shown once when the best rating crosses into a new stage: the old dragon gives way to the new one.
 * Ratings only move when a session is recorded, so this opens over a result screen, never in the middle of a question
 */
export default function Evolution() {
  const s = useStore()
  const change = evolution(s.stageSeen, peak(s))
  const to = change?.to.id
  /** the stage whose wait is over, the screen is open while it is still the one to show */
  const [ready, setReady] = useState<number | null>(null)
  const open = to !== undefined && ready === to
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (to === undefined) return
    const id = setTimeout(() => setReady(to), WAIT)
    return () => clearTimeout(id)
  }, [to])

  useEffect(() => {
    if (!open) return
    button.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') store.seeStage()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open || !change) return null
  const hatched = change.from.id === 0
  const name = dragonNameOf(s)
  return (
    <div className="evo" role="dialog" aria-modal="true" aria-labelledby="evo-h">
      <div className="evo__card">
        <p className="eyebrow">Evolution</p>
        <div className="evo__stage" aria-hidden="true">
          <span className="evo__glow" />
          <div className="evo__old">
            <Dragon stage={change.from.id} size={190} />
          </div>
          <div className="evo__new">
            <Dragon stage={change.to.id} size={190} />
          </div>
        </div>
        <h2 id="evo-h">{hatched ? 'Your egg hatched!' : `${name} evolved!`}</h2>
        <p className="evo__steps">
          {change.from.name} <ArrowRight size={18} aria-label="to" /> <b>{change.to.name}</b>
        </p>
        <p className="muted">
          <b className="num">{change.to.from.toLocaleString('en-GB')}</b> rating reached. {change.to.blurb}
        </p>
        <button ref={button} className="btn btn--coral" onClick={() => store.seeStage()}>
          Continue
        </button>
      </div>
    </div>
  )
}
