/**
 * A course's path as plain data, the lessons in order with special nodes between them.
 *
 * Each zone has its lessons in course order, with a practice node after every third lesson over those three.
 * A zone with 6+ lessons also gets a speed drill straight after the practice node nearest its middle, over every
 * lesson of the zone before it. After the last lesson comes a bot match over all of the zone's lessons, then the
 * checkpoint (the zone's test-out) at the end.
 *
 * A special node opens once every lesson before it in its zone is passed, or once its zone has been cleared by a
 * test. The checkpoint is open on any open zone, so it doubles as the test-out. Node ids are stable strings such
 * as "math:easy:practice:1", used as keys for saved progress.
 */
import { rate, type Player } from './rating'
import { lessonDone, lessonState, methodsIn, zoneCleared, zoneInfo, zoneKey, zoneOpen, type Course, type Method, type Progress, type Zone } from './course'
import { BOTS, type Bot } from './dragon'

export type SpecialKind = 'practice' | 'speed' | 'bot' | 'checkpoint'
export type NodeKind = 'lesson' | SpecialKind

interface NodeBase {
  /** stable id, e.g. "math:easy:practice:1" */
  id: string
  zone: Zone
  /** where its questions come from, the lesson's own method or the lessons it goes over */
  methods: Method[]
}

export interface LessonNode extends NodeBase {
  kind: 'lesson'
  method: Method
}

export interface SpecialNode extends NodeBase {
  kind: SpecialKind
  /** numbered within the zone (practice 1, 2, 3), 1 for the others */
  n: number
  /** lessons that must be passed before it opens */
  needs: Method[]
}

export type PathNode = LessonNode | SpecialNode

export const PRACTICE_EVERY = 3
export const PRACTICE_SIZE = 8
export const SPEED_MIN_LESSONS = 6
export const SPEED_SIZE = 10
export const JUMP_SIZE = 15
export const JUMP_PASS = 12
/** share right that marks a practice or speed drill as done */
export const NODE_PASS = 0.7
/** how many questions a bot match counts as when it is rated, since the race is one result */
export const BOT_WEIGHT = 10

export const courseKey = (c: Course) => c.id ?? c.skill

/** where the speed drill goes in a zone of `lessons` lessons, after this many lessons or -1 for none */
export function speedAfter(lessons: number) {
  if (lessons < SPEED_MIN_LESSONS) return -1
  return PRACTICE_EVERY * Math.max(1, Math.round(lessons / (2 * PRACTICE_EVERY)))
}

/** every node of the course's path, in order */
export function buildPath(c: Course): PathNode[] {
  const key = courseKey(c)
  const out: PathNode[] = []
  for (const z of c.zones) {
    const list = methodsIn(c, z.id)
    if (list.length === 0) continue
    const speed = speedAfter(list.length)
    list.forEach((m, i) => {
      out.push({ kind: 'lesson', id: `${key}:${z.id}:lesson:${m.id}`, zone: z.id, method: m, methods: [m] })
      const done = i + 1
      if (done % PRACTICE_EVERY === 0) {
        const n = done / PRACTICE_EVERY
        out.push({
          kind: 'practice',
          id: `${key}:${z.id}:practice:${n}`,
          zone: z.id,
          n,
          methods: list.slice(done - PRACTICE_EVERY, done),
          needs: list.slice(0, done),
        })
      }
      if (done === speed) out.push({ kind: 'speed', id: `${key}:${z.id}:speed`, zone: z.id, n: 1, methods: list.slice(0, done), needs: list.slice(0, done) })
    })
    out.push({ kind: 'bot', id: `${key}:${z.id}:bot`, zone: z.id, n: 1, methods: list, needs: list })
    out.push({ kind: 'checkpoint', id: `${key}:${z.id}:checkpoint`, zone: z.id, n: 1, methods: list, needs: [] })
  }
  return out
}

/* ------------------------------- state ------------------------------- */

export interface NodeStat {
  runs: number
  /** best share right (practice, speed) or best outcome (bot: 1 win, 0.5 draw, 0 loss) */
  best: number
}

export interface PathProgress extends Progress {
  nodes: Record<string, NodeStat>
}

export type NodeState = 'done' | 'open' | 'locked'

/** the best result that marks a special node done, a pass for drills and a win for a bot match */
export const doneAt = (kind: SpecialKind) => (kind === 'bot' ? 1 : NODE_PASS)

export function nodeState(c: Course, node: PathNode, p: PathProgress): NodeState {
  if (node.kind === 'lesson') return lessonState(c, node.method, p)
  const cleared = p.zoneTests.includes(zoneKey(c, node.zone))
  if (node.kind === 'checkpoint') return cleared ? 'done' : zoneOpen(c, node.zone, p) ? 'open' : 'locked'
  const stat = p.nodes[node.id]
  if (stat && stat.best >= doneAt(node.kind)) return 'done'
  if (!zoneOpen(c, node.zone, p)) return 'locked'
  return cleared || node.needs.every((m) => lessonDone(m.id, p)) ? 'open' : 'locked'
}

/**
 * The node the path points at, the first open node not yet done in the first zone that is open and not cleared.
 * Checkpoints are optional, so they never hold the pointer. With every open zone cleared it is the first open node
 * anywhere.
 */
export function currentNode(c: Course, p: PathProgress, nodes: PathNode[] = buildPath(c)): PathNode | undefined {
  const live = nodes.filter((n) => n.kind !== 'checkpoint' && nodeState(c, n, p) === 'open')
  const frontier = c.zones.find((z) => zoneOpen(c, z.id, p) && !zoneCleared(c, z.id, p))
  return (frontier && live.find((n) => n.zone === frontier.id)) ?? live[0]
}

/** what a node is called on the path and on a "Next" button */
export function nodeTitle(c: Course, node: PathNode) {
  switch (node.kind) {
    case 'lesson':
      return node.method.title
    case 'practice':
      return 'Practice'
    case 'speed':
      return 'Speed drill'
    case 'bot':
      return `Race ${botFor(zoneInfo(c, node.zone).rating).name}`
    case 'checkpoint':
      return `${zoneInfo(c, node.zone).name} checkpoint`
  }
}

/** the node after `id` on the path, if any */
export function nodeAfter(nodes: PathNode[], id: string): PathNode | undefined {
  const i = nodes.findIndex((n) => n.id === id)
  return i < 0 ? undefined : nodes[i + 1]
}

/** count of lessons in these zones not passed yet, the ones a test clearing those zones would skip */
export const unpassedIn = (c: Course, zones: Zone[], p: Progress) => zones.reduce((n, z) => n + methodsIn(c, z).filter((m) => !lessonDone(m.id, p)).length, 0)

/* ------------------------------- jumping ahead ------------------------------- */

/** zones a jump to `target` skips, every zone before it that is not cleared yet */
export function jumpSkips(c: Course, target: Zone, p: Progress): Zone[] {
  const i = c.zones.findIndex((z) => z.id === target)
  return c.zones
    .slice(0, Math.max(0, i))
    .filter((z) => !zoneCleared(c, z.id, p))
    .map((z) => z.id)
}

/** the methods a jump test draws on, everything in the zones it skips */
export const jumpMethods = (c: Course, skips: Zone[]) => c.methods.filter((m) => skips.includes(m.zone))

/** how hard a mixed test is on the rating scale, the average zone rating of its methods */
export function mixLevel(c: Course, methods: Method[]) {
  if (methods.length === 0) return c.zones[0].rating
  return Math.round(methods.reduce((n, m) => n + zoneInfo(c, m.zone).rating, 0) / methods.length)
}

/** zoneTests after a passed jump, with the skipped zones marked cleared */
export const jumpCleared = (c: Course, skips: Zone[], p: Progress) => [
  ...p.zoneTests,
  ...skips.map((z) => zoneKey(c, z)).filter((k) => !p.zoneTests.includes(k)),
]

export const jumpId = (c: Course, target: Zone) => `${courseKey(c)}:${target}:jump`

/* ------------------------------- timing ------------------------------- */

/** seconds per question for a steady player at the easy level of each course, later zones take longer */
const PACE: Record<string, number> = { math: 8, fermi: 35, tricks: 25, prob: 25, figures: 12, numbers: 15, memory: 18 }
const ZONE_PACE: Record<Zone, number> = { easy: 1, medium: 1.25, hard: 1.5, insane: 1.8 }

/** par seconds per question in this zone, what a steady player at the zone's level takes */
export const parPer = (c: Course, zone: Zone) => Math.round((PACE[courseKey(c)] ?? 15) * ZONE_PACE[zone])

/** par for a set of questions, lessons and practice with explanations get half as long again */
export const parFor = (c: Course, zone: Zone, questions: number, taught = false) => Math.round(parPer(c, zone) * questions * (taught ? 1.5 : 1))

/** the speed drill's clock is twice par, so par is a target and the clock is the limit */
export const speedLimit = (c: Course, zone: Zone) => 2 * parFor(c, zone, SPEED_SIZE)

/** "1:20" */
export function clock(seconds: number) {
  const s = Math.max(0, Math.round(seconds))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/* ------------------------------- bot match ------------------------------- */

/** the bot whose rating is nearest the zone's */
export const botFor = (rating: number): Bot => BOTS.reduce((a, b) => (Math.abs(b.elo - rating) < Math.abs(a.elo - rating) ? b : a))

/** race length, long enough for about ten answers at par, between 90 seconds and 3 minutes in steps of 15 */
export const raceSeconds = (c: Course, zone: Zone) => Math.min(180, Math.max(90, Math.round((10 * parPer(c, zone)) / 15) * 15))

/** the bot's average seconds per answer, par for the zone and quicker for a bot rated above it, slower below */
export const botPace = (c: Course, zone: Zone, bot: Bot) => parPer(c, zone) * 10 ** ((zoneInfo(c, zone).rating - bot.elo) / 1600)

/** rating at stake against a bot, shown before the match and worked out by the same engine that rates the result */
export function botStakes(me: Player, bot: Bot, repeats: number) {
  const at = (score: number) => rate({ activity: 'bot', level: bot.elo, score, questions: BOT_WEIGHT, repeats }, me).delta
  return { win: at(1), draw: at(0.5), loss: at(0) }
}
