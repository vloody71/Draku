import type { ReactNode } from 'react'
import { ChestsExplain, CoinsExplain, DiceExplain, HandshakeExplain, SequenceExplain } from '../components/Explainers'
import {
  CavesExplain,
  ClockExplain,
  EggExplain,
  FlipsExplain,
  KnightsExplain,
  OvertakeExplain,
  SocksExplain,
  SpeedExplain,
  WildfireExplain,
} from '../components/Explainers2'

export interface Puzzle {
  id: string
  title: string
  tag: 'Deduction' | 'Patterns' | 'Probability' | 'Strategy' | 'Counting' | 'Numbers'
  rating: number
  prompt: ReactNode
  /** multiple-choice options, omitted for the playable lab */
  options?: string[]
  answer?: number
  /** Alden's scripted hints, shown one at a time */
  hints: string[]
  explain?: () => ReactNode
  /** written reasoning, shown step by step after the answer when there is no interactive explainer */
  solution?: string[]
  lab?: 'ferry' | 'jugs'
}

export const PUZZLE_TAGS: Puzzle['tag'][] = ['Deduction', 'Numbers', 'Counting', 'Patterns', 'Probability', 'Strategy']

/** kept in rating order, easiest first */
export const PUZZLES: Puzzle[] = [
  {
    id: 'overtake',
    title: 'The overtake',
    tag: 'Deduction',
    rating: 750,
    prompt: <>In a race you overtake the runner who is in second place. What place are you in now?</>,
    options: ['First', 'Second', 'Third'],
    answer: 1,
    hints: ['Picture three runners in a line, with you behind the second one.', 'Has anything happened to the runner in first place?'],
    explain: () => <OvertakeExplain />,
  },
  {
    id: 'socks',
    title: 'Socks in the dark',
    tag: 'Counting',
    rating: 800,
    prompt: (
      <>
        A drawer holds 10 black and 10 white socks. The room is pitch dark. What is the fewest socks you must pull out to be <b>certain</b> of a matching pair?
      </>
    ),
    options: ['2', '3', '11', '12'],
    answer: 1,
    hints: ['“Certain” means it must work even with the worst luck.', 'What is the worst that can happen with your first two socks?'],
    explain: () => <SocksExplain />,
  },
  {
    id: 'sequence',
    title: 'The climbing numbers',
    tag: 'Patterns',
    rating: 850,
    prompt: (
      <>
        What comes next? <b className="num">2, 6, 12, 20, 30, ?</b>
      </>
    ),
    options: ['36', '40', '42', '44'],
    answer: 2,
    hints: ['Write down the difference between each pair of neighbours.', 'The differences are 4, 6, 8, 10. What is the next one?'],
    explain: () => <SequenceExplain />,
  },
  {
    id: 'handshakes',
    title: 'Six at a party',
    tag: 'Counting',
    rating: 900,
    prompt: <>Six people meet, and everyone shakes hands with everyone else exactly once. How many handshakes?</>,
    options: ['12', '15', '30', '36'],
    answer: 1,
    hints: ['How many hands does one person shake?', 'If you multiply 6 × 5, how many times did you count each handshake?'],
    explain: () => <HandshakeExplain />,
  },
  {
    id: 'egg',
    title: 'The egg and the nest',
    tag: 'Numbers',
    rating: 900,
    prompt: (
      <>
        A dragon egg and its nest cost 110 coins together. The egg costs 100 coins <b>more than</b> the nest. How much is the nest?
      </>
    ),
    options: ['5', '10', '15', '20'],
    answer: 0,
    hints: [
      'Check your first instinct: if the nest is 10, what does the egg cost, and what is the total?',
      'Call the nest n. Then the egg is n + 100, and together they make 110.',
    ],
    explain: () => <EggExplain />,
  },
  {
    id: 'knights',
    title: 'Knights and liars',
    tag: 'Deduction',
    rating: 950,
    prompt: (
      <>
        On this island knights always tell the truth and liars always lie. You meet A and B.
        <span className="quote">A: “We are both liars.”</span>
        What are they?
      </>
    ),
    options: ['Both knights', 'A knight, B liar', 'A liar, B knight', 'Both liars'],
    answer: 2,
    hints: ['Could a knight ever say “I am a liar”?', 'So A is a liar, which makes the sentence false. What does that say about B?'],
    explain: () => <KnightsExplain />,
  },
  {
    id: 'wildfire',
    title: 'The doubling fire',
    tag: 'Patterns',
    rating: 950,
    prompt: (
      <>
        A dragon sets a field alight. The burning area doubles every day, and on day 30 the whole field is burning. On which day was exactly half of it burning?
      </>
    ),
    options: ['Day 15', 'Day 25', 'Day 28', 'Day 29'],
    answer: 3,
    hints: ['Half the time is not half the field when something doubles.', 'Work backwards from day 30. What was burning one day earlier?'],
    explain: () => <WildfireExplain />,
  },
  {
    id: 'chests',
    title: 'Three chests',
    tag: 'Deduction',
    rating: 1000,
    prompt: (
      <>
        One chest holds gold. Each has a label, and <b>exactly one label is true</b>.<span className="quote">A: “The gold is in this chest.”</span>
        <span className="quote">B: “The gold is not in this chest.”</span>
        <span className="quote">C: “The gold is not in chest A.”</span>
        Where is the gold?
      </>
    ),
    options: ['Chest A', 'Chest B', 'Chest C'],
    answer: 1,
    hints: [
      'Pick a chest, assume the gold is there, and count how many labels come out true.',
      'If the gold were in A, both A and B would be telling the truth.',
    ],
    explain: () => <ChestsExplain />,
  },
  {
    id: 'flips',
    title: 'Three flips',
    tag: 'Probability',
    rating: 1050,
    prompt: <>You flip a fair coin three times. What is the probability of getting at least one head?</>,
    options: ['1/2', '3/4', '7/8', '3/8'],
    answer: 2,
    hints: ['How many equally likely outcomes do three flips have?', 'It is easier to count the outcomes with no heads at all.'],
    explain: () => <FlipsExplain />,
  },
  {
    id: 'dice',
    title: 'Two dice',
    tag: 'Probability',
    rating: 1100,
    prompt: <>You roll two fair dice. What is the probability that they add up to 8?</>,
    options: ['1/6', '5/36', '1/9', '7/36'],
    answer: 1,
    hints: ['How many equally likely outcomes do two dice have?', 'List the pairs: 2+6, 3+5, 4+4… and remember 6+2 is a different roll from 2+6.'],
    explain: () => <DiceExplain />,
  },
  {
    id: 'clock',
    title: 'Quarter past three',
    tag: 'Numbers',
    rating: 1150,
    prompt: <>What is the angle between the hour hand and the minute hand of a clock at exactly 3:15?</>,
    options: ['0°', '7.5°', '15°', '30°'],
    answer: 1,
    hints: [
      'The minute hand points straight at the 3. Does the hour hand?',
      'The hour hand moves 30° in an hour. How far does it move in a quarter of an hour?',
    ],
    explain: () => <ClockExplain />,
  },
  {
    id: 'speed',
    title: 'There and back',
    tag: 'Numbers',
    rating: 1200,
    prompt: <>You ride to the next town at 30 km/h and come back along the same road at 60 km/h. What is your average speed for the whole trip?</>,
    options: ['40 km/h', '42 km/h', '45 km/h', '50 km/h'],
    answer: 0,
    hints: [
      'Pick a distance, say 60 km each way, and work out how long each leg takes.',
      'Average speed is total distance divided by total time, not the average of the two speeds.',
    ],
    explain: () => <SpeedExplain />,
  },
  {
    id: 'ferry',
    title: 'The dragon ferry',
    tag: 'Strategy',
    rating: 1200,
    prompt: (
      <>
        Get a dragon, a goat and a sack of grain across the river. The boat carries you and one passenger. Leave the dragon with the goat, or the goat with the
        grain, and something gets eaten.
      </>
    ),
    hints: ['Only one passenger is safe to take first.', 'You are allowed to bring something back with you.'],
    solution: [
      'Take the goat across first, as the dragon and the grain are safe together',
      'Go back alone, then take the dragon across',
      'Bring the goat back with you, so the dragon is never left with it',
      'Take the grain across and leave it with the dragon',
      'Go back alone and fetch the goat. That makes seven crossings in all',
    ],
    lab: 'ferry',
  },
  {
    id: 'coins',
    title: 'Nine coins',
    tag: 'Strategy',
    rating: 1250,
    prompt: <>Nine coins look identical, but one is heavier. With a two-pan balance, what is the fewest weighings that always finds it?</>,
    options: ['1', '2', '3', '4'],
    answer: 1,
    hints: ['A balance can tip left, tip right or stay level, so each weighing has three outcomes.', 'What if you leave three coins off the scale?'],
    explain: () => <CoinsExplain />,
  },
  {
    id: 'jugs',
    title: 'Two jugs',
    tag: 'Strategy',
    rating: 1300,
    prompt: (
      <>
        You have a 3 litre jug, a 5 litre jug and a well. Neither jug has markings. Measure out <b>exactly 4 litres</b>.
      </>
    ),
    hints: [
      'Fill the big jug and pour it into the small one. How much is left in the big jug?',
      'Keep those 2 litres: move them into the empty small jug, then refill the big one.',
    ],
    solution: [
      'Fill the 5 litre jug and pour it into the 3 litre jug, which leaves 2 litres in the big one',
      'Empty the 3 litre jug and pour those 2 litres into it',
      'Fill the 5 litre jug again and top up the small jug, which only has room for 1 litre',
      '5 − 1 = 4 litres are left in the big jug, after six moves',
    ],
    lab: 'jugs',
  },
  {
    id: 'caves',
    title: 'Three caves',
    tag: 'Probability',
    rating: 1350,
    prompt: (
      <>
        One of three caves hides treasure. You pick a cave. The dragon, who knows where the treasure is, always opens one of the other two caves to show it is
        empty, then offers you a switch to the remaining cave. What is your chance of winning if you switch?
      </>
    ),
    options: ['1/3', '1/2', '2/3', '3/4'],
    answer: 2,
    hints: [
      'How often is your first pick right, before the dragon does anything?',
      'If your first pick was wrong, where must the treasure be after the dragon opens an empty cave?',
    ],
    explain: () => <CavesExplain />,
  },
  {
    id: 'doors',
    title: 'A hundred doors',
    tag: 'Numbers',
    rating: 1400,
    prompt: (
      <>
        A corridor has 100 closed doors, numbered 1 to 100. On your first walk you toggle every door, on the second every 2nd door, on the third every 3rd, and
        so on up to the 100th walk. How many doors are open at the end?
      </>
    ),
    options: ['9', '10', '25', '50'],
    answer: 1,
    hints: [
      'Door 12 is toggled on walks 1, 2, 3, 4, 6 and 12. What do those numbers have in common?',
      'A door ends open if it was toggled an odd number of times. Which numbers have an odd number of divisors?',
    ],
    solution: [
      'Door n is toggled once for every divisor of n, so it ends open only if n has an odd number of divisors.',
      'Divisors come in pairs: for 12 they are 1 × 12, 2 × 6 and 3 × 4. Pairs always give an even count.',
      'The one exception is a pair made of the same number twice, such as 6 × 6 for 36. That happens only for perfect squares.',
      'The squares up to 100 are 1, 4, 9, 16, 25, 36, 49, 64, 81 and 100, so ten doors stay open.',
    ],
  },
  {
    id: 'potions',
    title: 'A thousand potions',
    tag: 'Strategy',
    rating: 1450,
    prompt: (
      <>
        One of 1,000 identical potions is a sleeping draught: a single drop puts a hatchling to sleep in exactly one hour. You have one hour, so there is time
        for only one round of tasting, but a hatchling may sip from as many potions as you like. What is the fewest hatchlings that always finds the draught?
      </>
    ),
    options: ['10', '32', '500', '999'],
    answer: 0,
    hints: [
      'One hatchling has two possible results: asleep or awake. How many different results can two hatchlings give together?',
      'Give every potion its own pattern of who sips it.',
    ],
    solution: [
      'Each hatchling ends up asleep or awake, so k hatchlings can show 2 × 2 × … = 2ᵏ different patterns.',
      'To tell 1,000 potions apart you need at least 1,000 patterns. Nine hatchlings give 512, which is too few. Ten give 1,024.',
      'Number the potions in binary, ten digits each. Hatchling 1 sips every potion whose first digit is 1, hatchling 2 every potion whose second digit is 1, and so on.',
      'After an hour, read the sleepers as 1s and the rest as 0s. That binary number is the draught.',
    ],
  },
  {
    id: 'races',
    title: 'Twenty-five dragons',
    tag: 'Strategy',
    rating: 1500,
    prompt: (
      <>
        You have 25 dragons and a course that races 5 at a time. There is no stopwatch, so a race only tells you the finishing order. What is the fewest races
        that is certain to find the three fastest?
      </>
    ),
    options: ['6', '7', '8', '11'],
    answer: 1,
    hints: [
      'Start with five races of five. Then race the five winners. What do you now know for sure about the overall fastest?',
      'After the winners’ race, cross out every dragon that already has three faster ones. How many are left to fight for second and third?',
    ],
    solution: [
      'Races 1 to 5: split the dragons into five groups and race each. Nobody below third in a group can be in the top three.',
      'Race 6: race the five group winners. Its winner is the fastest of all. The groups of the 4th and 5th finishers are out entirely.',
      'Who can still be 2nd or 3rd? From the winner’s group: its 2nd and 3rd. From the runner-up’s group: its 1st and 2nd. From the third group: its 1st. Five dragons.',
      'Race 7: race those five. The top two take 2nd and 3rd place. Seven races in total, and six can never be enough.',
    ],
  },
  {
    id: 'towers',
    title: 'Two eggs, one tower',
    tag: 'Strategy',
    rating: 1550,
    prompt: (
      <>
        A tower has 100 floors. Dragon eggs break when dropped from a certain floor or any floor above it, and survive from every floor below. You have two
        identical eggs and want to find that floor. What is the fewest drops that works however unlucky you are?
      </>
    ),
    options: ['10', '14', '19', '50'],
    answer: 1,
    hints: [
      'With one egg left you have to go up one floor at a time, so the first egg must narrow things down.',
      'Jumping 10 floors at a time gives a worst case of 19. Can the jumps get shorter as you go, so the worst case stays level?',
    ],
    solution: [
      'Once the first egg breaks, the second must climb one floor at a time through the gap, or you could miss the answer.',
      'Say you allow n drops in total. The first drop can be from floor n: if it breaks, n − 1 single steps finish the job.',
      'If it survives, one drop is used, so jump only n − 1 floors higher, then n − 2, and so on. The worst case stays at n.',
      'That reaches n + (n − 1) + … + 1 floors. For n = 13 this is 91, too few. For n = 14 it is 105, so 14 drops.',
    ],
  },
]
