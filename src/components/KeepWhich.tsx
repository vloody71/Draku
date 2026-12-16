import { useEffect, useRef, useState } from 'react'
import { keep, useAccount } from '../lib/account'
import { snapshot, type SaveFile } from '../lib/sync'

/** sessions finished in a save, read from its main record */
const sessionsIn = (file: SaveFile) => (file.data['draku:v1'] as { sessions?: number } | undefined)?.sessions ?? 0
const when = (at: number) => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/**
 * Asked once, the first time a browser with progress signs in to an account that already has some.
 * Nothing is uploaded or replaced until the player picks, and "Decide later" leaves both copies as they are.
 */
export default function KeepWhich() {
  const acc = useAccount()
  const box = useRef<HTMLDialogElement>(null)
  const [busy, setBusy] = useState(false)
  const [later, setLater] = useState(false)
  const choice = acc.state === 'in' && !later ? acc.choice : undefined

  useEffect(() => {
    const d = box.current
    if (choice && d && !d.open) d.showModal()
  }, [choice])

  if (!choice) return null
  const here = sessionsIn(snapshot())
  const there = sessionsIn(choice)

  async function pick(which: 'browser' | 'account') {
    setBusy(true)
    await keep(which)
    box.current?.close()
    setBusy(false)
  }

  return (
    <dialog ref={box} className="keep" aria-labelledby="keep-h" onCancel={() => setLater(true)}>
      <h2 id="keep-h">Which progress do you want to keep?</h2>
      <p className="muted">This browser and your account both have progress. Pick one and the other is replaced.</p>
      <div className="keep__opts">
        <button className="keep__opt" disabled={busy} onClick={() => void pick('account')}>
          <b>Your account's</b>
          <span className="num">
            {there} {there === 1 ? 'session' : 'sessions'}, saved {when(choice.at)}
          </span>
        </button>
        <button className="keep__opt" disabled={busy} onClick={() => void pick('browser')}>
          <b>This browser's</b>
          <span className="num">
            {here} {here === 1 ? 'session' : 'sessions'}
          </span>
        </button>
      </div>
      <button
        className="btn btn--ghost btn--sm"
        disabled={busy}
        onClick={() => {
          setLater(true)
          box.current?.close()
        }}
      >
        Decide later
      </button>
    </dialog>
  )
}
