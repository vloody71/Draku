import { useSyncExternalStore } from 'react'
import type { LessonStat } from './course'
import { ENERGY, dragonStatus, feed, type Energy } from './dragon'

export type Skill = 'math' | 'prob' | 'logic' | 'patterns' | 'memory'
export const SKILLS: { id: Skill; name: string; path: string }[] = [
  { id: 'math', name: 'Quick maths', path: '/app/math' },
  { id: 'prob', name: 'Probability', path: '/app/probability' },
  { id: 'logic', name: 'Logic', path: '/app/logic' },
  { id: 'patterns', name: 'Patterns', path: '/app/patterns' },
  { id: 'memory', name: 'Memory', path: '/app/memory' },
]

export type DailyId = 'math' | 'logic' | 'patterns' | 'memory' | 'battle'

export interface HistoryItem {
  t: number
  kind: 'sprint' | 'battle' | 'logic' | 'patterns' | 'memory' | 'lesson' | 'test'
  label: string
  delta: number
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
  daily: { day: string; done: DailyId[] }
  history: HistoryItem[]
  waitlist: string[]
  /** course progress (quick maths, probability), keyed by method id */
  lessons: Record<string, LessonStat>
  /** zones cleared by a test-out, as "math:<zone>" */
  zoneTests: string[]
  /** best net score on the 80-question numerical test */
  bestFirm: number | null
  /** best score on the probability interview round */
  bestRound: number | null
  /** best score on the figure sprint */
  bestFigures: number | null
  /** best estimation round, questions right */
  bestFermi: number | null
  /** what the player called their dragon; empty until they choose */
  dragonName: string
  energy: Energy
  /** sessions recorded on each day, keyed by local YYYY-MM-DD; the last DAYS_KEPT days */
  days: Record<string, number>
  /** rating after each session, oldest first, per skill; the last TRAIL_KEPT points */
  trail: Partial<Record<Skill, number[]>>
  /** every session ever recorded */
  sessions: number
  bestStreak: number
  /** best overall percentage in each mock assessment, by mock id */
  mocks: Record<string, number>
  /** the logic puzzle picked for a local day, so it stays the same after it is solved */
  dailyPuzzle: { day: string; id: string } | null
  /** rated battles finished on each skill */
  battles: Partial<Record<Skill, number>>
  /** Glicko rating deviation of each skill's battle rating: how unsettled it still is */
  rd: Partial<Record<Skill, number>>
  /** the highest rating any skill has reached; the dragon's stage follows this, so a lost battle never shrinks it */
  peak: number
  /** what the player said they are training for; 'skipped' when they chose not to say; null before they are asked */
  goal: GoalId | 'skipped' | null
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
  daily: { day: '', done: [] },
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
  dailyPuzzle: null,
  battles: {},
  rd: {},
  peak: START_ELO,
  goal: null,
})

/** Merge saved data over the defaults so saves from older builds keep working. */
export function hydrate(raw: string | null): State {
  const base = fresh()
  if (!raw) return base
  try {
    const saved = JSON.parse(raw) as Partial<State>
    if (!saved || typeof saved !== 'object') return base
    return {
      ...base,
      ...saved,
      elo: { ...base.elo, ...saved.elo },
      streak: { ...base.streak, ...saved.streak },
      daily: { ...base.daily, ...saved.daily },
      lessons: { ...saved.lessons },
      days: { ...saved.days },
      trail: { ...saved.trail },
      mocks: { ...saved.mocks },
      battles: { ...saved.battles },
      rd: { ...saved.rd },
      // saves from before the peak was tracked: the best rating held now is the least it can have been
      peak: Math.max(saved.peak ?? 0, ...Object.values({ ...base.elo, ...saved.elo })),
      // saves from before the counters existed: the best streak is at least the current one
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
    return null // storage blocked (private mode, tests): run in memory
  }
}

let state = hydrate(read())
const subs = new Set<() => void>()

// Another tab (or the installed app) saved progress: take its copy, so this tab never writes stale state over it.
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
    /* storage full or blocked: keep the in-memory state */
  }
  subs.forEach((f) => f())
}

/** Local calendar day, so "today" flips at the player's midnight, not UTC's. */
export function dayKey(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function touchStreak(s: State): State['streak'] {
  const today = dayKey()
  // ">=": a day "in the future" means the clock or time zone moved back; the streak is still today's
  if (s.streak.day >= today) return s.streak
  const y = new Date()
  y.setDate(y.getDate() - 1)
  return { day: today, count: s.streak.day === dayKey(y) ? s.streak.count + 1 : 1 }
}

/** The streak as it stands today: it is alive if the last session was today or yesterday, otherwise it is over. */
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
  /** Apply a rating change and log it. Returns the new rating. */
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
      energy: feed(state.energy, dayKey()),
      history: [{ ...item, delta, t: Date.now() }, ...state.history].slice(0, 30),
    })
    return elo
  },
  /** A session that belongs to no single skill (a mock assessment): it counts for the streak, energy and history, and moves no rating. */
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
  /** Tick one of today's challenges. */
  markDaily(id: DailyId) {
    const today = dayKey()
    const done = state.daily.day === today ? state.daily.done : []
    if (done.includes(id) && state.daily.day === today) return
    commit({ ...state, daily: { day: today, done: [...done, id] } })
  },
  setDailyPuzzle(id: string) {
    const day = dayKey()
    if (state.dailyPuzzle?.day !== day) commit({ ...state, dailyPuzzle: { day, id } })
  },
  setGoal(goal: State['goal']) {
    commit({ ...state, goal })
  },
  joinWaitlist(email: string) {
    const e = email.trim().toLowerCase()
    if (!state.waitlist.includes(e)) commit({ ...state, waitlist: [...state.waitlist, e] })
  },
  /** Wipes training progress. Emails left for launch news are not progress, so they stay. */
  reset() {
    commit({ ...fresh(), waitlist: state.waitlist })
  },
}

export function useStore() {
  return useSyncExternalStore(store.subscribe, store.get)
}

/** Today's finished challenges (empty once the day rolls over). */
export const dailyDone = (s: State): DailyId[] => (s.daily.day === dayKey() ? s.daily.done : [])

/** Standard Elo expectation and update. */
export const expected = (me: number, them: number) => 1 / (1 + 10 ** ((them - me) / 400))
export const eloDelta = (me: number, them: number, score: number, k = 32) =>
  Math.round(k * (score - expected(me, them)))

/** The dragon's energy and mood right now. */
export const myDragon = (s: State) => dragonStatus(s.energy, dayKey())
export const dragonNameOf = (s: State) => s.dragonName || 'Your dragon'

/** The best rating held right now, across the skills. */
export const overall = (s: State) => Math.max(...SKILLS.map((k) => s.elo[k.id]))
/** The best rating ever held. The dragon's stage follows this one: ratings move both ways, a stage once reached stays. */
export const peak = (s: State) => Math.max(s.peak ?? 0, overall(s))
