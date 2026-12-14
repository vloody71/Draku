import { useEffect, useRef, useState } from 'react'
import { clearAttempts } from '../../lib/attempts'
import { clearMistakes } from '../../lib/mistakes'
import { store } from '../../lib/store'

/** Wipes everything this browser holds, after a second, explicit yes. */
export default function ResetProgress() {
  const [asking, setAsking] = useState(false)
  const [done, setDone] = useState(false)
  const keep = useRef<HTMLButtonElement>(null)
  const open = useRef<HTMLButtonElement>(null)

  // the safe choice gets the focus, so a stray Enter cannot delete anything
  useEffect(() => {
    if (asking) keep.current?.focus()
  }, [asking])

  function wipe() {
    store.reset()
    clearMistakes()
    clearAttempts()
    setAsking(false)
    setDone(true)
  }

  return (
    <section className="card reset" aria-labelledby="reset-h">
      <div className="reset__text">
        <h3 id="reset-h">Start over</h3>
        <p className="fine">
          Deletes everything saved in this browser: ratings, lessons, streaks, the dragon, this card and its links, the mistake list and saved mock
          reports.
        </p>
        {done && (
          <p className="fine reset__done" role="status">
            Done. Everything is back at the start.
          </p>
        )}
      </div>
      {asking ? (
        <div className="reset__ask" role="group" aria-label="Confirm reset">
          <p>
            <b>Delete all of it?</b> This can't be undone.
          </p>
          <div className="reset__btns">
            <button className="btn btn--sm btn--danger" onClick={wipe}>
              Yes, delete everything
            </button>
            <button
              ref={keep}
              className="btn btn--sm btn--ghost"
              onClick={() => {
                setAsking(false)
                requestAnimationFrame(() => open.current?.focus())
              }}
            >
              Keep it
            </button>
          </div>
        </div>
      ) : (
        <button
          ref={open}
          className="btn btn--sm btn--ghost"
          onClick={() => {
            setAsking(true)
            setDone(false)
          }}
        >
          Reset progress
        </button>
      )}
    </section>
  )
}
