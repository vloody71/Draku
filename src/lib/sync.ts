/**
 * All of a player's progress as one file. It is what "Download my progress" saves and "Load progress" reads,
 * and the same object is what an account keeps on the server, so moving a guest's progress into a new account
 * is one upload.
 */
import { SAVE_KEYS, type SaveFile } from './save-format'

export { SAVE_KEYS, hasProgress, parseSave, type SaveFile } from './save-format'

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

/** write a save over this browser's progress. The page reloads afterwards so every part of the app reads it fresh */
export function restore(file: SaveFile, write: (k: string, v: string) => void = (k, v) => localStorage.setItem(k, v)) {
  for (const k of SAVE_KEYS) if (k in file.data) write(k, JSON.stringify(file.data[k]))
}

export const saveName = (at = Date.now()) => `draku-progress-${new Date(at).toISOString().slice(0, 10)}.json`
