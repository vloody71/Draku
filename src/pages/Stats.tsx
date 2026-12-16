import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import RatingChart from '../components/RatingChart'
import RatingMoves from '../components/me/RatingMoves'
import RatingTile from '../components/me/RatingTile'
import { plural, plus } from '../components/me/fmt'
import { LESSON_SIZE } from '../lib/course'
import { activeDays, calendar, dayLabel, heat, isPassed, progressRows, sessionsIn, toPractise, trailStats, weekChange, type DayCell } from '../lib/insights'
import { MOCKS } from '../lib/prep'
import { SKILLS, START_ELO, dayKey, liveStreak, useStore, type Skill } from '../lib/store'
import { arrowNav } from '../lib/keys'
import { MISTAKES_KEPT, learningProgress, loadMistakes } from '../lib/mistakes'

export default function Stats() {
  const s = useStore()
  const today = dayKey()
  const [now] = useState(() => Date.now())
  const [skill, setSkill] = useState<Skill>('math')
  const [learned] = useState(() => learningProgress(loadMistakes(), now))
  const [day, setDay] = useState<DayCell | null>(null)

  const weeks = calendar(s.days, today, 12)
  const trail = trailStats(s.trail[skill], s.elo[skill])
  const skillName = SKILLS.find((k) => k.id === skill)!.name
  const practise = toPractise(s)
  const battles = s.wins + s.losses
  const streakNow = liveStreak(s)
  const updates = trail.points.length - 1

  const tiles: [string | number, string][] = [
    [s.sessions, s.sessions === 1 ? 'session' : 'sessions'],
    [activeDays(s.days), activeDays(s.days) === 1 ? 'day trained' : 'days trained'],
    [sessionsIn(s.days, today, 7), 'in the last 7 days'],
    [streakNow, 'day streak now'],
    [s.bestStreak, 'longest streak'],
    [battles ? `${s.wins}–${s.losses}` : '—', 'battles won–lost'],
  ]

  const records: [string, string][] = [
    ['Maths sprint, 60 s', s.bestSprint ? `${s.bestSprint} right` : '—'],
    ['Numerical test, 80 questions', s.bestFirm === null ? '—' : `${s.bestFirm} net`],
    ['Probability interview round', s.bestRound === null ? '—' : `${s.bestRound}/8`],
    ['Figure sprint', s.bestFigures === null ? '—' : `${s.bestFigures}/12`],
    ['Pattern rush, 60 s', s.bestPatterns ? `${s.bestPatterns} right` : '—'],
    ['Grid recall', s.bestMemory ? `level ${s.bestMemory}` : '—'],
    ['Estimation round', s.bestFermi === null ? '—' : `${s.bestFermi}/8`],
    ...MOCKS.map((m): [string, string] => [`Mock: ${m.name}`, s.mocks[m.id] === undefined ? '—' : `${s.mocks[m.id]}%`]),
  ]

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <p className="eyebrow">Stats</p>
          <h1>Your ratings</h1>
          <p className="muted page__lede">Every subject starts at {START_ELO}. Lessons, tests, battles and review move it up or down.</p>
        </div>
      </header>

      <section className="rtiles" aria-label="Rating in each subject">
        {SKILLS.map((k) => (
          <RatingTile
            key={k.id}
            skill={k.id}
            name={k.name}
            rating={s.elo[k.id]}
            trail={s.trail[k.id] ?? [s.elo[k.id]]}
            week={weekChange(s.history, k.id, now)}
          />
        ))}
      </section>

      <h2 className="page__h">Rating history</h2>
      <div className={`card chartcard sk-${skill}`}>
        <div className="filters filters--skill" role="radiogroup" onKeyDown={arrowNav} aria-label="Subject">
          {SKILLS.map((k) => (
            <button
              key={k.id}
              role="radio"
              aria-checked={skill === k.id}
              className={`filter sk-${k.id} ${skill === k.id ? 'is-on' : ''}`}
              onClick={() => setSkill(k.id)}
            >
              <i className="filter__dot" aria-hidden="true" />
              {k.name} <b className="num">{s.elo[k.id]}</b>
            </button>
          ))}
        </div>
        <div className="chartcard__nums">
          <span>
            <b className="num sc">{trail.last}</b>
            <small>now</small>
          </span>
          <span>
            <b className="num">{trail.peak}</b>
            <small>best</small>
          </span>
          <span>
            <b className="num">{plus(trail.change)}</b>
            <small>{updates ? `over the last ${plural(updates, 'rating update')}` : 'no rating updates yet'}</small>
          </span>
        </div>
        <RatingChart key={skill} points={trail.points} label={skillName} start={START_ELO} />
        {trail.points.length > 1 && (
          <details className="chart__table">
            <summary>Show the numbers</summary>
            <p className="num">{trail.points.join(' → ')}</p>
          </details>
        )}
      </div>

      <h2 className="page__h">Why your rating moved</h2>
      <p className="fine moves__lede">
        Each result is compared with what someone at your rating would score on those questions. Beat that and you gain, fall short and you lose a little.
      </p>
      <RatingMoves history={s.history} now={now} />

      {learned.found > 0 && (
        <>
          <h2 className="page__h">Learning progress</h2>
          <div className="statgrid">
            {(
              [
                [learned.found, 'kinds of mistake found'],
                [learned.corrected, 'answered right since'],
                [learned.mastered, 'mastered: right twice, a day apart'],
                [learned.ready, 'ready for review'],
              ] as const
            ).map(([value, label]) => (
              <div className="card stat" key={label}>
                <b className="num">{value}</b>
                <small>{label}</small>
              </div>
            ))}
          </div>
          <p className="fine">
            Counted by kind of question from your review list, which keeps the latest {MISTAKES_KEPT}. <Link to="/app/review">Open review</Link>
          </p>
        </>
      )}

      <h2 className="page__h">Training</h2>
      <div className="statgrid statgrid--six">
        {tiles.map(([value, label]) => (
          <div className="card stat" key={label}>
            <b className="num">{value}</b>
            <small>{label}</small>
          </div>
        ))}
      </div>
      <p className="fine">Counted from what is saved in this browser.</p>

      <h2 className="page__h">Activity, last 12 weeks</h2>
      <div className="card heatcard">
        <div className="heat" onPointerLeave={(e) => e.pointerType === 'mouse' && setDay(null)}>
          <div className="heat__days" aria-hidden="true">
            <span>Mon</span>
            <span>Wed</span>
            <span>Fri</span>
          </div>
          <div
            className="heat__grid"
            role="img"
            aria-label={`${plural(sessionsIn(s.days, today, 84), 'session')} in the last 12 weeks, on ${plural(weeks.flat().filter((c) => c.n).length, 'day')}.`}
          >
            {weeks.map((week) => (
              <div className="heat__week" key={week[0].day}>
                {week.map((c) =>
                  c.n === null ? (
                    <i key={c.day} className="heat__cell is-future" />
                  ) : (
                    <i
                      key={c.day}
                      className={`heat__cell is-live is-${heat(c.n)} ${c.day === today ? 'is-today' : ''}`}
                      onPointerEnter={() => setDay(c)}
                      onClick={() => setDay(c)}
                    />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="heat__foot">
          <p className="heat__read" aria-live="polite">
            {day ? (
              <>
                <b>{dayLabel(day.day)}</b> · {day.n ? plural(day.n, 'session') : 'no training'}
              </>
            ) : (
              <span className="muted">Hover or tap a day. Today has the outline.</span>
            )}
          </p>
          <p className="heat__key" aria-hidden="true">
            Less
            {[0, 1, 2, 3].map((h) => (
              <i key={h} className={`heat__cell is-${h}`} />
            ))}
            More
          </p>
        </div>
      </div>

      <div className="cols">
        <div>
          <h2 className="page__h">Progress by course</h2>
          <div className="card rows">
            {progressRows(s).map((r) => (
              <Link to={r.path} className="prog" key={r.name}>
                <span className="prog__name">{r.name}</span>
                <span className="prog__num num">
                  {r.done}/{r.total} <small>{r.unit}</small>
                </span>
                <span className="xpbar">
                  <span style={{ width: `${(r.done / r.total) * 100}%` }} />
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div>
          <h2 className="page__h">Practise next</h2>
          <div className="card rows">
            {practise.length === 0 && <p className="muted rows__empty">Any lesson you've tried without a 10 out of 10 shows up here, weakest first.</p>}
            {practise.map((r) => (
              <Link to={r.path} className="weak" key={r.method.id}>
                <span>
                  <b>{r.method.title}</b>
                  <small>
                    {r.course} · {plural(r.runs, 'attempt')} · {isPassed(r) ? 'passed' : 'not passed yet'}
                  </small>
                </span>
                <span className="weak__score num">
                  {r.best}/{LESSON_SIZE}
                </span>
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>

          <h2 className="page__h">Personal bests</h2>
          <div className="card rows">
            {records.map(([name, value]) => (
              <p className="best" key={name}>
                <span>{name}</span>
                <b className="num">{value}</b>
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
