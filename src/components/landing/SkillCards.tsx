import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { Skill } from '../../lib/store'

/** a triangle turning a quarter each tile then the gap, the simplest kind of figure question in Patterns */
function Turns() {
  return (
    <svg viewBox="0 0 196 44" className="sk-turns" role="img" aria-label="A triangle pointing up, right, then down, then a blank tile to fill">
      {[0, 90, 180].map((deg, i) => (
        <g key={deg} transform={`translate(${i * 50} 0)`}>
          <rect x="1" y="1" width="42" height="42" rx="9" className="sk-turns__tile" />
          <path d="M22 11L32 31H12Z" transform={`rotate(${deg} 22 22)`} className="sk-turns__shape" />
        </g>
      ))}
      <g transform="translate(150 0)">
        <rect x="1" y="1" width="42" height="42" rx="9" className="sk-turns__tile sk-turns__tile--gap" />
        <text x="22" y="29" textAnchor="middle" className="sk-turns__q">
          ?
        </text>
      </g>
    </svg>
  )
}

interface Card {
  skill: Skill
  name: string
  to: string
  /** a real question of this kind, as it looks in the app */
  sample: ReactNode
  text: string
}

export default function SkillCards({ puzzles }: { puzzles: number }) {
  const cards: Card[] = [
    {
      skill: 'math',
      name: 'Quick maths',
      to: '/app/math',
      sample: <span className="num">47 × 6 = ?</span>,
      text: 'Mental arithmetic and estimates.',
    },
    {
      skill: 'prob',
      name: 'Probability',
      to: '/app/probability',
      sample: (
        <span className="num">
          P(two sixes) = <b>1/36</b>
        </span>
      ),
      text: 'Dice, cards and expected value.',
    },
    {
      skill: 'logic',
      name: 'Logic',
      to: '/app/logic',
      sample: <span className="skill__quote">“Exactly one label is true.”</span>,
      text: `${puzzles} puzzles, each explained.`,
    },
    {
      skill: 'patterns',
      name: 'Patterns',
      to: '/app/patterns',
      sample: <Turns />,
      text: 'Find the rule, fill the gap.',
    },
    {
      skill: 'memory',
      name: 'Memory',
      to: '/app/memory',
      sample: <span className="num skill__digits">382 · 917 · 46</span>,
      text: 'Digits, words and short stories.',
    },
  ]

  return (
    <ul className="skills">
      {cards.map((c) => (
        <li key={c.skill}>
          {/* the whole card is the link, so there is one target and no button inside it */}
          <Link to={c.to} className={`skill sk-${c.skill}`}>
            <div className="skill__sample">{c.sample}</div>
            <h3 className="sc">{c.name}</h3>
            <p>{c.text}</p>
            <span className="skill__go sc">
              Try it <ArrowRight size={15} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
