import { useSyncExternalStore } from 'react'
import type { LessonStat } from './course'
import { ENERGY, dragonStatus, feed, type Energy } from './dragon'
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
  energy: Energy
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
  /** what the player said they are training for, 'skipped' when they chose not to say, null before they are asked */
  goal: GoalId | 'skipped' | null
  /** sessions recorded on each skill, for the rating engine as new players' ratings move faster */
  practised: Partial<Record<Skill, number>>
  /** special path nodes (practice, speed drills, bot matches) */
  nodes: Record<string, NodeStat>
  profile: Profile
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
  history: [],
  waitlist: [],
  lessons: {},
  zoneTests: [],
  bestFirm: null,
  bestRound: null,
  bestFigures: null,
  bestFermi: null,
  dragonName: '',
  energy: { value: ENERGY.start, day: '' },
  days: {},
  trail: {},
  sessions: 0,
  bestStreak: 0,
  mocks: {},
  battles: {},
  rd: {},
  peak: START_ELO,
  goal: null,
  practised: {},
  nodes: {},
  profile: { bio: '', socials: {}, accent: null, since: dayKey() },
})

/** merge saved data over the defaults so saves from older builds keep working */
export function hydrate(raw: string | null): State {
  const base = fresh()
  if (!raw) return base
  try {
    const saved = JSON.parse(raw) as Partial<State> & { dailyPuzzle?: unknown }
    if (!saved || typeof saved !== 'object') return base
    // the local puzzle of the day is part of the shared daily set now
    delete saved.dailyPuzzle
    return {
      ...base,
      ...saved,
      elo: { ...base.elo, ...saved.elo },
      streak: { ...base.streak, ...saved.streak },
      // dailies saved before the shared set (no answers) ticked other activities on a local day, so start the set clean
      daily: saved.daily?.answers ? { ...base.daily, ...saved.daily, answers: { ...saved.daily.answers } } : base.daily,
      lessons: { ...saved.lessons },
      days: { ...saved.days },
      trail: { ...saved.trail },
      mocks: { ...saved.mocks },
      battles: { ...saved.battles },
      rd: { ...saved.rd },
      practised: { ...saved.practised },
      nodes: { ...saved.nodes },
      profile: { ...base.profile, ...saved.profile, socials: { ...saved.profile?.socials } },
      // saves from before the peak was tracked, the best rating held now is the least it can have been
      peak: Math.max(saved.peak ?? 0, ...Object.values({ ...base.elo, ...saved.elo })),
      // saves from before the counters existed, the best streak is at least the current one
      bestStreak: Math.max(saved.bestStreak ?? 0, saved.streak?.count ?? 0),
      // saves from before energy existed start at the default, dated from their last session so skipped days count
      energy: saved.energy ? { ...base.energy, ...saved.energy } : { value: ENERGY.start, day: saved.streak?.day ?? '' },
    }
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

function touchStreak(s: State): State['streak'] {
  const today = dayKey()
  // ">=" because a day "in the future" means the clock or time zone moved back, the streak is still today's
  if (s.streak.day >= today) return s.streak
  const y = new Date()
  y.setDate(y.getDate() - 1)
  return { day: today, count: s.streak.day === dayKey(y) ? s.streak.count + 1 : 1 }
}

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
  setDragonName(name: string) {
    commit({ ...state, dragonName: name.trim().slice(0, 16) })
  },
  /** apply a rating change and log it, returns the new rating */
  record(skill: Skill, delta: number, item: Omit<HistoryItem, 't' | 'delta'>, patch: Partial<State> = {}) {
    const elo = Math.max(100, state.elo[skill] + delta)
    const today = dayKey()
    const streak = touchStreak(state)
    const days = { ...state.days, [today]: (state.days[today] ?? 0) + 1 }
    for (const old of Object.keys(days).sort().slice(0, -DAYS_KEPT)) delete days[old]
    // the line starts from the rating held before the first tracked session
    const before = state.trail[skill] ?? [state.elo[skill]]
    commit({
      ...state,
      ...patch,
      elo: { ...state.elo, [skill]: elo },
      peak: Math.max(state.peak, elo),
      streak,
      bestStreak: Math.max(state.bestStreak, streak.count),
      days,
      trail: { ...state.trail, [skill]: [...before, elo].slice(-TRAIL_KEPT) },
      sessions: state.sessions + 1,
      practised: { ...state.practised, [skill]: (state.practised[skill] ?? 0) + 1 },
      energy: feed(state.energy, dayKey()),
      history: [{ ...item, delta, skill, t: Date.now() }, ...state.history].slice(0, 30),
    })
    return elo
  },
  /**
   * Rate a result with the rating engine and record it. Returns the change, split into the parts that explain it.
   * `daily` marks a part of a day's set done. Its bonus is only paid the first time and never for a day already past.
   */
  rate(
    skill: Skill,
    perf: Performance,
    item: Omit<HistoryItem, 't' | 'delta' | 'parts' | 'skill'>,
    patch: Partial<State> = {},
    daily?: { day: string; part: DailyId },
  ): Change {
    const firstDaily = !!daily && daily.day >= state.daily.day && !dailyDone(state, daily.day).includes(daily.part)
    const change = rate(
      { ...perf, daily: perf.daily || firstDaily },
      { rating: state.elo[skill], sessions: state.practised[skill] ?? 0, streak: liveStreak(state) },
    )
    store.record(skill, change.delta, { ...item, parts: change.parts } as Omit<HistoryItem, 't' | 'delta'>, patch)
    if (daily) store.markDaily(daily.day, daily.part)
    return change
  },
  /**
   * A small rating change inside a longer sitting (one right answer in review). It moves the rating and is logged
   * with its reasons, but it is not a session of its own. The sitting is recorded once at its end with note().
   */
  nudge(skill: Skill, perf: Performance, label: string): Change {
    const change = rate(perf, { rating: state.elo[skill], sessions: state.practised[skill] ?? 0, streak: liveStreak(state) })
    if (change.delta === 0) return change
    const elo = Math.max(100, state.elo[skill] + change.delta)
    commit({
      ...state,
      elo: { ...state.elo, [skill]: elo },
      peak: Math.max(state.peak, elo),
      history: [{ kind: 'review' as const, label, delta: change.delta, parts: change.parts, skill, t: Date.now() }, ...state.history].slice(0, 30),
    })
    return change
  },
  /** progress on one special path node, after a run that scored `share` (0 to 1) */
  nodePatch(id: string, share: number): Partial<State> {
    const prev = state.nodes[id]
    return { nodes: { ...state.nodes, [id]: { runs: (prev?.runs ?? 0) + 1, best: Math.max(prev?.best ?? 0, share) } } }
  },
  setProfile(patch: Partial<Profile>) {
    commit({ ...state, profile: { ...state.profile, ...patch } })
  },
  /** a session that belongs to no single skill (a mock assessment), counted for the streak, energy and history but moving no rating */
  note(item: Omit<HistoryItem, 't' | 'delta'>, patch: Partial<State> = {}) {
    const today = dayKey()
    const streak = touchStreak(state)
    const days = { ...state.days, [today]: (state.days[today] ?? 0) + 1 }
    for (const old of Object.keys(days).sort().slice(0, -DAYS_KEPT)) delete days[old]
    commit({
      ...state,
      ...patch,
      streak,
      bestStreak: Math.max(state.bestStreak, streak.count),
      days,
      sessions: state.sessions + 1,
      energy: feed(state.energy, dayKey()),
      history: [{ ...item, delta: 0, t: Date.now() }, ...state.history].slice(0, 30),
    })
  },
  /**
   * Keep one answer in a part of the set for `day`, the moment it is given, so a part left half-way resumes where it
   * stopped and an answer cannot be taken back by reloading. A page left open from an earlier day writes nothing.
   */
  dailyAnswer(day: string, part: DailyId, answer: DailyAnswer) {
    if (day < state.daily.day) return
    const cur = dailyFor(state, day)
    if (cur.done.includes(part)) return
    commit({ ...state, daily: { ...cur, answers: { ...cur.answers, [part]: [...(cur.answers[part] ?? []), answer] } } })
  },
  /** tick a finished part of the set for `day` */
  markDaily(day: string, part: DailyId) {
    if (day < state.daily.day) return
    const cur = dailyFor(state, day)
    if (cur.done.includes(part)) return
    commit({ ...state, daily: { ...cur, done: [...cur.done, part] } })
  },
  setGoal(goal: State['goal']) {
    commit({ ...state, goal })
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
/** the answers given so far in one part of the set for `day` */
export const dailyAnswers = (s: Pick<State, 'daily'>, part: DailyId, day = utcDay()): DailyAnswer[] => dailyFor(s, day).answers[part] ?? []

/** standard Elo expectation and update */
export const expected = (me: number, them: number) => 1 / (1 + 10 ** ((them - me) / 400))
export const eloDelta = (me: number, them: number, score: number, k = 32) =>
  Math.round(k * (score - expected(me, them)))

/** the dragon's energy and mood right now */
export const myDragon = (s: State) => dragonStatus(s.energy, dayKey())
export const dragonNameOf = (s: State) => s.dragonName || 'Your dragon'

/** the best rating held right now, across the skills */
export const overall = (s: State) => Math.max(...SKILLS.map((k) => s.elo[k.id]))
/** the best rating ever held, which the dragon's stage follows so a stage once reached stays even though ratings move both ways */
export const peak = (s: State) => Math.max(s.peak ?? 0, overall(s))
