import { useEffect, useRef, useState } from 'react'
import { RESET_KEY, SAVE_KEYS } from '../lib/save-format'

/** delete the progress saved in this browser and open the app fresh, only ever called from the player's confirmed choice */
function resetSaved() {
  try {
    for (const k of SAVE_KEYS) localStorage.removeItem(k)
    // tells account sync the player chose a fresh start, so the account's copy is replaced instead of brought back
    localStorage.setItem(RESET_KEY, String(Date.now()))
  } catch {
    /* storage blocked, nothing saved to remove */
  }
  window.location.assign('/')
}

/** what the error boundaries show when something could not be drawn: reload, or a confirmed reset of saved data */
export default function Recovery({ hint }: { hint?: string }) {
  const [confirming, setConfirming] = useState(false)
  const cancel = useRef<HTMLButtonElement>(null)

  // the safe choice gets the focus, so a stray Enter cannot delete anything
  useEffect(() => {
    if (confirming) cancel.current?.focus()
  }, [confirming])

  return (
    <div className="page-wait page-error app-error" role="alert">
      <h2>Something went wrong</h2>
      <p className="fine">{hint ?? 'DRAKU hit an error drawing this page. Reloading usually fixes it.'}</p>
      <button type="button" className="btn btn--coral" onClick={() => window.location.reload()}>
        Reload
      </button>
      {confirming ? (
        <div className="app-error__confirm" role="group" aria-label="Confirm reset">
          <p>
            <b>Delete your saved data?</b> Your ratings, lessons, streak and mistakes are deleted from this browser, and from your account if you are signed in.
          </p>
          <div className="app-error__row">
            <button ref={cancel} type="button" className="btn btn--ghost" onClick={() => setConfirming(false)}>
              Cancel
            </button>
            <button type="button" className="btn btn--danger" onClick={resetSaved}>
              Delete saved data
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn--ghost" onClick={() => setConfirming(true)}>
          Reset saved data
        </button>
      )}
      <p className="fine">If reloading keeps failing, resetting saved data starts DRAKU fresh.</p>
    </div>
  )
}
