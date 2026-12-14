import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, BookOpen, Briefcase, Check, Flame, Hammer, Swords, Target, Timer, Trophy, Zap } from 'lucide-react'
import BellCurve from '../components/BellCurve'
import Dragon from '../components/Dragon'
import HeroBattle from '../components/HeroBattle'
import Reveal, { CountUp } from '../components/Reveal'
import { AldenMark } from '../components/Alden'
import CompareGuide, { type Difference } from '../components/landing/CompareGuide'
import SiteFooter from '../components/landing/SiteFooter'
import SkillCards from '../components/landing/SkillCards'
import WorkedMethods from '../components/landing/WorkedMethods'
import { MODES } from '../lib/battle'
import { LESSON_PASS, LESSON_SIZE, TEST_PASS, TEST_SIZE } from '../lib/course'
import { STAGES, stageFor } from '../lib/dragon'
import { COURSES } from '../lib/insights'
import { MOCKS, clock } from '../lib/prep'
import { PROB } from '../lib/prob'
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

/** Counted from the build, so the copy cannot drift from what the app holds. */
const LESSONS = COURSES.reduce((n, c) => n + c.course.methods.length, 0)
const EXPLAINED = PUZZLES.filter((p) => p.explain).length
const SECTIONS_PER_MOCK = MOCKS[0].sections.length

const PATH = [
  { icon: BookOpen, name: 'Method', text: 'One idea in a sentence: a shortcut, a technique or a way to look at the problem.' },
  { icon: Hammer, name: 'Worked example', text: 'A fresh example every time. You open the steps one at a time.' },
  {
    icon: Target,
    name: 'Lesson',
    text: `${LESSON_SIZE} questions on that one idea. Miss one and you get a hint, another try, then the working. ${LESSON_PASS} right on the first try opens the next lesson.`,
  },
  { icon: Trophy, name: 'Zone test', text: `Already know a zone? Get ${TEST_PASS} of ${TEST_SIZE} mixed questions right and skip to the next one.` },
  { icon: Timer, name: 'Timed training', text: 'Sprints, interview rounds and battles, all against the clock.' },
  {
    icon: Briefcase,
    name: 'Mock assessment',
    text: `${SECTIONS_PER_MOCK} timed sections in a row, then a report and every question you missed with the working.`,
  },
]

const COMPARE: Difference[] = [
  {
    title: 'Solutions you can play with',
    text: `${EXPLAINED} of the ${PUZZLES.length} logic puzzles open into an explanation you can click through, and every lesson shows its working.`,
    brain: false,
    duel: false,
    prep: false,
  },
  {
    title: 'A rating for each skill',
    text: 'Quick maths, probability, logic, patterns and memory are rated separately, so you can see which one is behind.',
    brain: false,
    duel: false,
    prep: false,
  },
  {
    title: '1v1 matches',
    text: `Race a bot on the clock in ${MODES.length} modes. Matches against real people are not built yet.`,
    brain: false,
    duel: true,
    prep: false,
  },
  {
    title: 'Logic and probability as well as arithmetic',
    text: `${PROB.methods.length} probability lessons and ${PUZZLES.length} logic puzzles sit next to the mental maths.`,
    brain: true,
    duel: false,
    prep: true,
  },
  {
    title: 'A path from first lesson to mock test',
    text: 'Method, worked example, lesson, zone test and timed training, then a full mock assessment.',
    brain: false,
    duel: false,
    prep: true,
  },
  {
    title: 'Timed mock tests that go through every miss',
    text: `${MOCKS.length} mock assessments of ${SECTIONS_PER_MOCK} timed sections each. Afterwards you see every missed question with the right answer and the working.`,
    brain: false,
    duel: false,
    prep: true,
  },
  {
    title: 'Free to start',
    text: 'Open the app and start a lesson. It costs nothing and needs no account.',
    brain: true,
    duel: true,
    prep: false,
  },
]

/** Sourced figures only. Both are UK data from the Institute of Student Employers. */
const FACTS = [
  {
    n: 140,
    suffix: '',
    text: 'applications for every UK graduate vacancy in 2025, the highest on record.',
    src: 'ISE, 2025',
    href: 'https://ise.org.uk/knowledge/insights/513/ise_top_10_stats_of_2025_you_need_to_know/',
  },
  {
    n: 54,
    suffix: '%',
    text: 'of employers surveyed used psychometric or aptitude tests at the first stage.',
    src: 'ISE survey, 2023, via Wonkhe',
    href: 'https://wonkhe.com/blogs/the-state-of-student-recruitment-in-2023',
  },
]

const DAILY: { name: string; skill?: Skill; value: string }[] = [
  { name: 'Maths sprint', skill: 'math', value: '1:00' },
  { name: 'Puzzle of the day', skill: 'logic', value: 'rated' },
  { name: 'Pattern rush', skill: 'patterns', value: '1:00' },
  { name: 'Grid recall', skill: 'memory', value: '3 lives' },
  { name: '1v1 battle', value: 'vs a bot' },
]

/** There is no mailing list behind the form yet, so it stays hidden until there is one. */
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

  // arriving from another page at /#section: React Router does not scroll there by itself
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
          <p className="eyebrow hero__skills">
            <Flame size={14} />
            {SKILLS.map((s, i) => (
              <span key={s.skill} className={`sk-${s.skill}`}>
                <span className="sc">{s.name}</span>
                {i < SKILLS.length - 1 && <i aria-hidden>·</i>}
              </span>
            ))}
          </p>
          <h1>
            Don’t just get it right.
            <br />
            <em>Get why.</em>
          </h1>
          <p className="hero__sub">
            Short practice for the maths and logic in aptitude tests and quant interviews. Miss a question and you get a hint
            first, and the full working if you still need it. Each skill has its own rating, and your dragon grows with the best
            one.
          </p>
          <div className="hero__cta">
            <Link to="/app" className="btn btn--coral">
              Start training <ArrowRight size={18} />
            </Link>
            <a href="#path" className="btn btn--ghost">
              How it works
            </a>
          </div>
          <ul className="hero__facts">
            <li>
              <Zap size={14} /> No account needed
            </li>
            <li>
              <Timer size={14} /> {LESSON_SIZE} questions a lesson
            </li>
          </ul>
        </div>

        <div className="hero__play">
          <HeroBattle />
        </div>
      </section>

      <div className="ticker" aria-hidden>
        <div className="ticker__track">
          {[0, 1].map((k) => (
            <span key={k}>
              47 × 6 <i>◆</i> exactly one label is true <i>◆</i> 15% of 240 <i>◆</i> 2, 6, 12, 20, ? <i>◆</i> P(sum = 8){' '}
              <i>◆</i> 9 coins, 2 weighings <i>◆</i> 23² <i>◆</i> who sits next to whom <i>◆</i> 4 litres, 2 jugs <i>◆</i>
            </span>
          ))}
        </div>
      </div>

      {/* ------------------------------- why ------------------------------- */}
      <section className="section" id="why">
        <Reveal className="section__head">
          <p className="eyebrow">Why DRAKU</p>
          <h2>Most practice gives you the answer and moves on.</h2>
          <p className="section__sub section__sub--line">
            Duel apps make you fast but never explain. Courses explain, but nobody is racing you.
          </p>
        </Reveal>

        <div className="facts">
          {FACTS.map((f, i) => (
            <Reveal key={f.src} className="card fact" delay={i * 80}>
              <span className="fact__n">
                <CountUp value={f.n} suffix={f.suffix} />
              </span>
              <p>{f.text}</p>
              <a href={f.href} target="_blank" rel="noreferrer" className="fine">
                Source: {f.src}
              </a>
            </Reveal>
          ))}
          <Reveal className="card fact fact--say" delay={160}>
            <p>
              So the first step is often a timed numbers or logic test. Few courses teach for it, and most of the prep out there is
              paid mock papers.
            </p>
            <span className="fine">DRAKU is free practice for that step.</span>
          </Reveal>
        </div>

        <div className="bento">
          <Reveal className="card bento__a">
            <div className="bento__intro">
              <span className="tag tag--coral">01 · Worked methods</span>
              <h3>Watch the method, then use it.</h3>
              <p className="muted">
                Three methods from the courses, drawn out one step at a time. In the app every lesson starts with a worked example
                like these, and you open its steps yourself.
              </p>
            </div>
            <WorkedMethods />
          </Reveal>

          <Reveal className="card bento__b" delay={80}>
            <span className="tag tag--coral">02 · A rating for each skill</span>
            <h3>See where you stand.</h3>
            <p className="muted">Each skill has its own rating and a place on a modelled curve. Drag the slider to try one.</p>
            <BellCurve z={eloZ(elo)} />
            <div className="rate">
              <div>
                <span className="rate__n num">{elo}</span>
                <span className="rate__l">rating</span>
              </div>
              <div>
                <span className="rate__n num coral">top {100 - percentile(eloZ(elo))}%</span>
                <span className="rate__l">on a modelled curve, not real players</span>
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
            <span className="tag tag--coral">03 · It grows with you</span>
            <h3>
              {stage.name} <span className="muted num">· {stage.from}+</span>
            </h3>
            <div className="grow">
              <Dragon stage={stage.id} size={150} key={stage.id} className="dragon--pop" />
            </div>
            <p className="muted grow__blurb">{stage.blurb}</p>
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
            <p className="fine">The stage follows your best rating ever, so it never shrinks. Skip a few days and it looks tired.</p>
          </Reveal>

          <Reveal className="card bento__d">
            <Swords size={22} className="coral" />
            <h3>1v1 against bots</h3>
            <p className="muted">Race a bot on the clock. Win and the rating for that skill goes up.</p>
            <ul className="modes">
              {MODES.map((m) => (
                <li key={m.id} className={`tag tag--skill sk-${m.skill}`}>
                  {m.name}
                </li>
              ))}
            </ul>
            <p className="fine">All opponents are bots for now, and they say so.</p>
          </Reveal>

          <Reveal className="card bento__e" delay={80}>
            <Timer size={22} className="coral" />
            <h3>Five short challenges a day</h3>
            <ul className="daily">
              {DAILY.map((d) => (
                <li key={d.name} className={d.skill ? `sk-${d.skill}` : ''}>
                  <b>{d.name}</b> <span className="num">{d.value}</span>
                </li>
              ))}
            </ul>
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
            <p className="fine">Our own generated questions in common test formats. None come from a real employer or firm.</p>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------- skills ------------------------------- */}
      <section className="section section--skills" id="skills">
        <Reveal className="section__head">
          <p className="eyebrow">Five skills</p>
          <h2>Each skill has its own rating, so strong maths can’t hide weak logic.</h2>
        </Reveal>
        <Reveal>
          <SkillCards puzzles={PUZZLES.length} />
        </Reveal>
      </section>

      {/* ------------------------------- path ------------------------------- */}
      <section className="section" id="path">
        <Reveal className="section__head">
          <p className="eyebrow">How it works</p>
          <h2>From the first method to a full mock test, in six steps.</h2>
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
            <p className="muted">
              After a miss, Alden offers a hint first, so you can fix it yourself. If you still want it, he goes through the steps
              the app has already checked. With an AI model connected he words them himself; without one he uses the app’s own
              steps. Every reply says which.
            </p>
            <p className="fine">A wrong answer comes back later as a new question of the same kind, until you get it right twice.</p>
          </Reveal>
          <Reveal className="card stats" delay={100}>
            <span className="tag">In this demo</span>
            <div className="stats__grid">
              <div>
                <CountUp value={SKILLS.length} />
                <small>skills, each with its own rating</small>
              </div>
              <div>
                <CountUp value={LESSONS} />
                <small>lessons across {COURSES.length} courses</small>
              </div>
              <div>
                <CountUp value={PUZZLES.length} />
                <small>rated logic puzzles, each explained</small>
              </div>
              <div>
                <CountUp value={MODES.length} />
                <small>battle modes, plus {MOCKS.length} mock assessments</small>
              </div>
            </div>
            <p className="fine">Counted from the build you can open right now.</p>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------- compare ------------------------------- */}
      <section className="section section--compare" id="compare">
        <Reveal className="section__head">
          <p className="eyebrow">Compare</p>
          <h2>How DRAKU compares with what students use now.</h2>
          <p className="section__sub">
            Brain-training apps, maths-duel apps and test-prep sites each do part of the job. Here is where each one stops.
          </p>
        </Reveal>
        <Reveal>
          <CompareGuide items={COMPARE} />
        </Reveal>
      </section>

      {/* ------------------------------- cta ------------------------------- */}
      <section className="section section--cta">
        <Reveal className="card cta">
          <Dragon stage={0} size={150} />
          <div className="cta__copy">
            <h2>Your egg is waiting.</h2>
            <p className="muted">One good session is usually enough to hatch it. It’s free, and there is no account to make.</p>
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
                      : 'The mailing list is not built yet: for now this only saves the address in your browser.'}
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
