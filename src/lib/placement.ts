/**
 * The placement test at sign-up. For each subject it climbs the zones, a few questions at a time, and stops at the
 * first zone the player does not pass. Every zone passed on the way is cleared, exactly as its test-out would clear
 * it, so the units a player already knows are open and the path starts where they are.
 */
import type { About } from './about'
import { mathsHeavy } from './about'
import { made, zoneInfo, zoneKey, type Course, type Item, type Zone } from './course'
import { FIGURES } from './figures'
import { MATH } from './methods'
import { courseKey } from './path'
import { PROB } from './prob'
import { NUMBERS } from './sequences'
import { store, type GoalId } from './store'

/** questions asked in each zone, and how many of them pass it */
export const PLACE_SIZE = 3
export const PLACE_PASS = 2

/** the subjects placement can test, the ones that teach skills a player may already have */
export const PLACEABLE: { course: Course; name: string }[] = [
  { course: MATH, name: 'Quick maths' },
  { course: PROB, name: 'Probability' },
  { course: NUMBERS, name: 'Number sequences' },
  { course: FIGURES, name: 'Figure patterns' },
]

/** the subjects ticked to start with, from the goal and how much maths the player has done */
export function suggested(goal: GoalId | 'skipped' | null, about: Pick<About, 'field'> | null): string[] {
  const byGoal: Record<GoalId, string[]> = {
    numerical: ['math'],
    quant: ['math', 'prob'],
    abstract: ['numbers', 'figures'],
    general: ['math', 'numbers'],
  }
  const picked = new Set(goal && goal !== 'skipped' ? byGoal[goal] : ['math'])
  if (about && mathsHeavy(about)) picked.add('math').add('prob')
  return PLACEABLE.map((p) => courseKey(p.course)).filter((k) => picked.has(k))
}

/** one question from a random lesson of the zone */
export function placeItem(c: Course, zone: Zone): Item {
  const list = c.methods.filter((m) => m.zone === zone)
  return made(list[Math.floor(Math.random() * list.length)])
}

/** the zones cleared by a run of zone scores taken in order, which stop at the first one below the pass mark */
export function clearedBy(c: Course, scores: number[]): Zone[] {
  const out: Zone[] = []
  for (let i = 0; i < scores.length && i < c.zones.length; i++) {
    if (scores[i] < PLACE_PASS) break
    out.push(c.zones[i].id)
  }
  return out
}

/**
 * Keep a subject's placement: its cleared zones count as passed tests, and its rating rises to the level of the
 * last zone cleared, since a player who clears it is at least that good. Nothing changes when no zone was cleared.
 */
export function keepPlacement(c: Course, cleared: Zone[], name: string) {
  if (cleared.length === 0) return
  const s = store.get()
  const keys = cleared.map((z) => zoneKey(c, z)).filter((k) => !s.zoneTests.includes(k))
  const level = zoneInfo(c, cleared[cleared.length - 1]).rating
  const delta = Math.max(0, level - s.elo[c.skill])
  store.record(
    c.skill,
    delta,
    { kind: 'test', label: `Placement · ${name} · ${cleared.length} ${cleared.length === 1 ? 'zone' : 'zones'} opened` },
    {
      zoneTests: [...s.zoneTests, ...keys],
    },
  )
}
