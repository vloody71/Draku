/**
 * The browser side of accounts: who is signed in, and keeping this browser's progress and the account's copy in step.
 * Off until VITE_ACCOUNTS is "on". While it is off the app is guest-only and nothing here makes a request.
 *
 * Progress is played from this browser as always. The account holds a copy: it is uploaded a few seconds after
 * progress changes and when the page is hidden, and read back when the app opens.
 */
import { useSyncExternalStore } from 'react'
import { store } from './store'
import { RESET_KEY } from './save-format'
import { hasProgress, parseSave, restore, snapshot, type SaveFile } from './sync'

export const accountsOn = import.meta.env.VITE_ACCOUNTS === 'on'

export interface User {
  id: string
  name: string
  email: string
  image?: string | null
}

export type Account =
  | { state: 'off' }
  | { state: 'loading' }
  | { state: 'guest' }
  /** `choice` is set when this browser and the account both have progress and the player has to pick one */
  | { state: 'in'; user: User; choice?: SaveFile }

let now: Account = accountsOn ? { state: 'loading' } : { state: 'off' }
const subs = new Set<() => void>()
function set(next: Account) {
  now = next
  subs.forEach((f) => f())
}

export const account = {
  get: () => now,
  subscribe(f: () => void) {
    subs.add(f)
    return () => subs.delete(f)
  },
}
export const useAccount = () => useSyncExternalStore(account.subscribe, account.get)

/* ------------------------------- which copy wins ------------------------------- */

/** the account this browser last matched its progress with, and the time of the copy they shared */
export interface Link {
  user: string
  at: number
}
const LINK = 'draku:account:v1'

function readLink(): Link | null {
  try {
    const v = JSON.parse(localStorage.getItem(LINK) ?? 'null') as Link | null
    return v && typeof v.user === 'string' && typeof v.at === 'number' ? v : null
  } catch {
    return null
  }
}
const writeLink = (user: string, at: number) => localStorage.setItem(LINK, JSON.stringify({ user, at }))
const clearLink = () => localStorage.removeItem(LINK)

export type Plan = 'nothing' | 'upload' | 'download' | 'ask'

/**
 * What to do when the app opens signed in. A side with no progress takes the other side's copy. A browser already
 * matched with this account keeps whichever copy is newer. A browser meeting the account for the first time,
 * with progress on both sides, asks the player.
 */
export function plan(local: SaveFile, remote: SaveFile | null, link: Link | null, user: string, reset = false): Plan {
  const here = hasProgress(local)
  if (!remote || !hasProgress(remote)) return here ? 'upload' : 'nothing'
  // the player reset saved data from the recovery screen, their fresh start replaces the account's copy
  if (!here && reset) return 'upload'
  if (!here) return 'download'
  if (link?.user === user) return remote.at > link.at ? 'download' : 'upload'
  return 'ask'
}

/* ------------------------------- talking to /api ------------------------------- */

const post = (path: string) =>
  fetch(path, { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: '{}' })
    .then((r) => r.ok)
    .catch(() => false)

/** the account's copy: a save, null when there is none yet, undefined when the server could not be reached */
async function pull(): Promise<SaveFile | null | undefined> {
  try {
    const res = await fetch('/api/save', { credentials: 'include' })
    if (res.status === 404) return null
    return res.ok ? (parseSave(await res.text()) ?? undefined) : undefined
  } catch {
    return undefined
  }
}

/** upload this browser's progress, true once the account holds it */
async function push(user: string, keepalive = false): Promise<boolean> {
  const file = snapshot()
  try {
    const res = await fetch('/api/save', {
      method: 'PUT',
      credentials: 'include',
      keepalive,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(file),
    })
    if (res.ok) writeLink(user, file.at)
    return res.ok
  } catch {
    /* offline or the page is closing, the next change or visit tries again */
    return false
  }
}

/** whether the player reset saved data from the recovery screen and the account has not been told yet */
function resetPending() {
  try {
    return localStorage.getItem(RESET_KEY) !== null
  } catch {
    return false
  }
}
function clearReset() {
  try {
    localStorage.removeItem(RESET_KEY)
  } catch {
    /* storage blocked */
  }
}

/* ------------------------------- keeping in step ------------------------------- */

let timer: ReturnType<typeof setTimeout> | undefined
let stopWatching: (() => void) | undefined

/** upload a few seconds after progress settles, and straight away when the page is hidden */
function watch(user: string) {
  stopWatching?.()
  const unsub = store.subscribe(() => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      void push(user)
    }, 3000)
  })
  const onHide = () => {
    if (document.visibilityState !== 'hidden' || timer === undefined) return
    clearTimeout(timer)
    timer = undefined
    void push(user, true)
  }
  document.addEventListener('visibilitychange', onHide)
  stopWatching = () => {
    unsub()
    document.removeEventListener('visibilitychange', onHide)
    clearTimeout(timer)
    timer = undefined
  }
}

/** take the account's copy into this browser, then reload so every part of the app reads it fresh */
function download(user: string, remote: SaveFile) {
  restore(remote)
  writeLink(user, remote.at)
  window.location.reload()
}

let started: Promise<void> | undefined

/** find out who is signed in and bring the two copies into step, once per visit however often it is called */
export const startAccount = () => (started ??= accountsOn ? open() : Promise.resolve())

/** wait until sign-in is known and the account holds the latest progress, for pages that show what the server has */
export async function settled() {
  await startAccount()
  if (now.state !== 'in' || timer === undefined) return
  clearTimeout(timer)
  timer = undefined
  await push(now.user.id)
}

async function open() {
  let user: User | null = null
  try {
    const res = await fetch('/api/auth/get-session', { credentials: 'include' })
    const data = res.ok ? ((await res.json()) as { user?: User } | null) : null
    user = data?.user ?? null
  } catch {
    /* offline: play as a guest for now, nothing is lost */
  }
  if (!user) {
    // a guest's reset has nothing to replace, and must not empty an account they sign in to later
    clearReset()
    return set({ state: 'guest' })
  }
  set({ state: 'in', user })

  const remote = await pull()
  // without the account's copy there is no telling which side is newer, so leave both alone this visit
  if (remote === undefined) return
  const local = snapshot()
  const reset = resetPending()
  const next = plan(local, remote, readLink(), user.id, reset)
  // the reset only counts for the visit straight after it, once the account holds the fresh start or progress was made
  if (reset && (next !== 'upload' || hasProgress(local))) clearReset()
  if (next === 'download') return download(user.id, remote!)
  if (next === 'ask') return set({ state: 'in', user, choice: remote! })
  if (next === 'upload' && (await push(user.id)) && reset) clearReset()
  watch(user.id)
}

/** the player's answer when both sides had progress */
export async function keep(which: 'browser' | 'account') {
  if (now.state !== 'in' || !now.choice) return
  const { user, choice } = now
  if (which === 'account') return download(user.id, choice)
  await push(user.id)
  set({ state: 'in', user })
  watch(user.id)
}

/* ------------------------------- signing in and out ------------------------------- */

/** start Google sign-in. Better Auth answers with the address of Google's account chooser */
export async function signIn() {
  if (!accountsOn) return
  const res = await fetch('/api/auth/sign-in/social', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ provider: 'google', callbackURL: window.location.pathname }),
  })
  const data = (await res.json().catch(() => null)) as { url?: string } | null
  if (data?.url) window.location.href = data.url
}

/** sign out of this browser. The progress here stays, as a guest's */
export async function signOut() {
  if (now.state !== 'in') return
  const unsent = timer !== undefined
  stopWatching?.()
  if (unsent) await push(now.user.id)
  await post('/api/auth/sign-out')
  clearLink()
  set({ state: 'guest' })
}

/** delete the account and the copy of the progress kept on it. False when the server refused, usually an old sign-in */
export async function deleteAccount(): Promise<boolean> {
  if (now.state !== 'in') return false
  if (!(await post('/api/auth/delete-user'))) return false
  stopWatching?.()
  clearLink()
  set({ state: 'guest' })
  return true
}
