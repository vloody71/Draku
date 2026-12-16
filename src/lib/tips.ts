/**
 * How often Alden's speech bubble may pop up. At most one a minute and eight a day, a page's own tip once a day,
 * none after three dismissals in a day, and none at all once the student turns tips off.
 */
import { dayKey } from './store'

const KEY = 'draku:alden:tips:v1'
const GAP = 60_000
const PER_DAY = 8
const DISMISSALS = 3

interface Tips {
  day: string
  shown: number
  dismissed: number
  /** pages whose own tip was shown today */
  pages: string[]
  /** off until turned back on, kept across days */
  quiet: boolean
}

let last = 0

function read(): Tips {
  const fresh: Tips = { day: dayKey(), shown: 0, dismissed: 0, pages: [], quiet: false }
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Tips | null
    if (!v) return fresh
    return v.day === fresh.day ? { ...fresh, ...v } : { ...fresh, quiet: !!v.quiet }
  } catch {
    return fresh
  }
}

function write(v: Tips) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v))
  } catch {
    /* tips still follow the limits for this visit */
  }
}

export const quiet = () => read().quiet
export const setQuiet = (on: boolean) => write({ ...read(), quiet: on })

/** whether a bubble may show now, and for a page's own tip whether that page has had it today. `urgent` (feedback on an answer) skips the gap */
export function canTip(page?: string, urgent = false) {
  const v = read()
  if (v.quiet || v.shown >= PER_DAY || v.dismissed >= DISMISSALS || (!urgent && Date.now() - last < GAP)) return false
  return !page || !v.pages.includes(page)
}

export function countTip(page?: string) {
  last = Date.now()
  const v = read()
  write({ ...v, shown: v.shown + 1, pages: page ? [...v.pages, page] : v.pages })
}

export const dismissTip = () => {
  const v = read()
  write({ ...v, dismissed: v.dismissed + 1 })
}
