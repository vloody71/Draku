/**
 * All of a player's progress as one file. It is what "Download my progress" saves and "Load progress" reads today,
 * and the same object is what an account will keep on the server (see docs/accounts.md), so moving a guest's
 * progress into a new account is one upload.
 */

/** the saved keys that are progress, the AI usage counter and tip settings stay with the browser */
export const SAVE_KEYS = ['draku:v1', 'draku:mistakes:v1', 'draku:mocks:v1'] as const

export interface SaveFile {
  app: 'draku'
  version: 1
  /** when it was made, ms since epoch */
  at: number
  data: Partial<Record<(typeof SAVE_KEYS)[number], unknown>>
}

/** everything saved in this browser, as parsed JSON */
export function snapshot(read: (k: string) => string | null = (k) => localStorage.getItem(k)): SaveFile {
  const data: SaveFile['data'] = {}
  for (const k of SAVE_KEYS) {
    try {
      const raw = read(k)
      if (raw !== null) data[k] = JSON.parse(raw)
    } catch {
      /* a broken entry is left out instead of stopping the download */
    }
  }
  return { app: 'draku', version: 1, at: Date.now(), data }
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

/** write a save over this browser's progress. The page reloads afterwards so every part of the app reads it fresh */
export function restore(file: SaveFile, write: (k: string, v: string) => void = (k, v) => localStorage.setItem(k, v)) {
  for (const k of SAVE_KEYS) if (k in file.data) write(k, JSON.stringify(file.data[k]))
}

export const saveName = (at = Date.now()) => `draku-progress-${new Date(at).toISOString().slice(0, 10)}.json`
