export interface Stage {
  id: number
  name: string
  from: number
  blurb: string
}

/** the egg hatches just above the starting rating of 800, so one good first session is enough to see it happen */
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

/** how the dragon is drawn, calm unless a page asks for something else */
export type Mood = 'bright' | 'calm' | 'low'

export interface Bot {
  id: string
  name: string
  elo: number
  /** average seconds per answer on medium difficulty */
  pace: number
  line: string
}

/** scripted opponents, all bots and labelled as bots everywhere */
export const BOTS: Bot[] = [
  { id: 'ember', name: 'Ember', elo: 700, pace: 5.6, line: 'Still warming up.' },
  { id: 'cinder', name: 'Cinder', elo: 1000, pace: 3.7, line: 'Steady, middle of the ladder.' },
  { id: 'pyra', name: 'Pyra', elo: 1300, pace: 2.7, line: 'Knows the times tables cold.' },
  { id: 'obsidian', name: 'Obsidian', elo: 1600, pace: 2.0, line: 'Faster than you can type.' },
  { id: 'vhalar', name: 'Vhalar', elo: 1900, pace: 1.5, line: 'Good luck.' },
]

/** filler rows for the demo leaderboard, all bots */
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
