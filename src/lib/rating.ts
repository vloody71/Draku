/**
 * How every activity moves a skill's rating.
 *
 * The core is Elo: the material has a level on the rating scale, and a result is compared with what a player
 * at your rating would be expected to score against it. Around that core sit the things a bare score misses:
 * how many questions the result rests on, how fast it was, whether hints were used, whether you just learned
 * something new, whether you are farming a lesson you already own, and whether you are still a new player.
 *
 * Every change comes back split into parts, so the app can say why the rating moved, not only by how much.
 * 1v1 battles against bots keep their own Glicko-1 update (see battle.ts); they feed the same rating.
 */
import type { Skill } from './store'

export type Activity =
  /** a lesson on the path: one new method, ten questions */
  | 'lesson'
  /** a mixed practice node on the path, over lessons already passed */
  | 'practice'
  /** a speed drill node: one zone's methods against the clock */
  | 'speed'
  /** a practice match against a bot on one zone's methods */
  | 'bot'
  /** a zone checkpoint (the test-out) */
  | 'checkpoint'
  /** a jump test that skips ahead several zones */
  | 'jump'
  /** timed training: sprints, rushes, interview rounds, figure sprints, grid recall */
  | 'sprint'
  /** one rated logic puzzle */
  | 'puzzle'
  /** one section of a Test prep mock */
  | 'mock'
  /** a question from the mistake review */
  | 'review'
  /** one part of the daily set: a few questions on one skill, the same for every player that day */
  | 'daily'

/** How far one result can move a rating, before the adjustments below. */
export const WEIGHT: Record<Activity, number> = {
  lesson: 18,
  practice: 16,
  speed: 14,
  bot: 22,
  checkpoint: 26,
  jump: 30,
  sprint: 20,
  puzzle: 24,
  mock: 26,
  review: 6,
  daily: 16,
}

export interface Performance {
  activity: Activity
  /** how hard the material is, on the rating scale: a zone's rating, a puzzle's, a bot's */
  level: number
  /** share answered right first time, 0 to 1 */
  score: number
  /** how many questions the score rests on */
  questions: number
  /** seconds taken, and the seconds a steady player at this level would take */
  seconds?: number
  par?: number
  /** hints asked for and solutions opened */
  helps?: number
  /** this run passes a lesson for the first time: a new method learned */
  newTheory?: boolean
  /** lessons a passed jump or checkpoint opens at once */
  unlocks?: number
  /** times this exact activity was finished before */
  repeats?: number
  /** the first time today this finishes a part of the daily set */
  daily?: boolean
}

/** What the engine needs to know about the player. */
export interface Player {
  rating: number
  /** sessions already recorded on this skill */
  sessions: number
  /** live day streak */
  streak: number
}

export interface Part {
  label: string
  value: number
}

export interface Change {
  delta: number
  parts: Part[]
}

/** The share of points a player at `rating` is expected to score against material at `level`. */
export const expectedScore = (rating: number, level: number) => 1 / (1 + 10 ** ((level - rating) / 400))

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

/** Players settle in over their first SETTLE sessions on a skill: until then a rating moves up to half as much again. */
export const SETTLE = 15
/** A pass mark: a result at or above it never costs rating. */
export const PASS = 0.7

/** The score after speed and help are taken into account. */
export function effectiveScore(p: Performance) {
  let s = p.score
  // up to five points of score for finishing well under par, down to five for dragging; only for a decent result
  if (p.seconds && p.par && p.score >= 0.5) s += clamp((p.par - p.seconds) / p.par, -1, 1) * 0.05
  // each hint or opened solution counts against the result
  s -= (p.helps ?? 0) * 0.04
  return clamp(s, 0, 1)
}

/** Bonus for a method learned for the first time: harder material teaches more. */
export const theoryBonus = (level: number) => Math.round(clamp(5 + (level - 800) / 60, 5, 14))

export function rate(p: Performance, me: Player): Change {
  const k = WEIGHT[p.activity]
  const score = effectiveScore(p)
  // one question is weak evidence, a 40-question section is strong evidence
  const confidence = clamp(Math.sqrt(p.questions / 10), 0.45, 1.3)
  const settling = 1 + 0.5 * Math.max(0, 1 - me.sessions / SETTLE)
  let result = k * confidence * settling * (score - expectedScore(me.rating, p.level))
  // the same activity again and again earns less each time, so farming one easy lesson stops paying
  if (result > 0 && p.repeats) result /= 1 + 0.35 * p.repeats
  // one bad session can cost at most a little over half a lesson's worth
  result = Math.max(result, -k * 0.6)
  let value = Math.round(result)
  // a passing result never costs rating, and a pass you were not expected to make always gains
  if (p.score >= PASS) value = Math.max(value, p.activity === 'review' ? 0 : 1)

  const parts: Part[] = [{ label: 'Result against the level', value }]
  if (p.newTheory) parts.push({ label: 'New method learned', value: theoryBonus(p.level) })
  if (p.unlocks && p.score >= PASS) parts.push({ label: `${p.unlocks} ${p.unlocks === 1 ? 'lesson' : 'lessons'} skipped`, value: Math.min(30, 2 * p.unlocks) })
  if (p.daily) parts.push({ label: 'Daily challenge', value: 3 })
  const before = parts.reduce((n, x) => n + x.value, 0)
  if (before > 0 && me.streak >= 3) parts.push({ label: `${me.streak}-day streak`, value: Math.min(5, Math.floor(me.streak / 3)) })

  return { delta: parts.reduce((n, x) => n + x.value, 0), parts: parts.filter((x, i) => i === 0 || x.value !== 0) }
}

/**
 * For results measured as a performance rating (a sprint's answers per minute, a grid-recall level) rather than
 * a share right: compare that performance with the player's own rating. Playing exactly at your rating is
 * neutral; well above it pays, well below it costs.
 */
export const fromPerformance = (perf: number, rating: number) => ({ level: rating, score: expectedScore(perf, rating) })

/** "+12" or "-4". */
export const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`)

/** For screens that show a skill's colour without CSS: the same values as the --c-* tokens. */
export const SKILL_COLOR: Record<Skill, string> = {
  math: '#f2a541',
  prob: '#35c2a5',
  logic: '#a585f7',
  patterns: '#4da3f5',
  memory: '#f26b9a',
}
