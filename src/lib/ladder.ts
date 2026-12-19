/** The browser side of the ladder on the Ranks page. Off, like everything else on the server, until accounts are on. */
import { settled } from './account'
import { LADDER } from './dragon'
import type { Board, LadderSkill } from './ladder-format'

/** bots are listed under the players until this many real players have a place */
export const BOTS_UNTIL = 10

/** one skill's ladder, read once this player's own latest progress has reached the server */
export async function fetchBoard(skill: LadderSkill): Promise<Board> {
  await settled()
  const res = await fetch(`/api/ladder?skill=${skill}`, { credentials: 'include' })
  if (!res.ok) throw new Error(`ladder ${res.status}`)
  return (await res.json()) as Board
}

export type Joined = 'ok' | 'bad_name' | 'name_taken' | 'failed'

/** join under a public name, or change it once joined */
export async function joinLadder(name: string): Promise<Joined> {
  try {
    await settled()
    const res = await fetch('/api/ladder', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    if (res.ok) return 'ok'
    return res.status === 400 ? 'bad_name' : res.status === 409 ? 'name_taken' : 'failed'
  } catch {
    return 'failed'
  }
}

/** take the player off the ladder, true once their name and ratings are gone from it */
export const leaveLadder = () =>
  fetch('/api/ladder', { method: 'DELETE', credentials: 'include' })
    .then((r) => r.ok)
    .catch(() => false)

export interface Row {
  me: boolean
  /** null for a player without a place, who hasn't joined or hasn't played enough */
  pos: number | null
  name: string
  rating: number
  /** the rating the row's dragon is drawn for */
  peak: number
}

/**
 * The players to draw, best rating first. The player looking always sees themselves: from the server once they have
 * a place, otherwise from this browser and without one.
 */
export function ladderRows(board: Board | null, me: { name: string; rating: number; peak: number }): Row[] {
  const rows: Row[] = [...(board?.rows ?? [])]
  if (!rows.some((r) => r.me)) rows.push({ me: true, pos: null, ...me })
  // a sort keeps the server's order between equal ratings
  return rows.sort((a, b) => b.rating - a.rating)
}

/** the bots listed under the players, none once there are players enough to compare with */
export const ladderBots = (board: Board | null) => ((board?.players ?? 0) < BOTS_UNTIL ? LADDER : [])
