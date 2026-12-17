/**
 * The shape of a progress file and the check that reads one back. It has no browser code in it, so the server
 * checks an upload with exactly the rules the app uses when it loads a file.
 */

/** the saved keys that are progress, the AI usage counter and tip settings stay with the browser */
export const SAVE_KEYS = ['draku:v1', 'draku:mistakes:v1', 'draku:mocks:v1'] as const

/** set when the player resets saved data from the recovery screen, so a signed-in browser's fresh start replaces the account's copy */
export const RESET_KEY = 'draku:reset:v1'

export interface SaveFile {
  app: 'draku'
  version: 1
  /** when it was made, ms since epoch */
  at: number
  data: Partial<Record<(typeof SAVE_KEYS)[number], unknown>>
}

/** a file read back in, null unless it is a DRAKU save with at least one known key */
export function parseSave(text: string): SaveFile | null {
  try {
    const v = JSON.parse(text) as Partial<SaveFile>
    if (!v || v.app !== 'draku' || v.version !== 1 || !v.data || typeof v.data !== 'object') return null
    const data: SaveFile['data'] = {}
    for (const k of SAVE_KEYS) if (k in v.data) data[k] = (v.data as Record<string, unknown>)[k]
    return Object.keys(data).length ? { app: 'draku', version: 1, at: Number(v.at) || 0, data } : null
  } catch {
    return null
  }
}

/** true when a save holds real progress, not just the defaults a fresh browser writes on its first visit */
export function hasProgress(file: SaveFile | null): boolean {
  const s = file?.data['draku:v1'] as { sessions?: number; lessons?: object; history?: unknown[] } | undefined
  if (!s || typeof s !== 'object') return false
  return (s.sessions ?? 0) > 0 || Object.keys(s.lessons ?? {}).length > 0 || (s.history?.length ?? 0) > 0
}
