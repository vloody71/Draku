import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Briefcase, Calculator, Dices, RotateCcw, Shapes, Timer } from 'lucide-react'
import MissReview from '../components/MissReview'
import Practice, { type PracticeResult } from '../components/Practice'
import { MOCKS, clock, mockScore, mockSeconds, sectionPoints, type Mock } from '../lib/prep'
import { store, useStore } from '../lib/store'

/** One sitting of a mock: a briefing, each timed section with a pause before it, then the report. */
function MockRun({ mock, onExit }: { mock: Mock; onExit: () => void }) {
  const [run, setRun] = useState(0)
  const [at, setAt] = useState(0)
  const [ready, setReady] = useState(false)
  const [results, setResults] = useState<PracticeResult[]>([])
  const section = mock.sections[at]
  // a new question source for every section of every sitting
  const make = useMemo(() => (section ? section.maker() : () => ({ text: '', answer: 0, steps: [] })), [section, run]) // eslint-disable-line react-hooks/exhaustive-deps
  const over = at >= mock.sections.length
  const score = mockScore(mock, results)

  function sectionDone(r: PracticeResult) {
    const next = [...results, r]
    setResults(next)
    setReady(false)
    setAt(at + 1)
    if (next.length === mock.sections.length) {
      const cur = store.get()
      const pct = mockScore(mock, next)
      store.record(mock.sections[0].skill, 0, { kind: 'test', label: `${mock.name} · ${pct}%` }, { mocks: { ...cur.mocks, [mock.id]: Math.max(cur.mocks[mock.id] ?? 0, pct) } })
    }
  }

  return (
    <div className="page page--narrow">
      <button className="link" onClick={onExit}>
        <ArrowLeft size={15} /> Back to firm prep
      </button>
      <div className="card card--play lesson">
        <div className="pz__head">
          <span className="tag">{mock.name}</span>
          <span className="tag tag--coral num">{over ? 'Report' : `Section ${at + 1} of ${mock.sections.length}`}</span>
        </div>

        {!over && !ready && (
          <div className="brief">
            <h2>{section.name}</h2>
            <p className="brief__format num">
              {section.count} questions in {clock(section.seconds)}
            </p>
            <p className="muted">{section.blurb}</p>
            <ul className="brief__rules">
              <li>One try per question. There is no going back.</li>
              <li>{section.negative ? 'A wrong answer costs a point, so skip nothing but guess nothing either.' : 'A wrong answer costs nothing, so always answer.'}</li>
              <li>The clock starts when you press the button and cannot be paused.</li>
            </ul>
            <button className="btn btn--coral" onClick={() => setReady(true)}>
              {at === 0 ? 'Start the clock' : 'Start this section'}
            </button>
          </div>
        )}

        {!over && ready && (
          <Practice key={`${run}-${at}`} make={make} count={section.count} seconds={section.seconds} onMiss="skip" hint={section.hint} onDone={sectionDone} />
        )}

        {over && (
          <div className="report">
            <p className="sprint__score">
              <b className="num">{score}%</b>
              overall
            </p>
            <p className="muted">The average of your section scores. It is a practice score, not a prediction of any real test.</p>
            <div className="report__rows">
              {mock.sections.map((s, i) => {
                const r = results[i]
                const pts = sectionPoints(s, r)
                return (
                  <div className="report__row" key={s.id}>
                    <span className="report__name">
                      <b>{s.name}</b>
                      <small>
                        {r.correct} right, {r.wrong} wrong
                        {r.seen < s.count || r.correct + r.wrong < s.count ? `, ${s.count - r.correct - r.wrong} not answered` : ''} · {clock(r.seconds)} of {clock(s.seconds)}
                      </small>
                    </span>
                    <span className="report__num num">
                      {pts}/{s.count}
                    </span>
                    <span className="xpbar">
                      <span style={{ width: `${(pts / s.count) * 100}%` }} />
                    </span>
                  </div>
                )
              })}
            </div>
            {mock.sections.map((s, i) => (
              <MissReview key={s.id} misses={results[i].misses} title={`${s.name}: misses`} />
            ))}
            <div className="arena__again">
              <button
                className="btn btn--coral"
                onClick={() => {
                  setResults([])
                  setAt(0)
                  setReady(false)
                  setRun(run + 1)
                }}
              >
                <RotateCcw size={16} /> Sit it again
              </button>
              <button className="btn btn--ghost" onClick={onExit}>
                Back to firm prep
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function PrepPage() {
  const s = useStore()
  const [mock, setMock] = useState<Mock | null>(null)
  if (mock) return <MockRun key={mock.id} mock={mock} onExit={() => setMock(null)} />

  const drills = [
    { to: '/app/math?tab=train', icon: Calculator, name: 'Numerical test', format: '80 in 8:00', text: 'Speed arithmetic with negative marking.', best: s.bestFirm === null ? null : `${s.bestFirm} net` },
    { to: '/app/probability?tab=train', icon: Dices, name: 'Interview round', format: '8 in 10:00', text: 'Hard probability questions, one try each.', best: s.bestRound === null ? null : `${s.bestRound}/8` },
    { to: '/app/patterns?tab=train', icon: Shapes, name: 'Figure sprint', format: '12 in 3:00', text: 'Abstract patterns against the clock.', best: s.bestFigures === null ? null : `${s.bestFigures}/12` },
  ]

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <p className="eyebrow">Firm prep</p>
          <h1>Practise the format, not just the maths</h1>
        </div>
      </header>
      <p className="fine prep__note">
        These are our own generated questions in the formats that trading-firm and graduate screening tests commonly use. They are not any
        firm’s actual questions, and a score here does not predict a result there.
      </p>

      <h2 className="page__h">Mock assessments</h2>
      <div className="grid2">
        {MOCKS.map((m) => (
          <div className="card tile prep" key={m.id}>
            <Briefcase size={22} className="coral" />
            <h3>{m.name}</h3>
            <p className="muted">{m.blurb}</p>
            <ol className="prep__sections">
              {m.sections.map((sec) => (
                <li key={sec.id}>
                  <b>{sec.name}</b>
                  <span className="num">
                    {sec.count} in {clock(sec.seconds)}
                  </span>
                </li>
              ))}
            </ol>
            <p className="prep__meta">
              <span>
                <Timer size={14} /> {Math.round(mockSeconds(m) / 60)} minutes
              </span>
              <span>
                Best <b className="num">{s.mocks[m.id] === undefined ? '—' : `${s.mocks[m.id]}%`}</b>
              </span>
            </p>
            <button className="btn btn--coral" onClick={() => setMock(m)}>
              Sit this mock
            </button>
          </div>
        ))}
      </div>

      <h2 className="page__h">Single formats</h2>
      <div className="grid3">
        {drills.map((d) => (
          <Link to={d.to} className="card tile tile--btn" key={d.name}>
            <d.icon size={22} className="coral" />
            <h3>{d.name}</h3>
            <p className="muted">{d.text}</p>
            <p className="prep__meta">
              <span className="num">{d.format}</span>
              <span>
                Best <b className="num">{d.best ?? '—'}</b>
              </span>
            </p>
            <span className="tile__go">
              Open <ArrowRight size={15} />
            </span>
          </Link>
        ))}
      </div>
    </div>
  )
}
