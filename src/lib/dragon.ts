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
  { id: 2, name: 'Drake', from: 1100, blurb: 'Out of the shell, with short horns and a fiery little mane.' },
  { id: 3, name: 'Wyvern', from: 1400, blurb: 'Its neck grows longer and its first whiskers curl.' },
  { id: 4, name: 'Elder', from: 1700, blurb: 'Golden antlers, a flowing mane and a tail of fire.' },
]

export function stageFor(elo: number): Stage {
  let s = STAGES[0]
  for (const st of STAGES) if (elo >= st.from) s = st
  return s
}

export function nextStage(elo: number): Stage | null {
  return STAGES.find((s) => s.from > elo) ?? null
}

/**
 * how far along the current stage a rating is, from 0 to 1.
 * The egg is measured from the starting rating, not from zero, so a new player sees an empty bar rather than a full one
 */
export function stageProgress(rating: number, start: number): number {
  const stage = stageFor(rating)
  const next = nextStage(rating)
  if (!next) return 1
  const from = stage.id === 0 ? Math.min(start, next.from - 1) : stage.from
  return Math.max(0, Math.min(1, (rating - from) / (next.from - from)))
}

/**
 * the step to celebrate: from the stage the player was last shown to the one the best rating has reached.
 * Null when there is nothing new, so it shows once and never for a stage already seen
 */
export function evolution(seen: number, best: number): { from: Stage; to: Stage } | null {
  const to = stageFor(best)
  const from = STAGES[Math.max(0, Math.min(STAGES.length - 1, Math.floor(seen)))]
  return to.id > from.id ? { from, to } : null
}

export type Reaction = 'cheer' | 'sad' | 'none'

/**
 * how the two dragons of a match react. While it runs the one in front cheers at each point.
 * Once it is over the recorded result decides: resigning is a loss whatever the score, and a draw moves nobody
 */
export function matchReactions(done: boolean, resigned: boolean, me: number, them: number): { me: Reaction; them: Reaction } {
  if (!done) return { me: me > them ? 'cheer' : 'none', them: them > me ? 'cheer' : 'none' }
  if (resigned || me < them) return { me: 'sad', them: 'cheer' }
  if (me > them) return { me: 'cheer', them: 'sad' }
  return { me: 'none', them: 'none' }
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
