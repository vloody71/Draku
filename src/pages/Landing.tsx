import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, BookOpen, Briefcase, Check, Hammer, Swords, Target, Timer, Trophy } from 'lucide-react'
import BellCurve from '../components/BellCurve'
import Dragon from '../components/Dragon'
import HeroBattle from '../components/HeroBattle'
import Reveal, { CountUp } from '../components/Reveal'
import { AldenMark } from '../components/Alden'
import CompareTable from '../components/landing/CompareTable'
import SiteFooter from '../components/landing/SiteFooter'
import SkillCards from '../components/landing/SkillCards'
import WorkedMethods from '../components/landing/WorkedMethods'
import { MODES } from '../lib/battle'
import { LESSON_PASS, LESSON_SIZE, TEST_PASS, TEST_SIZE } from '../lib/course'
import { DAILY_PARTS } from '../lib/daily'
import { STAGES, stageFor } from '../lib/dragon'
import { COURSES } from '../lib/insights'
import { MOCKS, clock } from '../lib/prep'
import { PUZZLES } from '../lib/puzzles'
import { eloZ, percentile } from '../lib/stats'
import { store, type Skill } from '../lib/store'
import { arrowNav } from '../lib/keys'

const SKILLS: { skill: Skill; name: string }[] = [
  { skill: 'math', name: 'Quick maths' },
  { skill: 'prob', name: 'Probability' },
  { skill: 'logic', name: 'Logic' },
  { skill: 'patterns', name: 'Patterns' },
  { skill: 'memory', name: 'Memory' },
]
/** "quick maths, probability, … and memory", for the hero line */
const SUBJECTS = SKILLS.map((s) => s.name.toLowerCase())
  .join(', ')
  .replace(/, ([^,]+)$/, ' and $1')

/** counted from the build so the copy can't drift from the app */
const LESSONS = COURSES.reduce((n, c) => n + c.course.methods.length, 0)
const SECTIONS_PER_MOCK = MOCKS[0].sections.length

const PATH = [
  { icon: BookOpen, name: 'Method', text: 'One idea, in one sentence.' },
  { icon: Hammer, name: 'Worked example', text: 'See it used, one step at a time.' },
  {
    icon: Target,
    name: 'Lesson',
    text: `${LESSON_SIZE} questions on that idea. Get ${LESSON_PASS} right first time to move on.`,
  },
  { icon: Trophy, name: 'Zone test', text: `Already know it? Get ${TEST_PASS} of ${TEST_SIZE} right and skip ahead.` },
  { icon: Timer, name: 'Timed training', text: 'Sprints, interview rounds and battles.' },
  {
    icon: Briefcase,
    name: 'Mock assessment',
    text: `${SECTIONS_PER_MOCK} timed sections, then every miss explained.`,
  },
]

/** sourced figures only, both UK data from the Institute of Student Employers */
const FACTS = [
  {
    n: 140,
    suffix: '',
    text: 'applications per UK graduate job',
    src: 'ISE, 2025',
    href: 'https://ise.org.uk/knowledge/insights/513/ise_top_10_stats_of_2025_you_need_to_know/',
  },
  {
    n: 54,
    suffix: '%',
    text: 'of surveyed employers test candidates first',
    src: 'ISE survey, 2023, via Wonkhe',
    href: 'https://wonkhe.com/blogs/the-state-of-student-recruitment-in-2023',
  },
]

/** daily set parts, sizes taken from the set itself */
const DAILY: { name: string; skill: Skill; value: string }[] = DAILY_PARTS.map((p) => ({
  name: p.name,
  skill: p.id,
  value: p.id === 'logic' ? '1 puzzle' : `${p.count} questions`,
}))

/** no mailing list behind the form yet, so it stays hidden until there is one */
const WAITLIST_READY: boolean = false

export default function Landing() {
  const [elo, setElo] = useState(1150)
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState('')
  const [joined, setJoined] = useState(false)
  const [emailError, setEmailError] = useState(false)
  const { hash } = useLocation()
  const stage = stageFor(elo)
  const StepIcon = PATH[step].icon

  // arriving at /#section from another page, React Router doesn't scroll there by itself
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  function join(e: FormEvent) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setEmailError(true)
    store.joinWaitlist(email)
    setJoined(true)
  }

  return (
    <div className="land">
      <header className="nav">
        <Link to="/" className="logo" aria-label="DRAKU home">
          DRAK<span>U</span>
        </Link>
        <nav className="nav__links" aria-label="On this page">
          <a href="#why">Why DRAKU</a>
          <a href="#skills">Skills</a>
          <a href="#path">How it works</a>
          <a href="#compare">Compare</a>
        </nav>
        <Link to="/app" className="btn btn--coral btn--sm">
          Open the app <ArrowRight size={16} />
        </Link>
      </header>

      {/* ------------------------------- hero ------------------------------- */}
      <section className="hero">
        <div className="hero__copy">
          <p className="hero__kicker">For aptitude tests and quant interviews</p>
          <h1>
            Get it right,
            <br />
            <em>and see why.</em>
          </h1>
          <p className="hero__sub">Short practice in {SUBJECTS}. Every miss comes with a hint, then the working.</p>
          <div className="hero__cta">
            <Link to="/app" className="btn btn--coral">
              Start training <ArrowRight size={18} />
            </Link>
            <a href="#path" className="btn btn--ghost">
              How it works
            </a>
          </div>
        </div>

        <div className="hero__play">
          <HeroBattle />
        </div>
      </section>

      {/* ------------------------------- why ------------------------------- */}
      <section className="section" id="why">
        <Reveal className="section__head">
          <p className="eyebrow">Why DRAKU</p>
          <h2>Most practice gives you the answer and moves on.</h2>
        </Reveal>

        <div className="facts">
          {FACTS.map((f, i) => (
            <Reveal key={f.src} className="card fact" delay={i * 80}>
              <span className="fact__n">
                <CountUp value={f.n} suffix={f.suffix} />
              </span>
              <p>{f.text}</p>
              <a href={f.href} target="_blank" rel="noreferrer" className="fine">
                {f.src}
              </a>
            </Reveal>
          ))}
          <Reveal className="card fact fact--say" delay={160}>
            <p>The first step is often a timed test.</p>
            <span className="fine">DRAKU is free practice for it.</span>
          </Reveal>
        </div>

        <div className="bento">
          <Reveal className="card bento__a">
            <div className="bento__intro">
              <span className="tag tag--coral">01 · Worked methods</span>
              <h3>Watch the method, then use it.</h3>
              <p className="muted">Every lesson starts with a worked example like these.</p>
            </div>
            <WorkedMethods />
          </Reveal>

          <Reveal className="card bento__b" delay={80}>
            <span className="tag tag--coral">02 · A rating for each skill</span>
            <h3>See your progress.</h3>
            <p className="muted">Drag the slider. Your dragon grows too.</p>
            <BellCurve z={eloZ(elo)} />
            <div className="rate">
              <div>
                <span className="rate__n num">{elo}</span>
                <span className="rate__l">rating</span>
              </div>
              <div>
                <span className="rate__n num coral">top {100 - percentile(eloZ(elo))}%</span>
                <span className="rate__l">modelled, not real players</span>
              </div>
            </div>
            <input
              className="range"
              type="range"
              min={500}
              max={1900}
              step={10}
              value={elo}
              onChange={(e) => setElo(Number(e.target.value))}
              aria-label="Rating"
            />
          </Reveal>

          <Reveal className="card bento__c" delay={160}>
            <span className="tag tag--coral">03 · Your dragon</span>
            <h3>It grows as you learn.</h3>
            <div className="grow">
              <Dragon stage={stage.id} size={150} key={stage.id} className="dragon--pop" />
            </div>
            <p className="grow__blurb">
              <b>
                {stage.name} <span className="num">· from {stage.from}</span>
              </b>
              <br />
              <span className="muted">{stage.blurb}</span>
            </p>
            <div className="stages" role="group" aria-label="Dragon stages">
              {STAGES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`stages__pick ${s.id === stage.id ? 'is-on' : ''}`}
                  onClick={() => setElo(Math.max(s.from, 600))}
                  aria-pressed={s.id === stage.id}
                  aria-label={`${s.name}, from a rating of ${s.from}`}
                >
                  <Dragon stage={s.id} size={46} name={s.name} />
                  <span aria-hidden>{s.name}</span>
                </button>
              ))}
            </div>
            <p className="fine">A bad day never shrinks it.</p>
          </Reveal>

          <Reveal className="card bento__d">
            <Swords size={22} className="coral" />
            <h3>1v1 against bots</h3>
            <p className="muted">Beat the bot and your rating goes up.</p>
            <ul className="modes">
              {MODES.map((m) => (
                <li key={m.id} className={`tag tag--skill sk-${m.skill}`}>
                  {m.name}
                </li>
              ))}
            </ul>
            <p className="fine">All opponents are bots for now.</p>
          </Reveal>

          <Reveal className="card bento__e" delay={80}>
            <Timer size={22} className="coral" />
            <h3>One daily set, the same for everyone</h3>
            <ul className="daily">
              {DAILY.map((d) => (
                <li key={d.name} className={`sk-${d.skill}`}>
                  <b>{d.name}</b> <span className="num">{d.value}</span>
                </li>
              ))}
            </ul>
            <p className="fine">New at 00:00 UTC.</p>
          </Reveal>

          <Reveal className="card bento__f" delay={160}>
            <Briefcase size={22} className="coral" />
            <h3>Mock tests, then every miss explained</h3>
            <ul className="daily">
              {MOCKS[0].sections.map((sec) => (
                <li key={sec.id}>
                  <b>{sec.name}</b>{' '}
                  <span className="num">
                    {sec.count} in {clock(sec.seconds)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="fine">Our own questions, not from any real employer.</p>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------- skills ------------------------------- */}
      <section className="section section--skills" id="skills">
        <Reveal className="section__head">
          <p className="eyebrow">Five skills</p>
          <h2>A separate rating for each one.</h2>
        </Reveal>
        <Reveal>
          <SkillCards puzzles={PUZZLES.length} />
        </Reveal>
      </section>

      {/* ------------------------------- path ------------------------------- */}
      <section className="section" id="path">
        <Reveal className="section__head">
          <p className="eyebrow">How it works</p>
          <h2>From first method to mock test.</h2>
        </Reveal>
        <Reveal className="path">
          <div className="path__rail" role="tablist" aria-label="Steps of a course" onKeyDown={arrowNav}>
            {PATH.map((p, i) => (
              <button
                key={p.name}
                role="tab"
                aria-selected={i === step}
                tabIndex={i === step ? 0 : -1}
                className={`path__node ${i === step ? 'is-on' : ''} ${i < step ? 'is-past' : ''}`}
                onClick={() => setStep(i)}
              >
                <span className="path__dot">
                  <p.icon size={18} />
                </span>
                <span className="path__name">{p.name}</span>
              </button>
            ))}
          </div>
          <div className="card path__card" key={step} role="tabpanel" aria-label={PATH[step].name}>
            <StepIcon size={28} className="coral" />
            <div>
              <h3>
                <span className="num muted">0{step + 1}</span> {PATH[step].name}
              </h3>
              <p>{PATH[step].text}</p>
            </div>
          </div>
        </Reveal>

        <div className="split">
          <Reveal className="card">
            <span className="tag">Inside every problem</span>
            <h3>
              <AldenMark size={26} /> Alden, for when you get it wrong.
            </h3>
            <p className="muted">A hint first, then the steps, all checked by the app. Every reply says whether an AI model worded it.</p>
            <p className="fine">Each miss comes back as a new question until you get it right twice.</p>
          </Reveal>
          <Reveal className="card stats" delay={100}>
            <span className="tag">Built so far</span>
            <div className="stats__grid">
              <div>
                <CountUp value={SKILLS.length} />
                <small>skills</small>
              </div>
              <div>
                <CountUp value={LESSONS} />
                <small>lessons</small>
              </div>
              <div>
                <CountUp value={PUZZLES.length} />
                <small>logic puzzles</small>
              </div>
              <div>
                <CountUp value={MODES.length} />
                <small>battle modes</small>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------- compare ------------------------------- */}
      <section className="section section--compare" id="compare">
        <Reveal className="section__head">
          <p className="eyebrow">Compare</p>
          <h2>Where DRAKU is different.</h2>
        </Reveal>
        <Reveal>
          <CompareTable />
        </Reveal>
      </section>

      {/* ------------------------------- cta ------------------------------- */}
      <section className="section section--cta">
        <Reveal className="card cta">
          <Dragon stage={0} size={150} />
          <div className="cta__copy">
            <h2>Your egg is waiting.</h2>
            <p className="muted">One good session usually hatches it.</p>
            <div className="hero__cta">
              <Link to="/app" className="btn btn--coral">
                Start training <ArrowRight size={18} />
              </Link>
            </div>
            {WAITLIST_READY &&
              (joined ? (
                <p className="cta__ok">
                  <Check size={16} /> Noted in this browser. Nothing was sent anywhere.
                </p>
              ) : (
                <form className="cta__form" onSubmit={join}>
                  <input
                    type="email"
                    required
                    placeholder="you@university.ac.uk"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setEmailError(false)
                    }}
                    aria-label="Email to note for launch"
                    aria-invalid={emailError}
                  />
                  <button className="btn btn--ghost">Note my email</button>
                  <p className="cta__note" role={emailError ? 'alert' : undefined}>
                    {emailError
                      ? 'That does not look like a full email address.'
                      : 'The mailing list is not built yet, so for now this only saves the address in your browser.'}
                  </p>
                </form>
              ))}
          </div>
        </Reveal>
      </section>

      <SiteFooter home />
    </div>
  )
}
