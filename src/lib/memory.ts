/**
 * Memory course. Every question shows something to memorise, hides it, then asks.
 * Each lesson teaches one technique (chunking, linking, picturing a scene) on material that needs it.
 * Builders are pure apart from the order of the choices, so tests can check them.
 */
import { zones, type Course, type Item, type Method, type Study, type Tile } from './course'
import { random } from './rng'

const ri = (a: number, b: number) => Math.floor(random() * (b - a + 1)) + a
const pick = <T>(xs: readonly T[]): T => xs[ri(0, xs.length - 1)]
const shuffle = <T>(xs: readonly T[]): T[] => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(0, i)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const take = <T>(xs: readonly T[], n: number) => shuffle(xs).slice(0, n)

/* invented names and everyday nouns, nothing here refers to a real person or place */
export const NAMES = ['Mira', 'Tovin', 'Kessa', 'Brannoc', 'Ilse', 'Dorrin', 'Yara', 'Petch', 'Olwen', 'Garrik', 'Sunniva', 'Hale']
export const TRADES = ['baker', 'ferryman', 'mapmaker', 'smith', 'herder', 'weaver', 'beekeeper', 'lamplighter', 'miller', 'falconer']
export const COLOURS = ['red', 'green', 'blue', 'yellow', 'white', 'black', 'silver', 'purple']
export const THINGS = ['lantern', 'kettle', 'saddle', 'drum', 'compass', 'blanket', 'ladder', 'mirror', 'anchor', 'basket']
export const GOODS = ['apples', 'candles', 'ropes', 'eggs', 'loaves', 'arrows', 'jars', 'coins']
export const PLACES = ['the mill', 'the harbour', 'the old bridge', 'the market', 'the watchtower', 'the orchard', 'the quarry', 'the ferry dock']
export const WORDS = [
  'anchor',
  'candle',
  'river',
  'saddle',
  'thunder',
  'ladder',
  'pepper',
  'mirror',
  'falcon',
  'garden',
  'hammer',
  'island',
  'lantern',
  'meadow',
  'needle',
  'orchard',
  'pebble',
  'ribbon',
  'shadow',
  'tunnel',
  'velvet',
  'window',
  'copper',
  'button',
]
export const DEEDS = [
  'lit the lantern',
  'crossed the bridge',
  'counted the coins',
  'fed the dragon',
  'mended the net',
  'woke the baker',
  'filled the kettle',
  'climbed the tower',
  'rang the bell',
  'sharpened the axe',
]
const ORDINAL = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']

/** worded multiple choice with the right answer and three distinct wrong ones, shuffled */
function ask(text: string, study: Study, right: string, wrong: string[], steps: string[]): Item {
  const others = [...new Set(wrong)].filter((w) => w !== right).slice(0, 3)
  if (others.length < 3) throw new Error(`memory question needs three wrong choices: ${text}`)
  const choices = shuffle([right, ...others])
  return { text, answer: choices.indexOf(right), show: right, steps, study, choices }
}

/* ------------------------------- numbers ------------------------------- */

const chunks = (d: string, sizes: number[]) => {
  const out: string[] = []
  let at = 0
  for (const n of sizes) {
    out.push(d.slice(at, at + n))
    at += n
  }
  return out.filter(Boolean)
}

/** type back a number, `sizes` is how the lesson suggests cutting it up */
function digits(d: string, seconds: number, sizes: number[]): Item {
  const parts = chunks(d, sizes)
  return {
    text: 'Type the number you saw.',
    answer: Number(d),
    show: d,
    study: { seconds, style: 'digits', lines: [d.split('').join(' ')] },
    steps: [
      `Holding ${d.length} separate digits is hard, so cut the number into ${parts.length} pieces: ${parts.join(' · ')}`,
      'Say the pieces once, with a beat between them, like a phone number',
      `Read the pieces back in order: ${d}`,
    ],
  }
}

/** type a number back to front */
function reversed(d: string, seconds: number): Item {
  const back = d.split('').reverse().join('')
  return {
    text: 'Type the digits in reverse order, last one first.',
    answer: Number(back),
    show: back,
    study: { seconds, style: 'digits', lines: [d.split('').join(' ')] },
    steps: [
      `A sound is hard to reverse, so picture the digits written in a row: ${d.split('').join(' ')}`,
      'Keep the picture still and read it from the right-hand end',
      `From the right: ${back}`,
    ],
  }
}

/* ------------------------------- words ------------------------------- */

const listStudy = (words: string[], seconds: number): Study => ({ seconds, style: 'list', lines: words })

/** which word stood at a given place in the list? */
function wordAt(words: string[], pos: number, seconds: number): Item {
  const right = words[pos]
  return ask(`Which word was ${ORDINAL[pos]} on the list?`, listStudy(words, seconds), right, shuffle(words.filter((w) => w !== right)), [
    `Chain the words into one silly picture, each one doing something to the next: ${words.join(' → ')}`,
    'To find a place in the list, walk the chain from the start and count the links',
    `Link number ${pos + 1} is “${right}”`,
  ])
}

/** which word followed another? */
function wordAfter(words: string[], i: number, seconds: number): Item {
  const right = words[i + 1]
  const lures = [words[i - 1], words[i + 2], ...shuffle(words.filter((w) => w !== right && w !== words[i]))].filter(Boolean)
  return ask(`Which word came right after “${words[i]}”?`, listStudy(words, seconds), right, lures, [
    'A long list will not fit in your head as a list, so link each word only to the next one, pair by pair',
    `This question needs only one link. Picture “${words[i]}” and see what it was attached to`,
    `“${words[i]}” led to “${right}”`,
  ])
}

/** names matched with trades */
function pairs(people: [string, string][], who: number, spare: string, seconds: number): Item {
  const [name, trade] = people[who]
  return ask(
    `What was ${name}’s trade?`,
    { seconds, style: 'list', lines: people.map(([n, t]) => `${n} · ${t}`) },
    trade,
    [...shuffle(people.filter((_, i) => i !== who).map(([, t]) => t)), spare],
    [
      'A name and a fact do not stick together on their own, so glue them with a picture',
      `See each person at work: ${people.map(([n, t]) => `${n} as a ${t}`).join(', ')}`,
      `Call up the picture of ${name}: a ${trade}`,
    ],
  )
}

/* ------------------------------- boards ------------------------------- */

const board = (on: number[], side: number): Tile => ({ kind: 'dots', side, on: [...on].sort((a, b) => a - b) })

/** pick the board you saw from four that differ by one cell each */
function boardRecall(on: number[], side: number, seconds: number, moves: [number, number][]): Item {
  const answer = board(on, side)
  // each wrong board moves one lit cell to an unlit place
  const wrong = moves.map(([from, to]) => board([...on.filter((c) => c !== from), to], side))
  const options = shuffle([answer, ...wrong])
  return {
    text: 'Which board did you see?',
    answer: options.indexOf(answer),
    study: { seconds, style: 'board', tile: answer },
    options,
    steps: [
      `Take the ${on.length} dots in at once and see the one shape they make together`,
      'Give the shape a name (a corner, a line, a zigzag) and note which row it starts on',
      'The wrong boards each have one dot out of place. Check the shape first, then its position',
    ],
  }
}

/** three distinct single-cell moves for a board */
function randomMoves(on: number[], side: number): [number, number][] {
  const off = shuffle(Array.from({ length: side * side }, (_, i) => i).filter((c) => !on.includes(c)))
  const from = shuffle(on)
  return [0, 1, 2].map((i) => [from[i % from.length], off[i]] as [number, number])
}

/* ------------------------------- stories ------------------------------- */

export interface Tale {
  hero: string
  trade: string
  from: string
  to: string
  goods: string
  start: number
  buyer: string
  bought: number
  colour: string
  thing: string
}

export const taleLines = (t: Tale) => [
  `${t.hero} the ${t.trade} left ${t.from} at dawn carrying ${t.start} ${t.goods}.`,
  `On the road ${t.buyer} bought ${t.bought} of them and paid with a ${t.colour} ${t.thing}.`,
  `By nightfall ${t.hero} had reached ${t.to}.`,
]

const film = (t: Tale) => [
  `Forget the exact wording and run it as a short film: ${t.hero}, a ${t.trade}, walking out of ${t.from} with an armful of ${t.goods}`,
  `Make each fact odd enough to stick: ${t.buyer} hands over a glowing ${t.colour} ${t.thing}, and the last shot is ${t.to} at night`,
]

export type Detail = 'buyer' | 'colour' | 'thing' | 'to' | 'trade'

/** a question about one detail of the story, `spare` supplies wrong choices that were never in it */
function taleDetail(t: Tale, detail: Detail, spare: string[], seconds: number): Item {
  const study: Study = { seconds, style: 'story', lines: taleLines(t) }
  const q: Record<Detail, [string, string, string[]]> = {
    buyer: [`Who bought some of the ${t.goods}?`, t.buyer, [t.hero, ...spare]],
    colour: [`What colour was the ${t.thing}?`, t.colour, spare],
    thing: [`What did ${t.buyer} pay with?`, t.thing, spare],
    to: [`Where was ${t.hero} by nightfall?`, t.to, [t.from, ...spare]],
    trade: [`What was ${t.hero}’s trade?`, t.trade, spare],
  }
  const [text, right, wrong] = q[detail]
  return ask(text, study, right, wrong, [...film(t), `Replay the film to the scene you were asked about: ${right}`])
}

export type Count = 'start' | 'bought' | 'left'

/** a question about a number in the story, "left" needs two of them */
function taleCount(t: Tale, count: Count, seconds: number): Item {
  const text = {
    start: `How many ${t.goods} did ${t.hero} set out with?`,
    bought: `How many ${t.goods} did ${t.buyer} buy?`,
    left: `How many ${t.goods} did ${t.hero} have left?`,
  }[count]
  const answer = { start: t.start, bought: t.bought, left: t.start - t.bought }[count]
  return {
    text,
    answer,
    study: { seconds, style: 'story', lines: taleLines(t) },
    steps: [
      'Numbers slide out of a story unless you pin them to something you can see',
      `See ${t.start} ${t.goods} stacked in ${t.hero}’s arms, then ${t.buyer} lifting ${t.bought} of them off the top`,
      count === 'left' ? `${t.start} − ${t.bought} = ${answer}` : `The number you were asked for is ${answer}`,
    ],
  }
}

/** four things done in order, asking which came right after one of them */
function taleOrder(hero: string, deeds: string[], i: number, spare: string, seconds: number): Item {
  const right = deeds[i + 1]
  const gerund = (d: string) =>
    d.replace(
      /^(\w+)/,
      (v) =>
        (
          ({
            lit: 'lighting',
            crossed: 'crossing',
            counted: 'counting',
            fed: 'feeding',
            mended: 'mending',
            woke: 'waking',
            filled: 'filling',
            climbed: 'climbing',
            rang: 'ringing',
            sharpened: 'sharpening',
          }) as Record<string, string>
        )[v] ?? v,
    )
  return ask(
    `What did ${hero} do right after ${gerund(deeds[i])}?`,
    {
      seconds,
      style: 'story',
      lines: [`First ${hero} ${deeds[0]}.`, `Then ${hero} ${deeds[1]}.`, `After that ${hero} ${deeds[2]}.`, `Last of all ${hero} ${deeds[3]}.`],
    },
    right,
    [...shuffle(deeds.filter((_, k) => k !== i && k !== i + 1)), spare],
    [
      'Order is the first thing to blur. Fix it by walking a route you know and leaving one event at each stop',
      `Front door: ${hero} ${deeds[0]}. Hallway: ${deeds[1]}. Kitchen: ${deeds[2]}. Back door: ${deeds[3]}`,
      `Walk to the stop after “${deeds[i]}”: ${right}`,
    ],
  )
}

/* ------------------------------- more words, boards and numbers ------------------------------- */

/** which word went with another, from pairs of plain words */
function partner(couples: [string, string][], who: number, spare: string, seconds: number): Item {
  const [word, right] = couples[who]
  return ask(
    `Which word went with “${word}”?`,
    { seconds, style: 'list', lines: couples.map(([a, b]) => `${a} · ${b}`) },
    right,
    [...shuffle(couples.filter((_, i) => i !== who).map(([, b]) => b)), spare],
    [
      'Two plain words will not stay together, so put each pair into one picture',
      `See each pair as a scene: ${couples.map(([a, b]) => `${a} with ${b}`).join(', ')}`,
      `Call up the scene for “${word}”: ${right}`,
    ],
  )
}

/** one word shows up twice in a short list */
function repeated(words: string[], first: number, second: number, seconds: number): Item {
  const list = words.slice()
  list.splice(second, 0, words[first])
  const right = words[first]
  return ask(
    'Which word was on the list twice?',
    listStudy(list, seconds),
    right,
    words.filter((w) => w !== right),
    [
      'Say each word once and give it a picture. A word you have already pictured feels familiar when it comes round again',
      `The list was ${list.join(', ')}`,
      `“${right}” came at place ${first + 1} and again at place ${second + 1}`,
    ],
  )
}

/** which of four words was never on the list */
function absent(words: string[], outsider: string, seconds: number): Item {
  return ask('Which of these words was not on the list?', listStudy(words, seconds), outsider, shuffle(words), [
    `Chain the words into one scene so that each has its own place in it: ${words.join(' → ')}`,
    'Test each choice against the scene. A word that belongs slides into place, and a stranger does not',
    `“${outsider}” was never in the scene`,
  ])
}

const cellsAfter = (on: number[], side: number, move: (r: number, c: number) => [number, number]) =>
  on.map((cell) => {
    const [r, c] = move(Math.floor(cell / side), cell % side)
    return r * side + c
  })

/** pick the board that is the one you saw with left and right swapped */
function mirrorBoard(on: number[], side: number, seconds: number): Item {
  const flip = (move: (r: number, c: number) => [number, number]) => board(cellsAfter(on, side, move), side)
  const answer = flip((r, c) => [r, side - 1 - c])
  const wrong = [flip((r, c) => [side - 1 - r, c]), flip((r, c) => [side - 1 - r, side - 1 - c]), board(on, side)]
  if (new Set([answer, ...wrong].map((t) => JSON.stringify(t))).size < 4) throw new Error('mirror question needs four different boards')
  const options = shuffle([answer, ...wrong])
  return {
    text: 'Which board is the one you saw with left and right swapped?',
    answer: options.indexOf(answer),
    study: { seconds, style: 'board', tile: board(on, side) },
    options,
    steps: [
      `Take the ${on.length} dots in as one shape and see which side it leans towards`,
      'Mirror it in your head: whatever is on the left goes to the right, and every dot stays in its own row',
      'One board is that mirror image. The others are the original, the same shape upside down, and turned right round',
    ],
  }
}

/** who had the most or the fewest, from a short list of amounts */
function extreme(people: [string, number][], goods: string, most: boolean, seconds: number): Item {
  const counts = people.map(([, n]) => n)
  const target = most ? Math.max(...counts) : Math.min(...counts)
  const winner = people[counts.indexOf(target)][0]
  return ask(
    `Who carried the ${most ? 'most' : 'fewest'} ${goods}?`,
    { seconds, style: 'list', lines: people.map(([name, n]) => `${name} carried ${n} ${goods}`) },
    winner,
    people.map(([name]) => name),
    [
      'Digits slip away, but sizes stay. Turn each amount into a pile and picture the piles side by side',
      `The piles: ${people.map(([name, n]) => `${name} ${n}`).join(', ')}`,
      `The ${most ? 'tallest' : 'shortest'} pile, ${target}, is ${winner}’s`,
    ],
  )
}

/** type a number with its two halves swapped */
function swapped(d: string, seconds: number): Item {
  const [a, b] = [d.slice(0, 3), d.slice(3)]
  return {
    text: 'Type the number with its halves swapped, the last three digits first.',
    answer: Number(b + a),
    show: b + a,
    study: { seconds, style: 'digits', lines: [d.split('').join(' ')] },
    steps: [
      `Cut the number into two halves of three: ${a} · ${b}`,
      'Swap the halves in your picture, as if lifting the second one over the first',
      `Read the new order out loud: ${b + a}`,
    ],
  }
}

/** type the digits smallest first */
function ordered(d: string, seconds: number): Item {
  const out = d.split('').sort().join('')
  return {
    text: 'Type the same digits in order, smallest first.',
    answer: Number(out),
    show: out,
    study: { seconds, style: 'digits', lines: [d.split('').join(' ')] },
    steps: [
      `A sound is hard to sort, so keep the digits as a picture in a row: ${d.split('').join(' ')}`,
      'Sweep through it once for the smallest digit, as many times as it appears, then the next smallest, and on up',
      `Read what you collected: ${out}`,
    ],
  }
}

/** which word stood so many places from the end of a long list */
function wordFromEnd(words: string[], n: number, seconds: number): Item {
  const at = words.length - n
  const right = words[at]
  return ask(
    `Which word was ${ORDINAL[n - 1]} from the end of the list?`,
    listStudy(words, seconds),
    right,
    [words[at + 1], words[at - 1], ...shuffle(words)],
    [
      `Link each word to the next in one chain: ${words.join(' → ')}`,
      `Counting from the end means walking the chain backwards. Start on the last link and step back ${n - 1} ${n === 2 ? 'place' : 'places'}`,
      `That is link number ${at + 1} from the start: “${right}”`,
    ],
  )
}

/** pure builders, exported for tests */
export const build = {
  digits,
  reversed,
  wordAt,
  wordAfter,
  pairs,
  boardRecall,
  taleDetail,
  taleCount,
  taleOrder,
  partner,
  repeated,
  absent,
  mirrorBoard,
  extreme,
  swapped,
  ordered,
  wordFromEnd,
}

/* ------------------------------- random parameters ------------------------------- */

/** n random digits, the first and last are never 0 so the number survives being typed forwards or backwards */
function randomDigits(n: number) {
  let d = ''
  for (let i = 0; i < n; i++) d += i === 0 || i === n - 1 ? ri(1, 9) : ri(0, 9)
  return d
}

function randomTale(): Tale {
  const [hero, buyer] = take(NAMES, 2)
  const [from, to] = take(PLACES, 2)
  return { hero, buyer, from, to, trade: pick(TRADES), goods: pick(GOODS), start: ri(12, 40), bought: ri(3, 9), colour: pick(COLOURS), thing: pick(THINGS) }
}

function randomDetail(seconds: number): Item {
  const t = randomTale()
  const detail = pick(['buyer', 'colour', 'thing', 'to', 'trade'] as const)
  const pool = { buyer: NAMES.filter((n) => n !== t.hero), colour: COLOURS, thing: THINGS, to: PLACES.filter((p) => p !== t.from), trade: TRADES }[detail]
  return taleDetail(
    t,
    detail,
    take(
      pool.filter((x) => x !== t[detail]),
      3,
    ),
    seconds,
  )
}

function randomBoard(side: number, cells: number, seconds: number): Item {
  const on = take(
    Array.from({ length: side * side }, (_, i) => i),
    cells,
  )
  return boardRecall(on, side, seconds, randomMoves(on, side))
}

function randomPairs(n: number, seconds: number): Item {
  const names = take(NAMES, n)
  const trades = take(TRADES, n + 1)
  return pairs(
    names.map((name, i) => [name, trades[i]] as [string, string]),
    ri(0, n - 1),
    trades[n],
    seconds,
  )
}

function randomOrder(seconds: number): Item {
  const deeds = take(DEEDS, 5)
  return taleOrder(pick(NAMES), deeds.slice(0, 4), ri(0, 2), deeds[4], seconds)
}

function randomPartner(seconds: number): Item {
  const w = take(WORDS, 7)
  const couples = [0, 1, 2].map((i) => [w[2 * i], w[2 * i + 1]] as [string, string])
  return partner(couples, ri(0, 2), w[6], seconds)
}

function randomRepeat(seconds: number): Item {
  const first = ri(0, 2)
  return repeated(take(WORDS, 4), first, ri(first + 1, 4), seconds)
}

function randomAbsent(seconds: number): Item {
  const w = take(WORDS, 6)
  return absent(w.slice(0, 5), w[5], seconds)
}

/** a board that looks different when mirrored, turned upside down and turned right round */
function randomMirror(seconds: number): Item {
  for (;;) {
    try {
      return mirrorBoard(take([0, 1, 2, 3, 4, 5, 6, 7, 8], 4), 3, seconds)
    } catch {
      // a board that matches one of its own reflections, so try another
    }
  }
}

function randomExtreme(seconds: number): Item {
  const counts = take(
    Array.from({ length: 36 }, (_, i) => i + 5),
    4,
  )
  const names = take(NAMES, 4)
  return extreme(
    names.map((name, i) => [name, counts[i]] as [string, number]),
    pick(GOODS),
    random() < 0.5,
    seconds,
  )
}

/** six digits with a middle digit that is not 0, so the swapped number survives being typed */
function randomHalves(): string {
  for (;;) {
    const d = randomDigits(6)
    if (d[3] !== '0') return d
  }
}

/** seven digits from 1 to 9 that are not already in order */
function randomMixed(seconds: number): Item {
  for (;;) {
    const d = Array.from({ length: 7 }, () => ri(1, 9)).join('')
    if (d !== d.split('').sort().join('')) return ordered(d, seconds)
  }
}

const METHODS: Method[] = [
  {
    id: 'm-chunk',
    zone: 'easy',
    title: 'Chunk a number',
    idea: 'Six digits are hard to hold and three pairs are easy, so cut a number into pieces first.',
    make: () => digits(randomDigits(6), 5, [2, 2, 2]),
  },
  {
    id: 'm-link',
    zone: 'easy',
    title: 'Link the words',
    idea: 'Join each word to the next with a silly picture, and the list holds itself together.',
    make: () => wordAt(take(WORDS, 4), ri(0, 3), 6),
  },
  {
    id: 'm-shape',
    zone: 'easy',
    title: 'See the shape',
    idea: 'Separate dots are several things to remember. The shape they make is one.',
    make: () => randomBoard(3, 3, 3),
  },
  {
    id: 'm-partner',
    zone: 'easy',
    title: 'Picture the pair',
    idea: 'Two plain words do not stay together. Put them into one picture and they do.',
    make: () => randomPartner(7),
  },
  {
    id: 'm-repeat',
    zone: 'easy',
    title: 'Spot the repeat',
    idea: 'Give every word a picture as it goes past. The one that comes round again feels familiar.',
    make: () => randomRepeat(6),
  },

  {
    id: 'm-reverse',
    zone: 'medium',
    title: 'Hold it and flip it',
    idea: 'To work on something in your head, picture it. A picture can be read from either end, and a sound is hard to reverse.',
    make: () => reversed(randomDigits(5), 5),
  },
  {
    id: 'm-film',
    zone: 'medium',
    title: 'Run it as a film',
    idea: 'A story sticks when you watch it happen. Turn the sentences into scenes.',
    make: () => randomDetail(12),
  },
  {
    id: 'm-pairs',
    zone: 'medium',
    title: 'Names and faces of work',
    idea: 'Glue a name to a fact by picturing the person doing it.',
    make: () => randomPairs(3, 8),
  },
  {
    id: 'm-absent',
    zone: 'medium',
    title: 'Who was never there',
    idea: 'Build one scene from the list. Anything that does not fit into it was never on the list.',
    make: () => randomAbsent(8),
  },
  {
    id: 'm-mirror',
    zone: 'medium',
    title: 'Mirror the board',
    idea: 'Hold the shape as one picture, then flip the picture, not the dots one by one.',
    make: () => randomMirror(4),
  },

  {
    id: 'm-long',
    zone: 'hard',
    title: 'A ten-digit number',
    idea: 'Cut it the way phone numbers are cut: three, three, four. Three pieces fit where ten digits do not.',
    make: () => digits(randomDigits(10), 9, [3, 3, 4]),
  },
  {
    id: 'm-ledger',
    zone: 'hard',
    title: 'Numbers inside a story',
    idea: 'Pin each number to something you can see, so it becomes part of the scene.',
    make: () => taleCount(randomTale(), pick(['start', 'bought', 'left'] as const), 12),
  },
  {
    id: 'm-board',
    zone: 'hard',
    title: 'A crowded board',
    idea: 'Split a busy board into two or three small shapes and remember where each one sits.',
    make: () => randomBoard(4, 6, 5),
  },
  {
    id: 'm-most',
    zone: 'hard',
    title: 'Who had the most',
    idea: 'Turn each amount into a pile and picture the piles side by side. Sizes are easier to hold than digits.',
    make: () => randomExtreme(9),
  },
  {
    id: 'm-swap',
    zone: 'hard',
    title: 'Swap the halves',
    idea: 'Cut a number into two halves, then swap the halves as pictures before saying them.',
    make: () => swapped(randomHalves(), 7),
  },

  {
    id: 'm-chain',
    zone: 'insane',
    title: 'An eight-word chain',
    idea: 'Past seven or so items a list will not hold. Stop treating it as a list and remember the links.',
    make: () => wordAfter(take(WORDS, 8), ri(0, 6), 14),
  },
  {
    id: 'm-order',
    zone: 'insane',
    title: 'What happened when',
    idea: 'To keep events in order, place them along a route you already know, one event per stop.',
    make: () => randomOrder(10),
  },
  {
    id: 'm-reverse-long',
    zone: 'insane',
    title: 'Seven digits backwards',
    idea: 'Chunk first, then flip: reverse the order of the pieces, and each piece inside itself.',
    make: () => reversed(randomDigits(7), 7),
  },
  {
    id: 'm-sorted',
    zone: 'insane',
    title: 'Digits in order',
    idea: 'A sound is hard to sort and a picture is not. Keep the digits in a row and sweep through it from the smallest up.',
    make: () => randomMixed(7),
  },
  {
    id: 'm-from-end',
    zone: 'insane',
    title: 'Count back from the end',
    idea: 'To count backwards through a list, walk its chain of links from the last one.',
    make: () => wordFromEnd(take(WORDS, 8), ri(2, 4), 14),
  },
]

export const MEMORY: Course = {
  skill: 'memory',
  zones: zones({
    easy: 'Short numbers, short lists and small boards, each with one technique.',
    medium: 'Working memory: flip a number, and keep stories and pairs.',
    hard: 'Longer material that only fits once it is organised.',
    insane: 'Chains, sequences and reversals past the usual limit of memory.',
  }),
  methods: METHODS,
}
