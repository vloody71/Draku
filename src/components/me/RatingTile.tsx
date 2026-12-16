import { SCALE_HI, SCALE_LO, dayLabel, scaleAt, type WeekChange } from '../../lib/insights'
import { START_ELO, dayKey, type Skill } from '../../lib/store'
import { plus, trend } from './fmt'
import Spark from './Spark'

interface Props {
  skill: Skill
  name: string
  rating: number
  /** rating after each session, oldest first */
  trail: number[]
  week: WeekChange
}

/** one subject's rating with the number, last week's change, a trend line and how far it is from the 800 start */
export default function RatingTile({ skill, name, rating, trail, week }: Props) {
  const from = rating - START_ELO
  const start = scaleAt(START_ELO)
  const at = scaleAt(rating)
  const weekText = week.delta === 0 ? 'no change' : plus(week.delta)
  const weekSpan = week.since === null ? 'in 7 days' : `since ${dayLabel(dayKey(new Date(week.since)))}`
  return (
    <article className={`card rtile sk-${skill}`} aria-label={`${name}: ${rating}`}>
      <h3 className="rtile__name">{name}</h3>
      <b className="rtile__elo num">{rating}</b>
      <p className={`rtile__week ${trend(week.delta)}`}>
        <b className="num">{weekText}</b> {weekSpan}
      </p>
      <div className="rtile__spark">
        <Spark points={trail.slice(-20)} />
        {trail.length < 2 && <small>No sessions yet</small>}
      </div>
      <div
        className="rtile__scale"
        role="img"
        aria-label={
          from === 0
            ? `At the ${START_ELO} start`
            : `${Math.abs(from)} ${from > 0 ? 'above' : 'below'} the ${START_ELO} start, on a scale from ${SCALE_LO} to ${SCALE_HI}`
        }
      >
        <span
          className={`rtile__fill ${from < 0 ? 'is-down' : ''}`}
          style={{ left: `${Math.min(start, at) * 100}%`, width: `${Math.abs(at - start) * 100}%` }}
        />
        <i className="rtile__start" style={{ left: `${start * 100}%` }} />
        <i className="rtile__now" style={{ left: `${at * 100}%` }} />
      </div>
      <small className="rtile__from">{from === 0 ? `At the ${START_ELO} start` : `${plus(from)} from ${START_ELO}`}</small>
    </article>
  )
}
