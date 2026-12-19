/**
 * What the ladder shows, and how ratings are read out of a saved game for it. Shared by the server and the Ranks
 * page, so like save-format.ts it has no browser code and needs nothing else to run.
 */
import type { SaveFile } from './save-format.js'

/** the skills with a ladder of their own, which are also the rating columns of the ladder table */
export const LADDER_SKILLS = ['math', 'prob', 'logic', 'patterns', 'memory'] as const
export type LadderSkill = (typeof LADDER_SKILLS)[number]

/** sessions on a skill before it gets a place, so a rating has been played for and not only picked at sign-up */
export const RANKED_AFTER = 3
/** places shown, a player further down still sees their own */
export const BOARD_SIZE = 50
export const NAME_MIN = 2
export const NAME_MAX = 18

/** no rating is under the app's own floor, and none this high can be reached by playing */
const LOWEST = 100
const HIGHEST = 2500
const START = 800

export interface LadderPlayer {
  pos: number
  name: string
  rating: number
  /** the best rating on any skill, which the player's dragon follows */
  peak: number
  me: boolean
}

export interface Board {
  /** everyone with a place on this skill, not only the ones in `rows` */
  players: number
  rows: LadderPlayer[]
  /** the name the player asking is listed under, null when they haven't joined */
  name: string | null
}

export interface LadderRatings {
  ratings: Record<LadderSkill, number | null>
  peak: number
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const asRating = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(HIGHEST, Math.max(LOWEST, v))) : null)

/** the ratings a save puts on the ladder. Saves come from the player's browser, so nothing in one is taken as read */
export function ratingsFrom(file: SaveFile | null): LadderRatings {
  const s = isObj(file?.data['draku:v1']) ? file.data['draku:v1'] : {}
  const elo = isObj(s.elo) ? s.elo : {}
  const practised = isObj(s.practised) ? s.practised : {}
  const ratings = Object.fromEntries(LADDER_SKILLS.map((k) => [k, Number(practised[k]) >= RANKED_AFTER ? asRating(elo[k]) : null]))
  const held = LADDER_SKILLS.map((k) => asRating(elo[k]) ?? START)
  return { ratings: ratings as LadderRatings['ratings'], peak: Math.max(asRating(s.peak) ?? START, ...held) }
}
