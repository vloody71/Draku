/**
 * Starting levels at sign-up. The player says how far along they are in each subject and we take their word for it,
 * with no test. The zones below the level they pick count as passed, exactly as a test-out would clear them, so those
 * units are open and the path starts where they say they are. Earlier lessons stay open for anyone who wants them.
 */
import { zoneInfo, zoneKey, type Course, type Zone, type ZoneInfo } from './course'
import { FIGURES } from './figures'
import { MATH } from './methods'
import { PROB } from './prob'
import { NUMBERS } from './sequences'
import { store } from './store'

/** the subjects a player can start further along in, the ones that teach skills they may already have */
export const PLACEABLE: { course: Course; name: string }[] = [
  { course: MATH, name: 'Quick maths' },
  { course: PROB, name: 'Probability' },
  { course: NUMBERS, name: 'Number sequences' },
  { course: FIGURES, name: 'Figure patterns' },
]

export type LevelId = 'beginner' | 'intermediate' | 'advanced'

/** the levels on offer, each opening the first `opens` zones of a course. Advanced starts at Hard, never past it */
export const LEVELS: { id: LevelId; name: string; opens: number }[] = [
  { id: 'beginner', name: 'Beginner', opens: 0 },
  { id: 'intermediate', name: 'Intermediate', opens: 1 },
  { id: 'advanced', name: 'Advanced', opens: 2 },
]

const levelOf = (id: LevelId) => LEVELS.find((l) => l.id === id)!

/** the zones a level opens in a course */
export const levelZones = (c: Course, level: LevelId): Zone[] => c.zones.slice(0, levelOf(level).opens).map((z) => z.id)

/** the zone a player at this level starts in */
export const levelStart = (c: Course, level: LevelId): ZoneInfo => c.zones[Math.min(levelOf(level).opens, c.zones.length - 1)]

/**
 * Keep the level picked for a subject: its opened zones count as passed tests, and its rating rises to the level of
 * the last zone opened. Picking a level isn't training, so it adds no day to the streak and no energy for the
 * dragon. Nothing changes for a beginner, or for zones already passed.
 */
export function keepLevel(c: Course, level: LevelId, name: string) {
  const opened = levelZones(c, level)
  if (opened.length === 0) return
  const s = store.get()
  const keys = opened.map((z) => zoneKey(c, z)).filter((k) => !s.zoneTests.includes(k))
  if (keys.length === 0) return
  const delta = Math.max(0, zoneInfo(c, opened[opened.length - 1]).rating - s.elo[c.skill])
  store.record(c.skill, delta, { kind: 'test', label: `Starting level · ${name} · ${levelOf(level).name}` }, { zoneTests: [...s.zoneTests, ...keys] }, false)
}
