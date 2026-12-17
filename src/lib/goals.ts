/** what a new player is training for and where that goal starts, a quick choice with no placement test so every rating still starts at 800 */
import type { GoalId, State } from './store'

export interface Goal {
  id: GoalId
  name: string
  blurb: string
  /** the first thing to do */
  first: { to: string; label: string }
  /** where to go after that */
  then: { to: string; label: string }
}

export const GOALS: Goal[] = [
  {
    id: 'numerical',
    name: 'Numerical reasoning',
    blurb: 'Fast, accurate arithmetic for timed numerical tests.',
    first: { to: '/app/math', label: 'Quick maths, lesson 1' },
    then: { to: '/app/math?tab=train', label: 'the timed numerical drill' },
  },
  {
    id: 'quant',
    name: 'Quantitative thinking',
    blurb: 'Probability, expected value and estimation.',
    first: { to: '/app/probability', label: 'Probability, lesson 1' },
    then: { to: '/app/tricks', label: 'Olympiad tricks' },
  },
  {
    id: 'abstract',
    name: 'Abstract reasoning',
    blurb: 'Number sequences and figure patterns.',
    first: { to: '/app/patterns?course=figures', label: 'Figures, lesson 1' },
    then: { to: '/app/patterns?course=numbers', label: 'number sequences' },
  },
  {
    id: 'general',
    name: 'General aptitude',
    blurb: 'A bit of everything, in the shape of an aptitude screen.',
    first: { to: '/app/math', label: 'Quick maths, lesson 1' },
    then: { to: '/app/prep', label: 'the Aptitude screen mock' },
  },
]

/** the goals picked, in the order they are listed, none when the question was skipped or not asked yet */
export const goalsOf = (picked: State['goal']): Goal[] => (Array.isArray(picked) ? GOALS.filter((g) => picked.includes(g.id)) : [])

/** add a goal to the ones picked, or take it off when it is already there */
export const toggleGoal = (picked: GoalId[], id: GoalId): GoalId[] => (picked.includes(id) ? picked.filter((g) => g !== id) : [...picked, id])
