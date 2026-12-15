export interface Stage {
  id: number
  name: string
  from: number
  blurb: string
}

/** The egg hatches just above the starting rating of 800, so one good first session is enough to see it happen. */
export const STAGES: Stage[] = [
  { id: 0, name: 'Egg', from: 0, blurb: 'Something is moving in there.' },
  { id: 1, name: 'Hatchling', from: 805, blurb: 'Still sitting in half its shell. Counts on its claws.' },
  { id: 2, name: 'Drake', from: 1100, blurb: 'Out of the shell, with short horns and wings just big enough to flap.' },
  { id: 3, name: 'Wyvern', from: 1400, blurb: 'Wide wings, long horns, a long tail and a little fire.' },
  { id: 4, name: 'Elder', from: 1700, blurb: 'Gold crown, the widest wings of all. Rarely wrong.' },
]

export function stageFor(elo: number): Stage {
  let s = STAGES[0]
  for (const st of STAGES) if (elo >= st.from) s = st
  return s
}

export function nextStage(elo: number): Stage | null {
  return STAGES.find((s) => s.from > elo) ?? null
}

/* ------------------------------- energy ------------------------------- */

/**
 * The dragon's energy is separate from rating. Training feeds it and skipped days drain it,
 * so it shows how regularly you train, while the stage (from rating) shows how far you have come.
 * Rating and stage are never taken away.
 */
export interface Energy {
  /** 0–100, as it stood at the end of `day` */
  value: number
  /** last day with any training, as a local YYYY-MM-DD key; empty before the first session */
  day: string
}

export const ENERGY = {
  start: 60,
  /** first session of a day */
  first: 20,
  /** each further session that day */
  more: 5,
  /** lost for every full day without training */
  decay: 15,
  max: 100,
}

const dayNumber = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000)
}

/** Full days skipped between the last session and today. Yesterday's session means none. */
export function missedDays(e: Energy, today: string) {
  if (!e.day) return 0
  const gap = dayNumber(today) - dayNumber(e.day) - 1
  return Number.isFinite(gap) ? Math.max(0, gap) : 0
}

/** Energy as it stands today, after the drain for skipped days. */
export const energyNow = (e: Energy, today: string) => Math.max(0, Math.min(ENERGY.max, e.value) - ENERGY.decay * missedDays(e, today))

/** Energy after one training session today. */
export function feed(e: Energy, today: string): Energy {
  const gain = e.day === today ? ENERGY.more : ENERGY.first
  return { value: Math.min(ENERGY.max, energyNow(e, today) + gain), day: today }
}

export type Mood = 'bright' | 'calm' | 'low'
export const moodFor = (energy: number): Mood => (energy >= 70 ? 'bright' : energy >= 35 ? 'calm' : 'low')
export const MOOD_WORD: Record<Mood, string> = { bright: 'Energised', calm: 'Content', low: 'Tired' }

export interface DragonStatus {
  energy: number
  mood: Mood
  /** full days skipped since the last session */
  missed: number
  /** energy those skipped days cost */
  lost: number
  fedToday: boolean
}

export function dragonStatus(e: Energy, today: string): DragonStatus {
  const energy = energyNow(e, today)
  return { energy, mood: moodFor(energy), missed: missedDays(e, today), lost: Math.min(ENERGY.max, e.value) - energy, fedToday: e.day === today }
}

export interface Bot {
  id: string
  name: string
  elo: number
  /** average seconds per answer on medium difficulty */
  pace: number
  line: string
}

/** Scripted opponents. They are bots and are labelled as bots everywhere. */
export const BOTS: Bot[] = [
  { id: 'ember', name: 'Ember', elo: 700, pace: 5.6, line: 'Still warming up.' },
  { id: 'cinder', name: 'Cinder', elo: 1000, pace: 3.7, line: 'Steady, middle of the ladder.' },
  { id: 'pyra', name: 'Pyra', elo: 1300, pace: 2.7, line: 'Knows the times tables cold.' },
  { id: 'obsidian', name: 'Obsidian', elo: 1600, pace: 2.0, line: 'Faster than you can type.' },
  { id: 'vhalar', name: 'Vhalar', elo: 1900, pace: 1.5, line: 'Good luck.' },
]

/** Filler rows for the demo leaderboard, all bots. */
export const LADDER: { name: string; elo: number }[] = [
  { name: 'Vhalar', elo: 1900 },
  { name: 'Obsidian', elo: 1600 },
  { name: 'Kaldris', elo: 1475 },
  { name: 'Pyra', elo: 1300 },
  { name: 'Sootwing', elo: 1180 },
  { name: 'Cinder', elo: 1000 },
  { name: 'Ashlet', elo: 905 },
  { name: 'Smolder', elo: 820 },
  { name: 'Ember', elo: 700 },
]
