import { useSyncExternalStore } from 'react'
import type { About } from './about'
import type { Item, LessonStat } from './course'
import { stageFor } from './dragon'
import { DEFAULT_LOOK, type Look } from './looks'
import { rate, type Change, type Part, type Performance } from './rating'

export type Skill = 'math' | 'prob' | 'logic' | 'patterns' | 'memory'
export const SKILLS: { id: Skill; name: string; path: string }[] = [
  { id: 'math', name: 'Quick maths', path: '/app/math' },
  { id: 'prob', name: 'Probability', path: '/app/probability' },
  { id: 'logic', name: 'Logic', path: '/app/logic' },
  { id: 'patterns', name: 'Patterns', path: '/app/patterns' },
  { id: 'memory', name: 'Memory', path: '/app/memory' },
]

/** the parts of today's set, one per skill */
export type DailyId = Skill

/** one answer in today's set, what was given (typed text, the option picked or 'skipped') and whether it was right */
export interface DailyAnswer {
  given: string | number
  right: boolean
}

/** today's set with its UTC day, the parts finished and every answer so far, by part */
export interface Daily {
  day: string
  done: DailyId[]
  answers: Partial<Record<DailyId, DailyAnswer[]>>
  /** the questions of each part that was started, so an update to the app mid-day cannot put other questions under saved answers */
  items?: Partial<Record<DailyId, Item[]>>
}

/** the daily challenges, short games next to the set, the same for every player on a UTC day */
export type ChallengeId = 'target' | 'order' | 'chance'
export const CHALLENGE_IDS: ChallengeId[] = ['target', 'order', 'chance']

/** how a finished challenge went, 0 to 3 stars and a line saying what happened */
export interface ChallengeResult {
  stars: number
  text: string
}

/** the challenges finished on one UTC day */
export interface Challenges {
  day: string
  done: Partial<Record<ChallengeId, ChallengeResult>>
}

export interface HistoryItem {
  t: number
  kind: 'sprint' | 'battle' | 'logic' | 'patterns' | 'memory' | 'lesson' | 'test' | 'review' | 'path' | 'daily'
  label: string
  delta: number
  /** why the rating moved, when the rating engine worked it out */
  parts?: Part[]
  skill?: Skill
}

/** progress on a special node of a path (practice, speed drill, bot match), keyed by node id */
export interface NodeStat {
  runs: number
  /** best share right from 0 to 1, or for a bot match the best outcome (1 win, 0.5 draw, 0 loss) */
  best: number
}

export type SocialId = 'instagram' | 'tiktok' | 'x' | 'youtube' | 'discord' | 'linkedin' | 'github'

export interface Profile {
  bio: string
  /** handles or links, as the player typed them */
  socials: Partial<Record<SocialId, string>>
  /** the subject whose colour the profile card wears */
  accent: Skill | null
  /** local day of the first visit */
  since: string
}

export interface State {
  name: string
  elo: Record<Skill, number>
  bestSprint: number
  bestPatterns: number
  bestMemory: number
  sprints: number
  wins: number
  losses: number
  solved: string[]
  attempted: string[]
  streak: { day: string; count: number }
  daily: Daily
  challenges: Challenges
  history: HistoryItem[]
  waitlist: string[]
  /** progress on every course, keyed by method id */
  lessons: Record<string, LessonStat>
  /** zones cleared by a test-out, as "<course id or skill>:<zone>" */
  zoneTests: string[]
  /** best net score on the 80-question numerical test */
  bestFirm: number | null
  /** best score on the probability interview round */
  bestRound: number | null
  /** best score on the figure sprint */
  bestFigures: number | null
  /** best estimation round, questions right */
  bestFermi: number | null
  /** what the player called their dragon, empty until they choose */
  dragonName: string
  /** sessions recorded on each day, keyed by local YYYY-MM-DD, for the last DAYS_KEPT days */
  days: Record<string, number>
  /** rating after each session per skill, oldest first, the last TRAIL_KEPT points */
  trail: Partial<Record<Skill, number[]>>
  /** every session ever recorded */
  sessions: number
  bestStreak: number
  /** best overall percentage in each mock assessment, by mock id */
  mocks: Record<string, number>
  /** rated battles finished on each skill */
  battles: Partial<Record<Skill, number>>
  /** Glicko rating deviation of each skill's battle rating, how unsettled it still is */
  rd: Partial<Record<Skill, number>>
  /** the highest rating any skill has reached, the dragon's stage follows this so a lost battle never shrinks it */
  peak: number
  /** the dragon stage the player has been shown, the evolution screen opens when the peak moves past it */
  stageSeen: number
  /** what the player said they are training for, one or more, 'skipped' when they chose not to say, null before they are asked */
  goal: GoalId[] | 'skipped' | null
  /** sessions recorded on each skill, for the rating engine as new players' ratings move faster */
  practised: Partial<Record<Skill, number>>
  /** special path nodes (practice, speed drills, bot matches) */
  nodes: Record<string, NodeStat>
  profile: Profile
  /** the sign-up answers, null until they are given, 'skipped' when the player chose not to */
  about: About | 'skipped' | null
  /** Alden's skin and the app's colour theme */
  look: Look
}

export type GoalId = 'numerical' | 'quant' | 'abstract' | 'general'

export const DAYS_KEPT = 200
export const TRAIL_KEPT = 60

const KEY = 'draku:v1'
export const START_ELO = 800

const fresh = (): State => ({
  name: 'You',
  elo: { math: START_ELO, prob: START_ELO, logic: START_ELO, patterns: START_ELO, memory: START_ELO },
  bestSprint: 0,
  bestPatterns: 0,
  bestMemory: 0,
  sprints: 0,
  wins: 0,
  losses: 0,
  solved: [],
  attempted: [],
  streak: { day: '', count: 0 },
  daily: { day: '', done: [], answers: {} },
  challenges: { day: '', done: {} },
  history: [],
  waitlist: [],
  lessons: {},
  zoneTests: [],
  bestFirm: null,
  bestRound: null,
  bestFigures: null,
  bestFermi: null,
  dragonName: '',
  days: {},
  trail: {},
  sessions: 0,
  bestStreak: 0,
  mocks: {},
  battles: {},
  rd: {},
  peak: START_ELO,
  stageSeen: 0,
  goal: null,
  practised: {},
  nodes: {},
  profile: { bio: '', socials: {}, accent: null, since: dayKey() },
  about: null,
  look: DEFAULT_LOOK,
})

/** a rating line that ends on the rating held now, as earlier builds left review gains off it */
function joined(trail: State['trail'] | undefined, elo: State['elo']): State['trail'] {
  const out = { ...trail }
  for (const k of Object.keys(out) as Skill[]) {
    const line = out[k]
    if (line?.length && line[line.length - 1] !== elo[k]) out[k] = [...line, elo[k]].slice(-TRAIL_KEPT)
  }
  return out
}

/*
 * checks for saved values, each gives back the value when it has the right type and the fallback when it does not,
 * so one hand-edited or half-written field cannot break the app on every visit
 */
type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const num = (v: unknown, d: number) => (isNum(v) ? v : d)
const str = (v: unknown, d: string) => (isStr(v) ? v : d)
const numOrNull = (v: unknown) => (isNum(v) ? v : null)
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isStr) : [])
const numbers = (v: unknown): number[] => (Array.isArray(v) ? v.filter(isNum) : [])
const objects = (v: unknown): Obj[] => (Array.isArray(v) ? v.filter(isObj) : [])
/** the entries of a saved map whose values pass `check`, each turned into its clean form */
function entries<T>(v: unknown, check: (x: unknown) => T | undefined): Record<string, T> {
  const out: Record<string, T> = {}
  if (!isObj(v)) return out
  for (const [k, x] of Object.entries(v)) {
    const ok = check(x)
    if (ok !== undefined) out[k] = ok
  }
  return out
}
const numEntry = (x: unknown) => (isNum(x) ? x : undefined)
const isSkill = (v: unknown): v is Skill => SKILLS.some((k) => k.id === v)
const GOALS: GoalId[] = ['numerical', 'quant', 'abstract', 'general']
/** the saved goals in their usual order, a save from when only one could be picked holds it as plain text */
function goals(v: unknown): State['goal'] {
  if (v === 'skipped') return v
  const picked = Array.isArray(v) ? v : [v]
  const known = GOALS.filter((g) => picked.includes(g))
  return known.length ? known : null
}

function parts(v: unknown): Part[] | undefined {
  if (!Array.isArray(v)) return undefined
  return v.filter((p): p is Part => isObj(p) && isStr(p.label) && isNum(p.value))
}

function historyItem(h: Obj): HistoryItem | null {
  if (!isNum(h.t) || !isStr(h.kind) || !isStr(h.label) || !isNum(h.delta)) return null
  const item: HistoryItem = { t: h.t, kind: h.kind as HistoryItem['kind'], label: h.label, delta: h.delta }
  const p = parts(h.parts)
  if (p) item.parts = p
  if (isSkill(h.skill)) item.skill = h.skill
  return item
}

function lessonStat(x: unknown): LessonStat | undefined {
  if (!isObj(x)) return undefined
  const stat: LessonStat = { runs: num(x.runs, 0), best: num(x.best, 0), bestTime: numOrNull(x.bestTime) }
  if (typeof x.bonus === 'boolean') stat.bonus = x.bonus
  return stat
}

const nodeStat = (x: unknown): NodeStat | undefined => (isObj(x) ? { runs: num(x.runs, 0), best: num(x.best, 0) } : undefined)

const dailyAnswer = (a: Obj): DailyAnswer | null =>
  (isStr(a.given) || isNum(a.given)) && typeof a.right === 'boolean' ? { given: a.given, right: a.right } : null

function daily(v: unknown, base: Daily): Daily {
  // dailies saved before the shared set (no answers) ticked other activities on a local day, so start the set clean
  if (!isObj(v) || !isObj(v.answers)) return base
  const out: Daily = {
    day: str(v.day, base.day),
    done: strings(v.done) as DailyId[],
    answers: entries(v.answers, (x) =>
      Array.isArray(x)
        ? objects(x)
            .map(dailyAnswer)
            .filter((a) => a !== null)
        : undefined,
    ),
  }
  if (isObj(v.items)) out.items = entries(v.items, savedItems)
  return out
}

function challenges(v: unknown, base: Challenges): Challenges {
  if (!isObj(v)) return base
  const done: Challenges['done'] = {}
  if (isObj(v.done))
    for (const id of CHALLENGE_IDS) {
      const r = v.done[id]
      if (isObj(r) && isNum(r.stars) && isStr(r.text)) done[id] = { stars: Math.max(0, Math.min(3, Math.round(r.stars))), text: r.text }
    }
  return { day: str(v.day, base.day), done }
}

/** whether a saved question has every field drawing it needs, with each optional field of the right type */
function isItem(x: unknown): x is Item {
  if (!isObj(x) || !isStr(x.text) || !isNum(x.answer) || !Array.isArray(x.steps) || !x.steps.every(isStr)) return false
  const optional = (v: unknown, ok: (v: unknown) => boolean) => v === undefined || ok(v)
  const strList = (v: unknown) => Array.isArray(v) && v.every(isStr)
  const trap = (t: unknown) => isObj(t) && isNum(t.value) && isStr(t.say)
  return (
    optional(x.show, isStr) &&
    optional(x.tol, isNum) &&
    optional(x.within, isNum) &&
    optional(x.from, isStr) &&
    optional(x.choices, strList) &&
    optional(x.traps, (v) => Array.isArray(v) && v.every(trap)) &&
    optional(x.figure, (f) => isObj(f) && isNum(f.cols) && Array.isArray(f.tiles) && f.tiles.every((t) => t === null || isTile(t))) &&
    optional(x.options, (v) => Array.isArray(v) && v.every(isTile)) &&
    optional(x.study, (s) => isObj(s) && isNum(s.seconds) && isStr(s.style) && optional(s.lines, strList) && optional(s.tile, isTile))
  )
}

/** a picture tile, a shape or a grid of dots */
function isTile(t: unknown): boolean {
  if (!isObj(t)) return false
  if (t.kind === 'shape') return isStr(t.shape) && isNum(t.n) && isNum(t.rot) && isStr(t.fill)
  return t.kind === 'dots' && isNum(t.side) && Array.isArray(t.on) && t.on.every(isNum)
}

/**
 * the questions saved for one part of the day's set. Answers are matched to them by position, so one broken
 * question drops the whole list and the part draws its questions again, the answers given are kept
 */
const savedItems = (x: unknown): Item[] | undefined => (Array.isArray(x) && x.every(isItem) ? x : undefined)

function about(v: unknown): State['about'] {
  if (v === 'skipped') return v
  if (!isObj(v) || !isStr(v.stage) || !isStr(v.day)) return null
  const out: About = { stage: v.stage as About['stage'], day: v.day }
  if (isStr(v.year)) out.year = v.year
  if (isStr(v.field)) out.field = v.field as About['field']
  return out
}

/**
 * read saved data over the defaults so saves from older builds keep working. Every field is type checked, a value
 * of the wrong type falls back to its default and the valid ones around it are kept
 */
export function hydrate(raw: string | null): State {
  const base = fresh()
  if (!raw) return base
  try {
    const saved: unknown = JSON.parse(raw)
    if (!isObj(saved)) return base
    // the local puzzle of the day is part of the shared daily set now
    delete saved.dailyPuzzle
    // the dragon used to have energy
    delete saved.energy
    const savedElo = isObj(saved.elo) ? saved.elo : {}
    const elo = Object.fromEntries(SKILLS.map((k) => [k.id, num(savedElo[k.id], base.elo[k.id])])) as State['elo']
    const streak = isObj(saved.streak) ? { day: str(saved.streak.day, base.streak.day), count: num(saved.streak.count, base.streak.count) } : base.streak
    const profile = isObj(saved.profile) ? saved.profile : {}
    const look = isObj(saved.look) ? saved.look : {}
    // saves from before the peak was tracked, the best rating held now is the least it can have been
    const best = Math.max(num(saved.peak, 0), ...Object.values(elo))
    const stageNow = stageFor(best).id
    const checked: State = {
      name: str(saved.name, base.name),
      elo,
      bestSprint: num(saved.bestSprint, base.bestSprint),
      bestPatterns: num(saved.bestPatterns, base.bestPatterns),
      bestMemory: num(saved.bestMemory, base.bestMemory),
      sprints: num(saved.sprints, base.sprints),
      wins: num(saved.wins, base.wins),
      losses: num(saved.losses, base.losses),
      solved: strings(saved.solved),
      attempted: strings(saved.attempted),
      streak,
      daily: daily(saved.daily, base.daily),
      challenges: challenges(saved.challenges, base.challenges),
      history: objects(saved.history)
        .map(historyItem)
        .filter((h) => h !== null),
      waitlist: strings(saved.waitlist),
      lessons: entries(saved.lessons, lessonStat),
      zoneTests: strings(saved.zoneTests),
      bestFirm: numOrNull(saved.bestFirm),
      bestRound: numOrNull(saved.bestRound),
      bestFigures: numOrNull(saved.bestFigures),
      bestFermi: numOrNull(saved.bestFermi),
      dragonName: str(saved.dragonName, base.dragonName),
      days: entries(saved.days, numEntry),
      trail: joined(
        Object.fromEntries(Object.entries(entries(saved.trail, (x) => (Array.isArray(x) ? numbers(x) : undefined))).filter(([k]) => isSkill(k))),
        elo,
      ),
      sessions: num(saved.sessions, base.sessions),
      // saves from before the counters existed, the best streak is at least the current one
      bestStreak: Math.max(num(saved.bestStreak, 0), streak.count),
      mocks: entries(saved.mocks, numEntry),
      battles: entries(saved.battles, numEntry),
      rd: entries(saved.rd, numEntry),
      peak: best,
      // a save from before evolutions were shown has seen the stage it is on, so nothing pops up on the first open
      stageSeen: Math.max(0, Math.min(stageNow, Math.floor(num(saved.stageSeen, stageNow)))),
      goal: goals(saved.goal),
      practised: entries(saved.practised, numEntry),
      nodes: entries(saved.nodes, nodeStat),
      profile: {
        bio: str(profile.bio, base.profile.bio),
        socials: entries(profile.socials, (x) => (isStr(x) ? x : undefined)),
        accent: isSkill(profile.accent) ? profile.accent : base.profile.accent,
        since: str(profile.since, base.profile.since),
      },
      about: about(saved.about),
      look: { skin: str(look.skin, base.look.skin) as Look['skin'], theme: str(look.theme, base.look.theme) as Look['theme'] },
    }
    // fields this build does not know are carried along untouched, as before
    return { ...saved, ...checked }
  } catch {
    return base
  }
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null // storage blocked (private mode, tests), run in memory
  }
}

let state = hydrate(read())
const subs = new Set<() => void>()

// another tab (or the installed app) saved progress, take its copy so this tab never writes stale state over it
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    // key is null when the other tab cleared all storage
    if (e.key !== KEY && e.key !== null) return
    state = hydrate(e.key === null ? null : e.newValue)
    subs.forEach((f) => f())
  })

function commit(next: State) {
  state = next
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    /* storage full or blocked, keep the in-memory state */
  }
  subs.forEach((f) => f())
}

/** local calendar day, so "today" flips at the player's own midnight */
export function dayKey(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** the UTC calendar day, which the daily set follows so every player is on the same set at the same moment */
export const utcDay = (d = new Date()) => d.toISOString().slice(0, 10)

/** the daily set's progress for `day`, what is saved or a clean start when the saved one is for another day */
const dailyFor = (s: Pick<State, 'daily'>, day: string): Daily => (s.daily.day === day ? s.daily : { day, done: [], answers: {} })
/** the challenges finished on `day`, none once the saved ones are from another day */
const challengesFor = (s: Pick<State, 'challenges'>, day: string): Challenges => (s.challenges.day === day ? s.challenges : { day, done: {} })

function touchStreak(s: State): State['streak'] {
  const today = dayKey()
  // ">=" because a day "in the future" means the clock or time zone moved back, the streak is still today's
  if (s.streak.day >= today) return s.streak
  const y = new Date()
  y.setDate(y.getDate() - 1)
  return { day: today, count: s.streak.day === dayKey(y) ? s.streak.count + 1 : 1 }
}

/** what one finished session adds whatever it was, its day, the streak and the count */
function oneSession(s: State): Pick<State, 'streak' | 'bestStreak' | 'days' | 'sessions'> {
  const today = dayKey()
  const streak = touchStreak(s)
  const days = { ...s.days, [today]: (s.days[today] ?? 0) + 1 }
  for (const old of Object.keys(days).sort().slice(0, -DAYS_KEPT)) delete days[old]
  return { streak, bestStreak: Math.max(s.bestStreak, streak.count), days, sessions: s.sessions + 1 }
}

/** what a sitting adds when nothing in it was tried: it is still kept and rated, but it is no training */
const idle = (s: State): Pick<State, 'streak' | 'bestStreak' | 'days' | 'sessions'> => ({
  streak: s.streak,
  bestStreak: s.bestStreak,
  days: s.days,
  sessions: s.sessions,
})

/** the streak as it stands today, alive while the last session was today or yesterday and over after that */
export function liveStreak(s: Pick<State, 'streak'>, today = new Date()) {
  const y = new Date(today)
  y.setDate(y.getDate() - 1)
  return s.streak.day >= dayKey(y) ? s.streak.count : 0
}

export const store = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f)
    return () => subs.delete(f)
  },
  setName(name: string) {
    commit({ ...state, name: name.trim().slice(0, 18) || 'You' })
  },
  /** the player has seen the stage their dragon is on, so its evolution is not shown again */
  seeStage() {
    const now = stageFor(peak(state)).id
    if (state.stageSeen !== now) commit({ ...state, stageSeen: now })
  },
  setDragonName(name: string) {
    commit({ ...state, dragonName: name.trim().slice(0, 16) })
  },
  /** apply a rating change and log it, returns the new rating. `tried` is false when every question was skipped */
  record(skill: Skill, delta: number, item: Omit<HistoryItem, 't' | 'delta'>, patch: Partial<State> = {}, tried = true) {
    const elo = Math.max(100, state.elo[skill] + delta)
    // the line starts from the rating held before the first tracked session
    const before = state.trail[skill] ?? [state.elo[skill]]
    commit({
      ...state,
      ...patch,
      ...(tried ? oneSession(state) : idle(state)),
      elo: { ...state.elo, [skill]: elo },
      peak: Math.max(state.peak, elo),
      trail: { ...state.trail, [skill]: [...before, elo].slice(-TRAIL_KEPT) },
      // a level picked at sign-up or a sitting skipped from start to end is no practice
      practised: tried ? { ...state.practised, [skill]: (state.practised[skill] ?? 0) + 1 } : state.practised,
      history: [{ ...item, delta, skill, t: Date.now() }, ...state.history].slice(0, 30),
    })
    return elo
  },
  /**
   * Rate a result with the rating engine and record it. Returns the change, split into the parts that explain it.
   * `daily` marks a part of a day's set done. Its bonus is only paid the first time and never for a day already past.
   * `tried` is false when nothing was answered, right or wrong. The result still counts for the rating, but it is no
   * session, so it earns no bonus and no day on the streak.
   */
  rate(
    skill: Skill,
    perf: Performance,
    item: Omit<HistoryItem, 't' | 'delta' | 'parts' | 'skill'>,
    patch: Partial<State> = {},
    daily?: { day: string; part: DailyId } | null,
    tried = true,
  ): Change {
    const firstDaily = !!daily && tried && daily.day >= state.daily.day && !dailyDone(state, daily.day).includes(daily.part)
    const change = rate(
      { ...perf, daily: perf.daily || firstDaily },
      { rating: state.elo[skill], sessions: state.practised[skill] ?? 0, streak: liveStreak(state) },
    )
    store.record(skill, change.delta, { ...item, parts: change.parts } as Omit<HistoryItem, 't' | 'delta'>, patch, tried)
    if (daily) store.markDaily(daily.day, daily.part)
    return change
  },
  /**
   * A small rating change inside a longer sitting (one right answer in review). It moves the rating and is logged
   * with its reasons, but it is not a session of its own. The sitting is recorded once with reviewSitting().
   * The rating line gets one point per sitting, so `first` adds it and later gains in the same sitting move it.
   */
  nudge(skill: Skill, perf: Performance, label: string, first = true): Change {
    const change = rate(perf, { rating: state.elo[skill], sessions: state.practised[skill] ?? 0, streak: liveStreak(state) })
    if (change.delta === 0) return change
    const elo = Math.max(100, state.elo[skill] + change.delta)
    const line = state.trail[skill] ?? [state.elo[skill]]
    commit({
      ...state,
      elo: { ...state.elo, [skill]: elo },
      peak: Math.max(state.peak, elo),
      trail: { ...state.trail, [skill]: [...(first || line.length < 2 ? line : line.slice(0, -1)), elo].slice(-TRAIL_KEPT) },
      history: [{ kind: 'review' as const, label, delta: change.delta, parts: change.parts, skill, t: Date.now() }, ...state.history].slice(0, 30),
    })
    return change
  },
  /**
   * Rate every section of one sitting (a mock assessment). Each section moves its skill's rating and is logged with
   * its reasons, but the sitting is one session, with one day tick and one point per skill
   * on the rating line.
   */
  rateSections(
    sections: { skill: Skill; perf: Performance; item: Omit<HistoryItem, 't' | 'delta' | 'parts' | 'skill'> }[],
    patch: Partial<State> = {},
    tried = true,
  ): Change[] {
    const elo = { ...state.elo }
    const practised = { ...state.practised }
    const history: HistoryItem[] = []
    let top = state.peak
    const changes = sections.map(({ skill, perf, item }) => {
      const change = rate(perf, { rating: elo[skill], sessions: state.practised[skill] ?? 0, streak: liveStreak(state) })
      elo[skill] = Math.max(100, elo[skill] + change.delta)
      top = Math.max(top, elo[skill])
      practised[skill] = (state.practised[skill] ?? 0) + 1
      history.unshift({ ...item, delta: change.delta, parts: change.parts, skill, t: Date.now() })
      return change
    })
    const trail = { ...state.trail }
    for (const skill of new Set(sections.map((x) => x.skill))) trail[skill] = [...(trail[skill] ?? [state.elo[skill]]), elo[skill]].slice(-TRAIL_KEPT)
    commit({
      ...state,
      ...patch,
      ...(tried ? oneSession(state) : idle(state)),
      elo,
      practised,
      trail,
      peak: top,
      history: [...history, ...state.history].slice(0, 30),
    })
    return changes
  },
  /** progress on one special path node, after a run that scored `share` (0 to 1) */
  nodePatch(id: string, share: number): Partial<State> {
    const prev = state.nodes[id]
    return { nodes: { ...state.nodes, [id]: { runs: (prev?.runs ?? 0) + 1, best: Math.max(prev?.best ?? 0, share) } } }
  },
  setProfile(patch: Partial<Profile>) {
    commit({ ...state, profile: { ...state.profile, ...patch } })
  },
  /**
   * A review sitting, counted as one session at its first answer, so leaving early or reloading loses nothing and a
   * finished one is never counted twice. Pass back the time it returns to bring the score in the history up to date.
   */
  reviewSitting(started: number | null, right: number, answered: number): number {
    const label = `Review · ${right}/${answered}`
    if (started !== null) {
      commit({ ...state, history: state.history.map((h) => (h.t === started && h.kind === 'review' && !h.skill ? { ...h, label } : h)) })
      return started
    }
    const t = Date.now()
    commit({ ...state, ...oneSession(state), history: [{ kind: 'review' as const, label, delta: 0, t }, ...state.history].slice(0, 30) })
    return t
  },
  /**
   * Keep one answer in a part of the set for `day`, the moment it is given, so a part left half-way resumes where it
   * stopped and an answer cannot be taken back by reloading. A page left open from an earlier day writes nothing.
   */
  dailyAnswer(day: string, part: DailyId, answer: DailyAnswer, items?: Item[]) {
    if (day < state.daily.day) return
    const cur = dailyFor(state, day)
    if (cur.done.includes(part)) return
    commit({
      ...state,
      daily: {
        ...cur,
        answers: { ...cur.answers, [part]: [...(cur.answers[part] ?? []), answer] },
        ...(items && !cur.items?.[part] && { items: { ...cur.items, [part]: items } }),
      },
    })
  },
  /** tick a finished part of the set for `day` */
  markDaily(day: string, part: DailyId) {
    if (day < state.daily.day) return
    const cur = dailyFor(state, day)
    if (cur.done.includes(part)) return
    commit({ ...state, daily: { ...cur, done: [...cur.done, part] } })
  },
  /**
   * A daily challenge finished, kept with its stars for `day`. It counts as a session, for the streak and the dragon,
   * but moves no rating. Only the first finish counts, and a page left open from an earlier day writes nothing.
   */
  finishChallenge(day: string, id: ChallengeId, result: ChallengeResult) {
    if (day < state.challenges.day) return
    const cur = challengesFor(state, day)
    if (cur.done[id]) return
    commit({ ...state, ...oneSession(state), challenges: { day, done: { ...cur.done, [id]: result } } })
  },
  setGoal(goal: State['goal']) {
    commit({ ...state, goal })
  },
  setAbout(about: State['about']) {
    commit({ ...state, about })
  },
  setLook(patch: Partial<Look>) {
    commit({ ...state, look: { ...state.look, ...patch } })
  },
  /** the lesson's bonus round was won, its gold star */
  winBonus(methodId: string) {
    const stat = state.lessons[methodId]
    if (!stat || stat.bonus) return
    commit({ ...state, lessons: { ...state.lessons, [methodId]: { ...stat, bonus: true } } })
  },
  joinWaitlist(email: string) {
    const e = email.trim().toLowerCase()
    if (!state.waitlist.includes(e)) commit({ ...state, waitlist: [...state.waitlist, e] })
  },
  /** wipes training progress, emails left for launch news aren't progress so they stay */
  reset() {
    commit({ ...fresh(), waitlist: state.waitlist, profile: { ...fresh().profile, since: state.profile.since } })
  },
}

export function useStore() {
  return useSyncExternalStore(store.subscribe, store.get)
}

/** the parts of the set for `day` (today's by default) that are finished, empty once the UTC day rolls over */
export const dailyDone = (s: Pick<State, 'daily'>, day = utcDay()): DailyId[] => dailyFor(s, day).done
/** the questions saved when one part of the set for `day` was started */
export const dailyItems = (s: Pick<State, 'daily'>, part: DailyId, day = utcDay()): Item[] | undefined => dailyFor(s, day).items?.[part]
/** the answers given so far in one part of the set for `day` */
export const dailyAnswers = (s: Pick<State, 'daily'>, part: DailyId, day = utcDay()): DailyAnswer[] => dailyFor(s, day).answers[part] ?? []

/** the challenges finished on `day` (today's by default), with their stars */
export const challengesDone = (s: Pick<State, 'challenges'>, day = utcDay()): Challenges['done'] => challengesFor(s, day).done

/** standard Elo expectation and update */
export const expected = (me: number, them: number) => 1 / (1 + 10 ** ((them - me) / 400))
export const eloDelta = (me: number, them: number, score: number, k = 32) => Math.round(k * (score - expected(me, them)))

export const dragonNameOf = (s: State) => s.dragonName || 'Your dragon'

/** the best rating held right now, across the skills */
export const overall = (s: State) => Math.max(...SKILLS.map((k) => s.elo[k.id]))
/** the best rating ever held, which the dragon's stage follows so a stage once reached stays even though ratings move both ways */
export const peak = (s: State) => Math.max(s.peak ?? 0, overall(s))
