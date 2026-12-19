import { useState, type FormEvent } from 'react'
import { LogIn, Trophy } from 'lucide-react'
import { signIn, useAccount } from '../../lib/account'
import { joinLadder, leaveLadder, type Joined } from '../../lib/ladder'
import { NAME_MAX, NAME_MIN } from '../../lib/ladder-format'

const SAY: Record<Exclude<Joined, 'ok'>, string> = {
  bad_name: `That name can't be used. Try ${NAME_MIN} to ${NAME_MAX} letters or numbers, with spaces if you like.`,
  name_taken: 'Someone already has that name. Try another one.',
  failed: "That didn't go through. Check your connection and try again.",
}

/** the way on to the ladder: sign in, pick a public name, and later change it or leave. `name` is the one held now */
export default function LadderJoin({ name, suggest, onChange }: { name: string | null; suggest: string; onChange: (name: string | null) => void }) {
  const acc = useAccount()
  const [draft, setDraft] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (acc.state === 'guest')
    return (
      <section className="card ljoin">
        <div className="ljoin__text">
          <h2>Get a place on the ladder</h2>
          <p>Sign in with Google, then pick the name other players will see.</p>
        </div>
        <button className="btn btn--coral btn--sm" onClick={() => void signIn()}>
          <LogIn size={15} /> Sign in with Google
        </button>
      </section>
    )
  if (acc.state !== 'in') return null

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const to = (draft ?? name ?? suggest).replace(/\s+/g, ' ').trim()
    const got = await joinLadder(to)
    setBusy(false)
    if (got !== 'ok') return setError(SAY[got])
    setDraft(null)
    setEditing(false)
    onChange(to)
  }

  async function leave() {
    setBusy(true)
    setError('')
    const ok = await leaveLadder()
    setBusy(false)
    if (!ok) return setError(SAY.failed)
    onChange(null)
  }

  if (name !== null && !editing)
    return (
      <section className="card ljoin">
        <p className="ljoin__text">
          You're listed as <b>{name}</b>. Anyone can see that name, your dragon and your ratings.
        </p>
        <div className="ljoin__btns">
          <button className="btn btn--ghost btn--sm" disabled={busy} onClick={() => setEditing(true)}>
            Change name
          </button>
          <button className="btn btn--ghost btn--sm" disabled={busy} onClick={() => void leave()}>
            Leave the ladder
          </button>
        </div>
        {error && (
          <p className="fine ljoin__err" role="alert">
            {error}
          </p>
        )}
      </section>
    )

  return (
    <form className="card ljoin" onSubmit={(e) => void submit(e)}>
      <div className="ljoin__text">
        <h2>{name === null ? 'Get a place on the ladder' : 'Change your name'}</h2>
        <p>
          Anyone can see this name, your dragon and your ratings, so a nickname is better than your full name. Your Google name, email and picture are never
          shown.
          {name === null && ' You can leave whenever you like.'}
        </p>
      </div>
      <div className="ljoin__btns">
        <input
          value={draft ?? name ?? suggest}
          minLength={NAME_MIN}
          maxLength={NAME_MAX}
          required
          placeholder="Your nickname"
          aria-label="Name on the ladder"
          aria-invalid={!!error}
          aria-describedby={error ? 'ljoin-err' : undefined}
          autoComplete="off"
          onChange={(e) => {
            setDraft(e.target.value)
            setError('')
          }}
        />
        <button className="btn btn--coral btn--sm" disabled={busy}>
          <Trophy size={15} /> {name === null ? 'Join the ladder' : 'Save name'}
        </button>
        {name !== null && (
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              setEditing(false)
              setDraft(null)
              setError('')
            }}
          >
            Cancel
          </button>
        )}
      </div>
      {error && (
        <p className="fine ljoin__err" id="ljoin-err" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
