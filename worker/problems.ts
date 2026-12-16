/** the 30 problems the live check sends, the same ones every run so two models can be compared on equal terms */
import { findMethod } from '../src/lib/catalog'
import { made, type Item } from '../src/lib/course'
import { puzzleItem } from '../src/lib/logic'
import { PUZZLES } from '../src/lib/puzzles'
import { seeded, withRandom } from '../src/lib/rng'
import { traps } from '../src/lib/slips'
import type { TutorAction } from '../src/lib/tutor'

/** thirty different kinds of question, by subject */
export const KINDS = {
  arithmetic: ['firm-add', 'firm-sub', 'firm-mul', 'firm-div', 'firm-dec-mul', 'add-ltr', 'sub-up', 'cross'],
  percentages: ['firm-pct', 'pct-build', 'pct-chain', 'pct-zeros', 'pct-swap'],
  probability: ['p-given', 'p-given-total', 'p-bayes', 'p-no-replace', 'p-dice-sum', 'p-overlap'],
  sequences: ['n-ratio', 'n-growing', 'n-cubes', 'n-sum-two'],
  figures: ['f-turn', 'f-count', 'f-two-rules'],
  memory: ['m-chunk', 'm-reverse'],
  tricks: ['tr-last-digit'],
  logic: ['overtake'],
}

export interface Problem {
  subject: string
  id: string
  item: Item
  /** a wrong answer a student could really give, from the known slips where there are any */
  given: string | number
  actions: TutorAction[]
}

const round = (x: number) => String(Number(x.toFixed(3)))

function wrongFor(item: Item, i: number): string | number {
  const picks = item.options ?? item.choices
  if (picks) return (item.answer + 1) % picks.length
  const slips = traps(item)
  if (slips.length) return round(slips[i % slips.length].value)
  // one more would not be a probability
  return round(item.tol !== undefined && item.answer < 1 ? item.answer / 2 : item.answer + 1)
}

export function problems(): Problem[] {
  let i = 0
  return Object.entries(KINDS).flatMap(([subject, ids]) =>
    ids.map((id) => {
      const n = i++
      const item =
        subject === 'logic' ? puzzleItem(PUZZLES.find((p) => p.id === id)!) : withRandom(seeded(`live-check:${id}`), () => made(findMethod(id)!.method))
      // memory and logic only ever reach Alden once the solution is open
      const open = !!item.study || subject === 'logic'
      const actions: TutorAction[] = open ? ['why', 'simpler'] : n % 2 ? ['mistake', 'hint'] : ['mistake', 'why']
      return { subject, id, item, given: wrongFor(item, n), actions }
    }),
  )
}
