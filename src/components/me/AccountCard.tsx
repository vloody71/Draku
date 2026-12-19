import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LogIn, LogOut, Trash2 } from 'lucide-react'
import { deleteAccount, signIn, signOut, useAccount } from '../../lib/account'

/** signing in with Google, and for a signed-in player who they are, signing out and deleting the account */
export default function AccountCard() {
  const acc = useAccount()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (acc.state === 'off' || acc.state === 'loading') return null

  if (acc.state === 'guest')
    return (
      <section className="card reset account" id="account" aria-labelledby="account-h">
        <div className="reset__text">
          <h3 id="account-h">Keep your progress on every device</h3>
          <p className="fine">Sign in with Google and your progress is saved to your account as you play. What you have done in this browser comes with you.</p>
        </div>
        <div className="reset__btns">
          <button className="btn btn--coral btn--sm" onClick={() => void signIn()}>
            <LogIn size={15} /> Sign in with Google
          </button>
        </div>
      </section>
    )

  const { user } = acc
  async function remove() {
    setBusy(true)
    setError('')
    const ok = await deleteAccount()
    setBusy(false)
    if (ok) setAsking(false)
    else setError('Google needs a fresh sign-in before an account can be deleted. Sign out, sign back in, then try again.')
  }

  return (
    <section className="card reset account" id="account" aria-labelledby="account-h">
      <div className="reset__text">
        <div className="account__who">
          {user.image ? (
            <img className="account__pic" src={user.image} alt="" width={40} height={40} referrerPolicy="no-referrer" />
          ) : (
            <span className="account__pic" aria-hidden="true">
              {user.name.slice(0, 1)}
            </span>
          )}
          <div>
            <h3 id="account-h">{user.name}</h3>
            <p className="fine">{user.email}</p>
          </div>
        </div>
        <p className="fine">
          Your progress is saved to this Google account as you play, and any browser you sign in on picks it up. Other players see nothing of it unless you{' '}
          <Link to="/app/ranks">join the ladder</Link>.
        </p>
        {asking && (
          <div className="reset__ask" role="alert">
            <p>Delete your account and the progress saved on it? The progress in this browser stays. This can't be undone.</p>
            {error && <p className="fine save__err">{error}</p>}
            <div className="reset__btns">
              <button className="btn btn--danger btn--sm" disabled={busy} onClick={() => void remove()}>
                {busy ? 'Deleting…' : 'Delete for good'}
              </button>
              <button className="btn btn--ghost btn--sm" disabled={busy} onClick={() => setAsking(false)}>
                Keep my account
              </button>
            </div>
          </div>
        )}
      </div>
      {!asking && (
        <div className="reset__btns">
          <button className="btn btn--ghost btn--sm" onClick={() => void signOut()}>
            <LogOut size={15} /> Sign out
          </button>
          <button className="btn btn--ghost btn--sm" onClick={() => setAsking(true)}>
            <Trash2 size={15} /> Delete my account
          </button>
        </div>
      )}
    </section>
  )
}
