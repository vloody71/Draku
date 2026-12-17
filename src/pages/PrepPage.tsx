import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Briefcase, Calculator, Dices, RotateCcw, Shapes, Timer } from 'lucide-react'
import MissReview from '../components/MissReview'
import Practice, { type PracticeResult } from '../components/Practice'
import { isSkipped, loadAttempts, previousAttempt, saveAttempt, type Attempt, type SectionRecord } from '../lib/attempts'
import { MOCKS, clock, mockScore, mockSeconds, sectionPoints, type Mock } from '../lib/prep'
import { planFor } from '../lib/plan'
import { signed } from '../lib/rating'
import { SKILLS, store, useStore, type Skill } from '../lib/store'
import { useScrollTop } from '../lib/scroll'

/** the skill each kind of section trains, so a mock moves the right ratings */
const SECTION_SKILL: Record<string, Skill> = { numerical: 'math', sequences: 'patterns', probability: 'prob', figures: 'patterns' }
/** how hard each mock is on the rating scale */
const MOCK_LEVEL: Record<string, number> = { trading: 1250, aptitude: 1000 }
/** the colour each mock wears on the page */
const MOCK_SKILL: Record<string, Skill> = { trading: 'math', aptitude: 'patterns' }
const skillName = (k: Skill) => SKILLS.find((x) => x.id === k)!.name

const when = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** what to practise next, weakest section first, from this sitting's answers alone */
function TrainingPlan({ mock, sections }: { mock: Mock; sections: SectionRecord[] }) {
  const plan = planFor(mock, sections)
  if (plan.rows.length === 0)
    return (
      <section className="plan" aria-label="Your training plan">
        <h3>Not enough answers for a plan</h3>
        <p className="muted">
          Most questions were left unanswered, so your weak spots cannot be told apart from what you skipped. Answer at least a few in each section next time,
          right or wrong.
        </p>
      </section>
    )
  return (
    <section className="plan" aria-label="Your training plan">
      <h3>Your training plan</h3>
      <ol className="plan__rows">
        {plan.rows.map((r) => (
          <li key={r.id}>
            <span>
              <b>{r.name}</b>
              <small>{r.advice}</small>
            </span>
            <b className="num">{r.pct}%</b>
          </li>
        ))}
      </ol>
      {plan.thin.length > 0 && (
        <p className="fine">
          Too few answers to judge: {plan.thin.map((r) => `${r.name} (${r.right + r.wrong} of ${r.right + r.wrong + r.left})`).join(', ')}.
        </p>
      )}
      {plan.next ? (
        <div className="plan__next">
          <span>
            <small>Practise next</small>
            <b>{plan.next.title}</b>
            <small>{plan.next.why}</small>
          </span>
          <Link to={plan.next.to} className="btn btn--coral btn--sm">
            Start this practice <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <p className="muted">Nothing weak in what you answered. Sit the mock again for a new set of questions.</p>
      )}
      <p className="fine">Worked out by fixed rules from this sitting only.</p>
    </section>
  )
}

/** report for one sitting, the overall score and each section, then wrong answers and skipped questions listed separately */
function Report({ mock, sections, previous }: { mock: Mock; sections: SectionRecord[]; previous?: Attempt }) {
  const score = mockScore(mock, sections)
  const change = previous ? score - previous.score : null
  return (
    <div className="report">
      <p className="sprint__score">
        <b className="num">{score}%</b>
        overall
      </p>
      <p className="muted">The average of your section scores. It is for practice and won’t predict a real test.</p>
      {previous && change !== null && (
        <p className="report__vs">
          Last time, {when(previous.at)}: <b className="num">{previous.score}%</b>.{' '}
          {change === 0 ? 'The same score.' : `${change > 0 ? 'Up' : 'Down'} ${Math.abs(change)} points.`} Each sitting draws new questions, so some of the
          change is luck.
        </p>
      )}
      <TrainingPlan mock={mock} sections={sections} />
      <div className="report__rows">
        {mock.sections.map((s, i) => {
          const r = sections[i]
          const pts = sectionPoints(s, r)
          const was = previous ? sectionPoints(s, previous.sections[i]) : null
          return (
            <div className="report__row" key={s.id}>
              <span className="report__name">
                <b>{s.name}</b>
                <small>
                  {r.correct} right, {r.wrong} wrong
                  {r.correct + r.wrong < s.count ? `, ${s.count - r.correct - r.wrong} not answered` : ''} · {clock(r.seconds)} of {clock(s.seconds)}
                  {was !== null && ` · last time ${was}/${s.count}`}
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
        <MissReview key={`w${s.id}`} misses={sections[i].misses.filter((m) => !isSkipped(m))} title={`${s.name}: wrong answers`} />
      ))}
      {mock.sections.map((s, i) => (
        <MissReview key={`s${s.id}`} misses={sections[i].misses.filter(isSkipped)} title={`${s.name}: skipped`} />
      ))}
    </div>
  )
}

/** a saved sitting opened again from the list */
function PastReport({ attempt, all, onExit }: { attempt: Attempt; all: Attempt[]; onExit: () => void }) {
  const mock = MOCKS.find((m) => m.id === attempt.mockId)
  if (!mock || attempt.sections.length !== mock.sections.length) return null
  return (
    <div className="page page--narrow">
      <button className="link" onClick={onExit}>
        <ArrowLeft size={15} /> Back to Test prep
      </button>
      <div className="card card--play lesson">
        <div className="pz__head">
          <span className="tag">{mock.name}</span>
          <span className="tag tag--coral">Report · {when(attempt.at)}</span>
        </div>
        <Report mock={mock} sections={attempt.sections} previous={previousAttempt(all, attempt)} />
      </div>
    </div>
  )
}

const LEAVE_WARNING = 'Leave this mock? This sitting will not be saved.'

/** while `on`, ask before a link, a refresh or closing the tab throws the page away */
function useLeaveWarning(on: boolean) {
  useEffect(() => {
    if (!on) return
    const unload = (e: BeforeUnloadEvent) => e.preventDefault()
    const click = (e: MouseEvent) => {
      const link = (e.target as Element).closest<HTMLAnchorElement>('a[href]')
      // a modified click opens the link elsewhere, and a link to this same page keeps the mock on screen
      if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.pathname === window.location.pathname) return
      // the router leaves a cancelled click alone
      if (!window.confirm(LEAVE_WARNING)) e.preventDefault()
    }
    window.addEventListener('beforeunload', unload)
    // capture, so this runs before the router's own click handler
    document.addEventListener('click', click, true)
    return () => {
      window.removeEventListener('beforeunload', unload)
      document.removeEventListener('click', click, true)
    }
  }, [on])
}

/** one sitting of a mock, a briefing then each timed section with a pause before it, then the report */
function MockRun({ mock, onExit }: { mock: Mock; onExit: () => void }) {
  const [run, setRun] = useState(0)
  const [at, setAt] = useState(0)
  const [ready, setReady] = useState(false)
  const [results, setResults] = useState<PracticeResult[]>([])
  const section = mock.sections[at]
  // a new question source for every section of every sitting
  const make = useMemo(() => (section ? section.maker() : () => ({ text: '', answer: 0, steps: [] })), [section, run]) // eslint-disable-line react-hooks/exhaustive-deps
  const over = at >= mock.sections.length
  /** the saved copy of this sitting, once it is finished */
  const [saved, setSaved] = useState<{ attempt: Attempt; all: Attempt[] } | null>(null)
  const [moved, setMoved] = useState<Partial<Record<Skill, number>>>({})
  // each briefing, section and the report open at the top of the page
  useScrollTop(`${at}-${ready}-${run}`)
  /** the clock has started and the sitting is not saved yet */
  const underWay = !over && (ready || at > 0)
  useLeaveWarning(underWay)

  function sectionDone(r: PracticeResult) {
    const next = [...results, r]
    setResults(next)
    setReady(false)
    setAt(at + 1)
    if (next.length === mock.sections.length) {
      const pct = mockScore(mock, next)
      // each section moves the rating of the skill it tests, and the sitting counts as one session
      const moved: Partial<Record<Skill, number>> = {}
      const { mocks } = store.get()
      const skills = mock.sections.map((sec) => SECTION_SKILL[sec.id] ?? 'math')
      const changes = store.rateSections(
        mock.sections.map((sec, i) => ({
          skill: skills[i],
          perf: { activity: 'mock', level: MOCK_LEVEL[mock.id] ?? 1100, score: Math.max(0, sectionPoints(sec, next[i])) / sec.count, questions: sec.count },
          item: { kind: 'test', label: `${mock.name} · ${sec.name} · ${pct}% overall` },
        })),
        { mocks: { ...mocks, [mock.id]: Math.max(mocks[mock.id] ?? 0, pct) } },
        next.some((x) => x.correct + x.wrong > 0),
      )
      changes.forEach((c, i) => (moved[skills[i]] = (moved[skills[i]] ?? 0) + c.delta))
      setMoved(moved)
      const attempt: Attempt = { id: `${mock.id}-${Date.now()}`, mockId: mock.id, at: Date.now(), score: pct, sections: next }
      setSaved({ attempt, all: saveAttempt(attempt) })
    }
  }

  return (
    <div className="page page--narrow">
      <button
        className="link"
        onClick={() => {
          if (!underWay || window.confirm(LEAVE_WARNING)) onExit()
        }}
      >
        <ArrowLeft size={15} /> Back to Test prep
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
              <li>
                {section.negative
                  ? 'A wrong answer costs a point, so skip anything you would have to guess.'
                  : 'A wrong answer costs nothing, so always answer.'}
              </li>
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
          <>
            <Report mock={mock} sections={results} previous={saved ? previousAttempt(saved.all, saved.attempt) : undefined} />
            <ul className="mock__moved" aria-label="Rating changes">
              {(Object.keys(moved) as Skill[]).map((k) => (
                <li key={k} className={`sk-${k}`}>
                  <span className="sc">{skillName(k)}</span>
                  <b className={`num ${moved[k]! >= 0 ? 'delta--up' : 'delta--down'}`}>{signed(moved[k]!)}</b>
                </li>
              ))}
            </ul>
            <div className="arena__again">
              <button
                className="btn btn--coral"
                onClick={() => {
                  setSaved(null)
                  setMoved({})
                  setResults([])
                  setAt(0)
                  setReady(false)
                  setRun(run + 1)
                }}
              >
                <RotateCcw size={16} /> Sit it again
              </button>
              <button className="btn btn--ghost" onClick={onExit}>
                Back to Test prep
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function PrepPage() {
  const s = useStore()
  const [mock, setMock] = useState<Mock | null>(null)
  const [attempts, setAttempts] = useState(loadAttempts)
  const [open, setOpen] = useState<Attempt | null>(null)
  if (mock)
    return (
      <MockRun
        key={mock.id}
        mock={mock}
        onExit={() => {
          setAttempts(loadAttempts())
          setMock(null)
        }}
      />
    )
  if (open) return <PastReport attempt={open} all={attempts} onExit={() => setOpen(null)} />

  const drills = [
    {
      to: '/app/math?tab=train',
      skill: 'math' as Skill,
      icon: Calculator,
      name: 'Numerical test',
      format: '80 in 8:00',
      text: 'Speed arithmetic with negative marking.',
      best: s.bestFirm === null ? null : `${s.bestFirm} net`,
    },
    {
      to: '/app/probability?tab=train',
      skill: 'prob' as Skill,
      icon: Dices,
      name: 'Interview round',
      format: '8 in 10:00',
      text: 'Hard probability questions, one try each.',
      best: s.bestRound === null ? null : `${s.bestRound}/8`,
    },
    {
      to: '/app/patterns?tab=train',
      skill: 'patterns' as Skill,
      icon: Shapes,
      name: 'Figure sprint',
      format: '12 in 3:00',
      text: 'Abstract patterns against the clock.',
      best: s.bestFigures === null ? null : `${s.bestFigures}/12`,
    },
  ]

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <p className="eyebrow">Test prep</p>
          <h1>Practise under test conditions</h1>
        </div>
      </header>
      <p className="fine prep__note">
        We write these questions ourselves, in the formats that graduate and trading-firm screening tests often use. They are not any firm’s real questions, and
        a score here won’t predict a score there. Each section moves the rating of the subject it tests.
      </p>

      <h2 className="page__h">Mock assessments</h2>
      <div className="grid2">
        {MOCKS.map((m) => (
          <div className={`card tile prep sk-${MOCK_SKILL[m.id] ?? 'math'}`} key={m.id}>
            <Briefcase size={22} className="sc" />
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
            <button className="btn btn--skill" onClick={() => setMock(m)}>
              Start this mock
            </button>
            {attempts.some((a) => a.mockId === m.id) && (
              <ul className="prep__past" aria-label={`Past sittings of ${m.name}`}>
                {attempts
                  .filter((a) => a.mockId === m.id)
                  .map((a) => (
                    <li key={a.id}>
                      <button className="link" onClick={() => setOpen(a)}>
                        {when(a.at)} · <b className="num">{a.score}%</b> · open report
                      </button>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <h2 className="page__h">Single formats</h2>
      <div className="grid3">
        {drills.map((d) => (
          <Link to={d.to} className={`card tile tile--btn sk-${d.skill}`} key={d.name}>
            <d.icon size={22} className="sc" />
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
