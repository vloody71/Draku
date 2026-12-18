/** the Worker refuses a question over LIMITS.question, so every problem the app makes has to fit inside it */
import { describe, expect, it } from 'vitest'
import { MODES } from './battle'
import { COURSES } from './catalog'
import { made, type Item } from './course'
import { estimationRound } from './fermi'
import { sprintFigure } from './figures'
import { puzzleItem } from './logic'
import { firmItem } from './methods'
import { roundMaker } from './prob'
import { PUZZLES } from './puzzles'
import { LIMITS, tutorContext } from './tutor'

// tutorContext cuts the text at the limit, so anything shorter than the limit was sent whole
const longest = (make: () => Item, n: number) => {
  let max = 0
  for (let i = 0; i < n; i++) max = Math.max(max, tutorContext(make(), null).question.length)
  return max
}

describe('problem text sent to Alden', () => {
  it.each(COURSES.flatMap((c) => c.methods.map((m) => [`${c.id ?? c.skill}/${m.id}`, m] as const)))('%s fits the limit', (_id, m) => {
    expect(longest(() => made(m), 200)).toBeLessThan(LIMITS.question)
  })
  it('fits for puzzles, battles and the other rounds', () => {
    for (const p of PUZZLES)
      expect(
        longest(() => puzzleItem(p), 1),
        p.id,
      ).toBeLessThan(LIMITS.question)
    for (const m of MODES) for (const l of ['easy', 'medium', 'hard'] as const) expect(longest(m.make(l), 100), m.id).toBeLessThan(LIMITS.question)
    for (const make of [estimationRound(), roundMaker(), firmItem, sprintFigure]) expect(longest(make, 200)).toBeLessThan(LIMITS.question)
  })
})
