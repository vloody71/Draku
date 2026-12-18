import {
  Award,
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Egg,
  Flag,
  Flame,
  FlameKindling,
  Layers,
  Lock,
  Puzzle,
  Star,
  Swords,
  type LucideIcon,
} from 'lucide-react'
import { badges } from '../../lib/insights'
import { SKILLS, useStore, type Skill } from '../../lib/store'

/**
 * coral, the brand colour, is the default for anything earned.
 * A subject colour appears only where the badge belongs to that subject, and "All five" shows all five
 */
const LOOK: Record<string, [LucideIcon | 'five', Skill | null]> = {
  lesson: [BookOpen, null],
  lessons10: [Layers, null],
  clean: [Star, null],
  zone: [Flag, null],
  puzzle: [Puzzle, 'logic'],
  battle: [Swords, null],
  mock: [ClipboardCheck, null],
  streak7: [Flame, null],
  all5: ['five', null],
  hatched: [Egg, null],
  drake: [FlameKindling, null],
  days30: [CalendarDays, null],
}

/** badges worked out from saved progress, locked ones are dimmed and say how to get them */
export default function Badges() {
  const s = useStore()
  const list = badges(s)
  const earned = list.filter((b) => b.earned).length
  return (
    <section aria-labelledby="badges-h">
      <div className="page__row">
        <h2 className="page__h" id="badges-h">
          Badges
        </h2>
        <span className="muted badges__count">
          <b className="num">{earned}</b> of {list.length}
        </span>
      </div>
      <ul className="badges">
        {list.map((b) => {
          const [Icon, skill] = LOOK[b.id] ?? [Award, null]
          return (
            <li key={b.id} className={`badge ${skill ? `sk-${skill}` : ''} ${b.earned ? 'is-earned' : 'is-locked'}`}>
              <span className="badge__icon" aria-hidden="true">
                {Icon === 'five' ? (
                  <span className="badge__five">
                    {SKILLS.map((k) => (
                      <i key={k.id} className={`sk-${k.id}`} />
                    ))}
                  </span>
                ) : (
                  <Icon size={22} />
                )}
                {!b.earned && (
                  <i className="badge__lock">
                    <Lock size={11} />
                  </i>
                )}
              </span>
              <span className="badge__text">
                <b>{b.name}</b>
                <small>{b.how}</small>
                {!b.earned && b.need !== undefined && b.need > 1 && (
                  <span className="badge__prog">
                    <span className="badge__bar" aria-hidden="true">
                      <span style={{ width: `${((b.have ?? 0) / b.need) * 100}%` }} />
                    </span>
                    <small className="num">
                      {b.have}/{b.need}
                    </small>
                  </span>
                )}
              </span>
              <span className="sr-only">{b.earned ? 'Earned' : 'Not earned yet'}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
