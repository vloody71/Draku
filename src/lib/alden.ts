/**
 * The browser side of Alden: call the server function when one is configured, and fall back to the built-in
 * explanation whenever it is missing, slow, over its limit or failing. Every reply says which of the two it is.
 */
import { dayKey } from './store'
import { LIMITS, builtIn, type TutorAction, type TutorContext } from './tutor'

/** The address of the server function. A public URL, not a secret: the model credentials stay on the server. */
const URL = (import.meta.env.VITE_TUTOR_URL as string | undefined)?.replace(/\/$/, '')
export const aldenLive = !!URL

export interface Reply {
  text: string
  source: 'model' | 'builtin'
  /** why the built-in explanation was used, when a model was expected */
  note?: string
}

const KEY = 'draku:alden:v1'

function usedToday(): number {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { day: string; n: number } | null
    return v && v.day === dayKey() ? v.n : 0
  } catch {
    return 0
  }
}

function countOne() {
  try {
    localStorage.setItem(KEY, JSON.stringify({ day: dayKey(), n: usedToday() + 1 }))
  } catch {
    /* the server keeps its own limits */
  }
}

export async function askAlden(ctx: TutorContext, action: TutorAction): Promise<Reply> {
  const local = (note?: string): Reply => ({ text: builtIn(ctx, action), source: 'builtin', note })
  if (!URL) return local()
  if (usedToday() >= LIMITS.perDay) return local('Daily limit for the AI mentor reached.')
  const stop = new AbortController()
  const timer = setTimeout(() => stop.abort(), 15000)
  try {
    const res = await fetch(`${URL}/api/tutor`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...ctx }),
      signal: stop.signal,
    })
    if (res.status === 429) return local('The AI mentor is busy right now.')
    if (!res.ok) return local('The AI mentor could not answer.')
    const data = (await res.json()) as { text?: unknown }
    if (typeof data.text !== 'string' || !data.text.trim()) return local('The AI mentor could not answer.')
    countOne()
    return { text: data.text.trim().slice(0, LIMITS.reply), source: 'model' }
  } catch {
    return local('The AI mentor could not be reached.')
  } finally {
    clearTimeout(timer)
  }
}
