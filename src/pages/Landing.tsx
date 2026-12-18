import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Briefcase, Check, Swords, Timer } from 'lucide-react'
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
import { DAILY_PARTS } from '../lib/daily'
import { stageFor } from '../lib/dragon'
import { COURSES } from '../lib/insights'
import { MOCKS, clock } from '../lib/prep'
import { PUZZLES } from '../lib/puzzles'
import { eloZ, percentile } from '../lib/stats'
import { store, type Skill } from '../lib/store'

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

/** the course in three stages, each naming the two steps inside it */
/** the slider's range, and how small the egg is drawn at the bottom of it next to the full-size last dragon */
const ELO_MIN = 500
const ELO_MAX = 1900
const EGG_SCALE = 0.62

const PATH = [
  { name: 'Learn', steps: ['Method', 'Worked example'] },
  { name: 'Practise', steps: ['Lesson', 'Zone test'] },
  { name: 'Test', steps: ['Timed training', 'Mock assessment'] },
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
  const [elo, setElo] = useState(ELO_MIN)
  const [email, setEmail] = useState('')
  const [joined, setJoined] = useState(false)
  const [emailError, setEmailError] = useState(false)
  const { hash } = useLocation()
  const stage = stageFor(elo)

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
            <div className="bento__rate">
              <span className="tag tag--coral">02 · Rating and dragon</span>
              <h3>See your progress.</h3>
              <p className="muted">Drag the slider. Your dragon grows as you learn.</p>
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
                min={ELO_MIN}
                max={ELO_MAX}
                step={5}
                value={elo}
                onChange={(e) => setElo(Number(e.target.value))}
                aria-label="Rating"
              />
            </div>

            <div className="bento__dragon">
              <div className="grow">
                {/* the figure grows with every step of the slider, nothing else moves */}
                <div className="grow__fig" style={{ transform: `scale(${EGG_SCALE + ((1 - EGG_SCALE) * (elo - ELO_MIN)) / (ELO_MAX - ELO_MIN)})` }}>
                  <Dragon stage={stage.id} size={250} />
                </div>
              </div>
              <p className="grow__blurb">
                <b>
                  {stage.name} <span className="num">· from {stage.from}</span>
                </b>
              </p>
            </div>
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
          <h2>From first method to mock test.</h2>
        </Reveal>
        <Reveal className="path">
          {PATH.map((p) => (
            <div className="path__stage" key={p.name}>
              <h3>{p.name}.</h3>
              <ul>
                {p.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          ))}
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
