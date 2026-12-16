/**
 * The browser side of accounts. Off until VITE_ACCOUNTS is "on", which happens once the server side in
 * docs/accounts.md exists: Google sign-in through Better Auth and a Neon database behind /api.
 * While it is off the app is guest-only and nothing here makes a request.
 */
import { parseSave, snapshot, type SaveFile } from './sync'

export const accountsOn = import.meta.env.VITE_ACCOUNTS === 'on'

export interface Session {
  user: { id: string; name: string; email: string; image?: string | null }
}

/** who is signed in, null for a guest or when accounts are off */
export async function session(): Promise<Session | null> {
  if (!accountsOn) return null
  try {
    const res = await fetch('/api/auth/get-session', { credentials: 'include' })
    if (!res.ok) return null
    const data = (await res.json()) as Session | null
    return data?.user ? data : null
  } catch {
    return null
  }
}

/** the progress kept on the account, null when there is none yet */
export async function pullSave(): Promise<SaveFile | null> {
  if (!accountsOn) return null
  const res = await fetch('/api/save', { credentials: 'include' })
  return res.ok ? parseSave(await res.text()) : null
}

/** keep this browser's progress on the account, true when the server took it */
export async function pushSave(): Promise<boolean> {
  if (!accountsOn) return false
  const res = await fetch('/api/save', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(snapshot()),
  })
  return res.ok
}

/** start Google sign-in, Better Auth answers with the address of Google's consent page */
export async function signIn() {
  if (!accountsOn) return
  const res = await fetch('/api/auth/sign-in/social', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ provider: 'google', callbackURL: '/app' }),
  })
  const data = (await res.json().catch(() => null)) as { url?: string } | null
  if (data?.url) window.location.href = data.url
}
