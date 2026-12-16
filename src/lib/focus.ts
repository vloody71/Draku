/**
 * What the tutor popup can see. A page puts the question on screen here, with how it has gone so far, and the
 * popup in the corner reads it, so Alden can help with that exact question from anywhere in the app.
 * A plain store outside React so any component can set it and the popup re-renders on change.
 */
import { useEffect, useSyncExternalStore } from 'react'
import type { Item, Method } from './course'
import type { TutorAction } from './tutor'
import { canTip, countTip } from './tips'
import { NO_TRIES, type Tries } from './tries'

export interface Focus {
  /** stays the same while the same question is on screen, a new key starts a new conversation */
  key: string
  /** where the student is, e.g. "Lesson · Count what you want" */
  where: string
  /** the question on screen, none on a page without one */
  item?: Item
  tries?: Tries
  /** the worked solution is on screen, so explaining the answer gives nothing away */
  open?: boolean
  /** a timed or one-go question, which Alden must not help with */
  locked?: boolean
  /** the method being learnt, on a lesson's first screen */
  method?: Method
  /** called when a hint or a "what did I do wrong" is asked while the solution is still closed */
  onHelp?: () => void
}

export interface Request {
  /** counts up, so the same action twice in a row is still a new request */
  n: number
  action?: TutorAction | 'method'
  text?: string
}

interface State {
  /** set by the page on screen */
  page: Focus | null
  /** set by "Ask Alden about this one" on a finished question, wins over the page until the next page */
  pinned: Focus | null
  open: boolean
  /** the speech bubble next to the button, when one is showing */
  bubble: { n: number; text: string; action?: TutorAction } | null
}

let state: State = { page: null, pinned: null, open: false, bubble: null }
/** the popup's handler for a request, so a button press is answered straight away */
let handler: ((r: Request) => void) | null = null
const subs = new Set<() => void>()
const commit = (next: Partial<State>) => {
  state = { ...state, ...next }
  subs.forEach((f) => f())
}
let counter = 0

export const tutor = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f)
    return () => void subs.delete(f)
  },
  /** what Alden is looking at, a pinned question first */
  focus: (): Focus | null => state.pinned ?? state.page,
  setPage(f: Focus | null) {
    commit({ page: f })
  },
  /** clear the page focus only if it is still the one this caller set */
  leave(key: string) {
    if (state.page?.key === key) commit({ page: null })
  },
  pin(f: Focus) {
    commit({ pinned: f })
  },
  unpin() {
    if (state.pinned) commit({ pinned: null })
  },
  setOpen(open: boolean) {
    if (open !== state.open || (open && state.bubble)) commit({ open, bubble: open ? null : state.bubble })
  },
  /** open the popup and ask straight away, from a button next to the question */
  ask(action?: Request['action'], text?: string) {
    counter += 1
    commit({ open: true, bubble: null })
    handler?.({ n: counter, action, text })
  },
  /** the popup listens for requests while it is mounted */
  listen(f: (r: Request) => void) {
    handler = f
    return () => {
      if (handler === f) handler = null
    }
  },
  /**
   * Offer help in the speech bubble. It only shows while the popup is closed and the question on screen is not
   * timed, and within the limits in tips.ts. `page` marks a page's own tip, shown once a day and only while no
   * question is on screen. `urgent` is feedback on an answer, which may follow another bubble straight away.
   */
  offer(text: string, action?: TutorAction, page?: string, urgent = false) {
    const f = tutor.focus()
    if (state.open || f?.locked || (page && f) || !canTip(page, urgent)) return
    countTip(page)
    counter += 1
    commit({ bubble: { n: counter, text, action } })
  },
  dropBubble() {
    if (state.bubble) commit({ bubble: null })
  },
}

export const useTutor = () => useSyncExternalStore(tutor.subscribe, tutor.get)

/**
 * Show Alden the question on screen while this component is mounted. Pass null when there is nothing to show.
 * The focus is replaced whenever any of its fields change, and cleared on unmount.
 */
export function useTutorFocus(f: Focus | null) {
  const key = f?.key
  const sig = f && JSON.stringify([f.key, f.where, f.tries ?? NO_TRIES, !!f.open, !!f.locked, f.method?.id ?? null])
  useEffect(() => {
    if (!f) return
    tutor.setPage(f)
    // f is read through sig, which holds everything the popup reacts to
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig])
  useEffect(() => {
    if (!key) return
    return () => tutor.leave(key)
  }, [key])
}
