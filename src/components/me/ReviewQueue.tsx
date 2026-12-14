import { backLabel, type ReviewGroup } from '../../lib/insights'
import { SKILLS } from '../../lib/store'
import Dots from './Dots'

/** The open entries of the mistake bank by subject: what is ready, what is resting, and how close each one is to cleared. */
export default function ReviewQueue({ groups, now }: { groups: ReviewGroup[]; now: number }) {
  return (
    <div className="rq">
      {groups.map((g) => {
        const name = g.skill ? SKILLS.find((k) => k.id === g.skill)!.name : 'Other'
        const counts = [g.due && `${g.due} ready`, g.skipped && `${g.skipped} skipped`, g.resting && `${g.resting} resting`].filter(Boolean).join(' · ')
        return (
          <section key={g.skill ?? 'other'} className={`card rq__group ${g.skill ? `sk-${g.skill}` : ''}`} aria-label={`${name}: ${counts}`}>
            <header className="rq__head">
              <h3>{name}</h3>
              <span className="rq__counts">{counts}</span>
            </header>
            <ul className="rq__list">
              {g.entries.map(({ m, title, due }) => (
                <li key={m.id} className={`rq__row ${due ? 'is-due' : 'is-resting'}`}>
                  <span className="rq__title">
                    {title}
                    {m.kind === 'skipped' && <small className="rq__tag">skipped</small>}
                    {m.kind === 'wrong' && (m.lapses ?? 1) > 1 && <small className="rq__tag">missed {m.lapses}×</small>}
                  </span>
                  <Dots m={m} />
                  <span className="rq__when">{due ? 'Ready' : backLabel(m.nextAt, now)}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
