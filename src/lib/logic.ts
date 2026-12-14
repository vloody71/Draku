/** Logic as a path: the rated puzzles grouped into zones, plus the thinking tools they rely on. */
import { isValidElement, type ReactNode } from 'react'
import type { Item, Method, Zone } from './course'
import { PUZZLES, type Puzzle } from './puzzles'

export interface LogicZone {
  id: Zone
  name: string
  /** lowest puzzle rating that belongs to this zone */
  from: number
  blurb: string
}

export const LOGIC_ZONES: LogicZone[] = [
  { id: 'easy', name: 'Easy', from: 0, blurb: 'Trick questions and first counts. Slow down and check your instinct.' },
  { id: 'medium', name: 'Medium', from: 950, blurb: 'Truth-tellers, doubling and chance: test cases instead of guessing.' },
  { id: 'hard', name: 'Hard', from: 1150, blurb: 'Several steps, playable labs and answers that feel wrong at first.' },
  { id: 'insane', name: 'Insane', from: 1400, blurb: 'Classic interview brainteasers. Each one needs a single clever idea.' },
]

export const zoneOf = (p: Puzzle): LogicZone => [...LOGIC_ZONES].reverse().find((z) => p.rating >= z.from)!
export const puzzlesIn = (zone: Zone) => PUZZLES.filter((p) => zoneOf(p).id === zone)

export interface LogicProgress {
  solved: string[]
  /** first attempts made, right or wrong */
  attempted: string[]
}

/** done: solved. missed: tried and not solved yet (still playable). open: next in line. */
export type PuzzleState = 'done' | 'missed' | 'open' | 'locked'

const touched = (id: string, s: LogicProgress) => s.solved.includes(id) || s.attempted.includes(id)

/** A zone opens once every puzzle in the zone before it has been tried. */
export function logicZoneOpen(zone: Zone, s: LogicProgress) {
  const i = LOGIC_ZONES.findIndex((z) => z.id === zone)
  return i === 0 || puzzlesIn(LOGIC_ZONES[i - 1].id).every((p) => touched(p.id, s))
}

/** A puzzle opens once the one before it has been tried: a miss never blocks the path. */
export function puzzleState(p: Puzzle, s: LogicProgress): PuzzleState {
  if (s.solved.includes(p.id)) return 'done'
  if (s.attempted.includes(p.id)) return 'missed'
  const zone = zoneOf(p).id
  if (!logicZoneOpen(zone, s)) return 'locked'
  const list = puzzlesIn(zone)
  const i = list.indexOf(p)
  return i === 0 || touched(list[i - 1].id, s) ? 'open' : 'locked'
}

/** The puzzle the path points at: the first untried one that is open. */
export const currentPuzzle = (s: LogicProgress) => PUZZLES.find((p) => puzzleState(p, s) === 'open')

/** Today's pick: taken from what is open and unsolved when possible. The page stores it, so solving it does not change it. */
export function puzzleOfTheDay(s: LogicProgress, day: number): Puzzle {
  const fresh = PUZZLES.filter((p) => ['open', 'missed'].includes(puzzleState(p, s)))
  const pool = fresh.length ? fresh : PUZZLES
  return pool[day % pool.length]
}

/* ------------------------------- thinking tools ------------------------------- */

export interface Tool extends Method {
  /** puzzles on the path that reward this tool */
  puzzles: string[]
}

type Example = { q: string; answer: number; show: string; steps: string[] }

/** A tool with fixed worked examples, served in turn so "Another example" always changes the card. */
function tool(id: string, title: string, idea: string, puzzles: string[], examples: Example[]): Tool {
  let next = 0
  const make = (): Item => {
    const e = examples[next++ % examples.length]
    return { text: e.q, answer: e.answer, show: e.show, steps: e.steps }
  }
  return { id, zone: 'easy', title, idea, make, puzzles }
}

export const TOOL_EXAMPLES: Record<string, Example[]> = {
  'worst-case': [
    {
      q: 'A bag holds 5 red, 5 blue and 5 green marbles. Without looking, how many must you take to be sure of two the same colour?',
      answer: 4,
      show: '4 marbles',
      steps: ['Imagine the worst luck: every marble so far is a different colour', 'There are only 3 colours, so that can last for 3 marbles', 'The 4th has to repeat a colour'],
    },
    {
      q: 'Same bag: 5 red, 5 blue, 5 green. How many must you take to be sure of at least one red?',
      answer: 11,
      show: '11 marbles',
      steps: ['Worst luck: you keep drawing anything but red', 'There are 10 marbles that are not red', 'After those 10, the 11th must be red'],
    },
  ],
  backwards: [
    {
      q: 'I think of a number, double it, add 6 and get 20. What was my number?',
      answer: 7,
      show: '7',
      steps: ['Start from the end, 20, and undo the last step: 20 − 6 = 14', 'Undo the step before it: 14 ÷ 2 = 7', 'Check forwards: 7 × 2 + 6 = 20'],
    },
    {
      q: 'A leaking tank loses half its water every day. After 3 days, 5 litres are left. How much did it start with?',
      answer: 40,
      show: '40 litres',
      steps: ['Going back one day undoes a halving, so double', '5 → 10 → 20 → 40 over the three days', 'It started with 40 litres'],
    },
  ],
  'double-count': [
    {
      q: 'Five teams each play every other team once. How many matches are there?',
      answer: 10,
      show: '10 matches',
      steps: ['One team plays 4 matches', '5 teams × 4 = 20, but that counts every match twice, once for each side', '20 ÷ 2 = 10'],
    },
    {
      q: 'How many diagonals does a hexagon have?',
      answer: 9,
      show: '9 diagonals',
      steps: ['From one corner, 3 of the other corners are not neighbours, so 3 diagonals start there', '6 corners × 3 = 18, but each diagonal was counted from both of its ends', '18 ÷ 2 = 9'],
    },
  ],
  'assume-test': [
    {
      q: 'Knights always tell the truth and liars always lie. A says: “B is a liar.” B says: “We are the same kind.” How many knights are there?',
      answer: 1,
      show: '1 knight (A)',
      steps: [
        'Suppose A is a knight. Then B is a liar, so B’s sentence is false: they are different kinds. That fits',
        'Suppose A is a liar. Then B is a knight, so B’s sentence is true: they are the same kind. But a liar and a knight are not. Contradiction',
        'Only the first case survives: A is a knight, B is a liar',
      ],
    },
    {
      q: 'One of three hatchlings broke a vase, and exactly one of them tells the truth. Ann: “Bea did it.” Bea: “I did not do it.” Cy: “I did not do it.” Who broke it?',
      answer: 3,
      show: 'Cy',
      steps: [
        'Do not hunt for the truth-teller. Try each culprit and count the true sentences',
        'If Ann did it: Bea and Cy both tell the truth, two. If Bea did it: Ann and Cy tell the truth, two',
        'If Cy did it: only Bea tells the truth. Exactly one, so it was Cy',
      ],
    },
  ],
  'list-outcomes': [
    {
      q: 'Two fair coins are flipped. What is the probability of exactly one head?',
      answer: 0.5,
      show: '1/2',
      steps: ['Write out every outcome: HH, HT, TH, TT. Four, all equally likely', 'Exactly one head: HT and TH', '2 out of 4 = 1/2'],
    },
    {
      q: 'You roll two fair dice. What is the probability that both show the same number?',
      answer: 1 / 6,
      show: '1/6',
      steps: ['Two dice give 6 × 6 = 36 equally likely outcomes', 'The doubles are 1-1, 2-2, 3-3, 4-4, 5-5, 6-6: six of them', '6 out of 36 = 1/6'],
    },
  ],
  'split-tests': [
    {
      q: 'I pick a whole number from 1 to 100. After each guess I say “higher”, “lower” or “yes”. How many guesses do you need to be sure of getting it?',
      answer: 7,
      show: '7 guesses',
      steps: ['Guess the middle, so that either reply throws away half of what is left', '100 → 50 → 25 → 12 → 6 → 3 → 1', 'Six guesses can leave one number untested, so the 7th is certain'],
    },
    {
      q: 'One of 27 coins is heavier. With a two-pan balance, how many weighings always find it?',
      answer: 3,
      show: '3 weighings',
      steps: ['A balance gives three answers: left heavy, right heavy, or level. So split into three equal groups, not two', 'Weigh 9 against 9, with 9 left off. Whichever way it goes, you know which 9', '27 → 9 → 3 → 1: three weighings'],
    },
  ],
  concrete: [
    {
      q: 'A price goes up by 50% and then down by 50%. What percentage of the original price is it now?',
      answer: 75,
      show: '75%',
      steps: ['No price is given, so choose one: 100', 'Up 50%: 150. Down 50% of that: 75', '75 out of the original 100 is 75%, not 100%'],
    },
    {
      q: 'You walk up a hill at 2 km/h and back down the same path at 6 km/h. What is your average speed?',
      answer: 3,
      show: '3 km/h',
      steps: ['No distance is given, so choose one that divides nicely: 6 km each way', 'Up takes 3 hours, down takes 1 hour: 12 km in 4 hours', '12 ÷ 4 = 3 km/h, not the 4 you get by averaging the speeds'],
    },
  ],
  states: [
    {
      q: 'You have a 9 litre jug, a 4 litre jug and a tap. What is the fewest moves (fill, empty or pour) that leaves exactly 1 litre in a jug?',
      answer: 4,
      show: '4 moves',
      steps: [
        'Write each situation as a pair (big, small), starting from (0, 0), and list where each move leads',
        'Fill the big jug (9, 0). Pour into the small one (5, 4). Empty the small one (5, 0)',
        'Pour again: (1, 4). One litre is left in the big jug after 4 moves',
      ],
    },
    {
      q: 'You have a 3 litre jug, a 5 litre jug and a tap. What is the fewest moves that leaves exactly 1 litre in a jug?',
      answer: 4,
      show: '4 moves',
      steps: [
        'Write each situation as (small, big) and follow the moves',
        'Fill the small jug (3, 0) and pour it into the big one (0, 3)',
        'Fill the small jug again (3, 3) and pour until the big one is full: (1, 5). One litre stays behind',
      ],
    },
  ],
}

export const TOOLS: Tool[] = [
  tool('worst-case', 'Assume the worst luck', 'To be certain, picture the unluckiest run possible and go one step past it.', ['socks', 'towers'], TOOL_EXAMPLES['worst-case']),
  tool('concrete', 'Make it concrete', 'If a question feels slippery or gives no quantities, put in real numbers or draw the line-up.', ['overtake', 'egg', 'clock', 'speed'], TOOL_EXAMPLES.concrete),
  tool('double-count', 'Count, then fix the double count', 'Count the easy way, notice what you counted more than once, and divide it out.', ['handshakes', 'doors'], TOOL_EXAMPLES['double-count']),
  tool('assume-test', 'Assume and test', 'Do not search for the truth directly. Suppose one case and see whether it breaks a rule.', ['knights', 'chests'], TOOL_EXAMPLES['assume-test']),
  tool('backwards', 'Start from the end', 'When the final state is known, undo the steps one at a time.', ['wildfire'], TOOL_EXAMPLES.backwards),
  tool('list-outcomes', 'List every outcome', 'Chance questions get easy once every equally likely outcome is written down.', ['flips', 'dice', 'caves'], TOOL_EXAMPLES['list-outcomes']),
  tool('states', 'Map the states', 'Write the situation as a state, list the legal moves from it, and never walk back into a state you have seen.', ['ferry', 'jugs'], TOOL_EXAMPLES.states),
  tool('split-tests', 'Make every test count', 'Count how many answers one test can give, then split the suspects into that many equal groups.', ['coins', 'potions', 'races'], TOOL_EXAMPLES['split-tests']),
]

/** A puzzle as a bank entry. The wording lives in the puzzle itself (it is markup), so only the id, options and written reasoning are kept. */
export const LOGIC_FROM = 'logic:'
/** The words of a prompt written as markup. */
function plain(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(plain).join(' ')
  if (isValidElement<{ children?: ReactNode }>(node)) return plain(node.props.children)
  return ''
}
/** Puzzles explained by an interactive scene have no written solution; their scripted hints carry the reasoning instead. */
export const puzzleItem = (p: Puzzle): Item => ({
  text: `${p.title}. ${plain(p.prompt).replace(/\s+/g, ' ').trim()}`,
  answer: p.answer ?? 0,
  steps: p.solution ?? p.hints,
  choices: p.options,
  from: `${LOGIC_FROM}${p.id}`,
})
export const puzzleFrom = (from: string | undefined) => (from?.startsWith(LOGIC_FROM) ? PUZZLES.find((p) => p.id === from.slice(LOGIC_FROM.length)) : undefined)
