import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import type { Skill } from '../../lib/store'

/** A triangle turning a quarter each tile, then the gap: the simplest kind of figure question in Patterns. */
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
      text: 'Mental arithmetic, timed numerical tests and Fermi estimates.',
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
      text: 'Dice, cards and expected value, up to quant-interview puzzles.',
    },
    {
      skill: 'logic',
      name: 'Logic',
      to: '/app/logic',
      sample: <span className="skill__quote">“Exactly one label is true.”</span>,
      text: `${puzzles} rated puzzles, each with the reasoning laid out after you answer.`,
    },
    {
      skill: 'patterns',
      name: 'Patterns',
      to: '/app/patterns',
      sample: <Turns />,
      text: 'Figure grids and number sequences. Find the rule, then the next one.',
    },
    {
      skill: 'memory',
      name: 'Memory',
      to: '/app/memory',
      sample: <span className="num skill__digits">382 · 917 · 46</span>,
      text: 'Digits, word lists and short stories, each with a way to hold on to them.',
    },
  ]

  return (
    <ul className="skills">
      {cards.map((c) => (
        <li key={c.skill} className={`skill sk-${c.skill}`}>
          <div className="skill__sample">{c.sample}</div>
          <h3 className="sc">{c.name}</h3>
          <p>{c.text}</p>
          <Link to={c.to} className="btn btn--skill btn--sm skill__go" aria-label={`Practise ${c.name.toLowerCase()}`}>
            Practise <ArrowRight size={15} />
          </Link>
        </li>
      ))}
    </ul>
  )
}
