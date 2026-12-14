import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  Calculator,
  Check,
  Dices,
  Flame,
  Gamepad2,
  Hammer,
  Lock,
  Minus,
  MonitorSmartphone,
  Puzzle as PuzzleIcon,
  Shapes,
  Swords,
  Target,
  Timer,
  Trophy,
  Users,
  Zap,
} from 'lucide-react'
import BellCurve from '../components/BellCurve'
import Dragon from '../components/Dragon'
import { DiceExplain } from '../components/Explainers'
import HeroBattle from '../components/HeroBattle'
import Reveal, { CountUp } from '../components/Reveal'
import { AldenMark } from '../components/Alden'
import { MODES } from '../lib/battle'
import { STAGES, stageFor } from '../lib/dragon'
import { COURSES } from '../lib/insights'
import { MOCKS, clock } from '../lib/prep'
import { PUZZLES } from '../lib/puzzles'
import { eloZ, percentile } from '../lib/stats'
import { store } from '../lib/store'
import { arrowNav } from '../lib/keys'

const SKILLS = [
  { icon: Calculator, name: 'Quick maths', text: 'Mental-arithmetic methods, speed tests and Fermi estimation.', live: true },
  { icon: PuzzleIcon, name: 'Logic', text: 'Rated puzzles in four zones, with the thinking tools behind them.', live: true },
  { icon: Shapes, name: 'Patterns', text: 'Figure matrices, moving dots and number sequences.', live: true },
  { icon: Brain, name: 'Memory', text: 'Numbers, word lists, boards and short stories, each with a technique.', live: true },
  { icon: Dices, name: 'Probability', text: 'Expected value, conditional probability and quant-interview brainteasers.', live: true },
]

const PATH = [
  { icon: BookOpen, name: 'Method', text: 'One idea in a sentence: a shortcut, a technique or a way of seeing the problem.' },
  { icon: Hammer, name: 'Worked example', text: 'A fresh example every time, with each step revealed when you ask for it.' },
  { icon: Target, name: 'Lesson', text: 'Ten questions on that one idea. Miss one and the working appears. Seven first-try answers open the next lesson.' },
  { icon: Trophy, name: 'Zone test', text: 'Already know a zone? Twelve mixed questions, ten to pass, and the next zone opens.' },
  { icon: Timer, name: 'Timed training', text: 'Sprints, interview rounds and battles against the clock.' },
  { icon: Briefcase, name: 'Mock assessment', text: 'Three timed sections back to back, then a report and a review of every question you missed.' },
]

const COMPARE: { row: string; brain: boolean; duel: boolean; prep: boolean; draku: boolean }[] = [
  { row: 'Solutions you can interact with, not an answer key', brain: false, duel: false, prep: false, draku: true },
  { row: 'A separate rating for every skill', brain: false, duel: false, prep: false, draku: true },
  { row: '1v1 matches', brain: false, duel: true, prep: false, draku: true },
  { row: 'Logic and probability, not only arithmetic', brain: true, duel: false, prep: true, draku: true },
  { row: 'A path from lesson to assessment', brain: false, duel: false, prep: true, draku: true },
  { row: 'Timed mock tests with a review of every miss', brain: false, duel: false, prep: true, draku: true },
  { row: 'Free to start', brain: true, duel: true, prep: false, draku: true },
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

const LATER = [
  { icon: Gamepad2, name: 'The Draku game', text: 'Chests, skins and a full game fed by your training. Switch it off if you only want the work.' },
  { icon: MonitorSmartphone, name: 'Desktop companion', text: 'Your dragon sits at the bottom of the screen and grows while you study.' },
  { icon: Users, name: 'Accounts and live matches', text: 'Progress that follows you between devices, friends to track, and battles against real players.' },
  { icon: Bot, name: 'Video walkthroughs', text: 'A one-minute walkthrough for each method, and typing your own question to Alden. Today he answers fixed questions about the problem on screen.' },
]

/** There is no mailing list behind the form yet, so it stays hidden until there is one. */
const WAITLIST_READY: boolean = false

/** Lessons across every course, counted from the build itself. */
const LESSONS = COURSES.reduce((n, c) => n + c.course.methods.length, 0)

function Mark({ on }: { on: boolean }) {
  return on ? (
    <span className="mark mark--on" role="cell">
      <Check size={14} aria-hidden />
      <span className="sr-only">Yes</span>
    </span>
  ) : (
    <span className="mark" role="cell">
      <Minus size={14} aria-hidden />
      <span className="sr-only">No</span>
    </span>
  )
}

export default function Landing() {
  const [elo, setElo] = useState(1150)
  const [step, setStep] = useState(0)
  const [email, setEmail] = useState('')
  const [joined, setJoined] = useState(false)
  const [emailError, setEmailError] = useState(false)
  const stage = stageFor(elo)
  const StepIcon = PATH[step].icon

  function join(e: FormEvent) {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setEmailError(true)
    store.joinWaitlist(email)
    setJoined(true)
  }

  return (
    <div className="land">
      <header className="nav">
        <Link to="/" className="logo">
          DRAK<span>U</span>
        </Link>
        <nav className="nav__links">
          <a href="#why">Why DRAKU</a>
          <a href="#skills">Skills</a>
          <a href="#path">The path</a>
          <a href="#compare">Compare</a>
        </nav>
        <Link to="/app" className="btn btn--coral btn--sm">
          Open the app <ArrowRight size={16} />
        </Link>
      </header>

      {/* ------------------------------- hero ------------------------------- */}
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">
            <Flame size={14} /> Logic · Quick maths · Patterns · Memory · Probability
          </p>
          <h1>
            Don’t just get it right.
            <br />
            <em>Get why.</em>
          </h1>
          <p className="hero__sub">
            Practise the logic and quick maths that aptitude tests and quant interviews check. Every miss comes with the
            steps, logic puzzles open into explanations you can play with, every skill has its own rating, and your dragon
            grows as you do.
          </p>
          <div className="hero__cta">
            <Link to="/app" className="btn btn--coral">
              Start training — free <ArrowRight size={18} />
            </Link>
            <a href="#why" className="btn btn--ghost">
              How it works
            </a>
          </div>
          <ul className="hero__facts">
            <li>
              <Zap size={14} /> No sign-up to try
            </li>
            <li>
              <Timer size={14} /> A session fits in 5 minutes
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
          <h2>Practice is easy to find. Understanding is not.</h2>
          <p className="section__sub">
            Duel apps make you fast but never explain. Courses explain but nobody is chasing you. Try the middle.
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
              For many students the first filter is a timed numerical or logical test. Few courses teach it, and most
              prep is paid mock papers.
            </p>
            <span className="fine">That is the gap we are building for.</span>
          </Reveal>
        </div>

        <div className="bento">
          <Reveal className="card bento__a">
            <span className="tag tag--coral">01 · Explanations you can poke</span>
            <h3>A hard idea, obvious in a minute.</h3>
            <p className="muted">
              No answer key, no paragraph of algebra. Drag the slider and watch the probability change.
            </p>
            <DiceExplain />
          </Reveal>

          <Reveal className="card bento__b" delay={80}>
            <span className="tag tag--coral">02 · An honest rating</span>
            <h3>See where you stand.</h3>
            <p className="muted">Each skill has its own rating and a place on a modelled curve. Drag to see.</p>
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
            <p className="muted">{stage.blurb}</p>
            <p className="fine">Name it, train to keep its energy up, and skip a few days to see it get tired.</p>
            <div className="stages">
              {STAGES.map((s) => (
                <button
                  key={s.id}
                  className={`stages__dot ${s.id === stage.id ? 'is-on' : ''} ${s.id < stage.id ? 'is-past' : ''}`}
                  onClick={() => setElo(Math.max(s.from, 600))}
                  aria-label={s.name}
                  title={s.name}
                />
              ))}
            </div>
          </Reveal>

          <Reveal className="card bento__d">
            <Swords size={22} className="coral" />
            <h3>1v1 battles in five modes</h3>
            <p className="muted">Race on quick maths, sequences, figures, probability or memory. The winner takes the rating points for that skill.</p>
            <div className="race" aria-hidden>
              <div className="race__row">
                <span>You</span>
                <i className="race__bar race__bar--you" />
              </div>
              <div className="race__row">
                <span>Pyra</span>
                <i className="race__bar race__bar--bot" />
              </div>
            </div>
            <p className="fine">Demo matches run against labelled bots. Live matchmaking is next.</p>
          </Reveal>

          <Reveal className="card bento__e" delay={80}>
            <Timer size={22} className="coral" />
            <h3>Daily challenges</h3>
            <ul className="daily">
              <li>
                <b>Maths sprint</b> <span className="num">1:00</span>
              </li>
              <li>
                <b>Puzzle of the day</b> <span className="num">rated</span>
              </li>
              <li>
                <b>Pattern rush</b> <span className="num">1:00</span>
              </li>
              <li>
                <b>Grid recall</b> <span className="num">3 lives</span>
              </li>
              <li>
                <b>1v1 battle</b> <span className="num">vs a bot</span>
              </li>
            </ul>
          </Reveal>

          <Reveal className="card bento__f" delay={160}>
            <Briefcase size={22} className="coral" />
            <h3>Mock assessments, then a review of every miss</h3>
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
            <p className="fine">Our own generated questions in common screening formats. Not any firm’s questions.</p>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------- skills ------------------------------- */}
      <section className="section band" id="skills">
        <Reveal className="section__head">
          <p className="eyebrow">Five skills</p>
          <h2>One rating for each. No hiding behind an average.</h2>
        </Reveal>
        <div className="skills">
          {SKILLS.map((s, i) => (
            <Reveal key={s.name} className={`card skill ${s.live ? 'skill--live' : ''}`} delay={i * 60}>
              <s.icon size={26} className="skill__icon" />
              <h3>{s.name}</h3>
              <p className="muted">{s.text}</p>
              <span className={`tag ${s.live ? 'tag--coral' : ''}`}>
                {s.live ? (
                  <>
                    <span className="dot" /> Playable now
                  </>
                ) : (
                  <>
                    <Lock size={11} /> In the forge
                  </>
                )}
              </span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------- path ------------------------------- */}
      <section className="section" id="path">
        <Reveal className="section__head">
          <p className="eyebrow">The path</p>
          <h2>Every skill is a roadmap, not a pile of mini-games.</h2>
        </Reveal>
        <Reveal className="path">
          <div className="path__rail" role="tablist" onKeyDown={arrowNav}>
            {PATH.map((p, i) => (
              <button
                key={p.name}
                role="tab"
                aria-selected={i === step}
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
          <div className="card path__card" key={step}>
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
              <AldenMark size={26} /> A mentor for the moment you get it wrong.
            </h3>
            <p className="muted">
              Miss a question and Alden offers a hint before the solution, so you can fix it yourself. Then he explains the steps the app has
              already checked. He runs on an AI model when one is connected and on the app’s own worked steps when it is not, and every reply
              says which.
            </p>
            <p className="fine">Every wrong answer comes back later as a fresh question of the same kind, until it stops being a mistake.</p>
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
            <p className="fine">Real numbers from the build you can open right now. No invented user counts.</p>
          </Reveal>
        </div>
      </section>

      {/* ------------------------------- compare ------------------------------- */}
      <section className="section band" id="compare">
        <Reveal className="section__head">
          <p className="eyebrow">Compare</p>
          <h2>Games that do not teach. Test prep that is no fun. We want both halves.</h2>
        </Reveal>
        <Reveal className="card compare">
          <div role="table" aria-label="What each kind of product offers">
          <div className="compare__row compare__row--head" role="row">
            <span role="columnheader">
              <span className="sr-only">Feature</span>
            </span>
            <span role="columnheader">Brain-training apps</span>
            <span role="columnheader">Maths-duel apps</span>
            <span role="columnheader">Test-prep sites</span>
            <span role="columnheader" className="coral">
              DRAKU
            </span>
          </div>
          {COMPARE.map((c) => (
            <div className="compare__row" key={c.row} role="row">
              <span role="rowheader">{c.row}</span>
              <Mark on={c.brain} />
              <Mark on={c.duel} />
              <Mark on={c.prep} />
              <Mark on={c.draku} />
            </div>
          ))}
          </div>
          <p className="fine">
            A comparison of categories as we see them, not of any single product. 1v1 runs against bots in this demo.
          </p>
        </Reveal>
      </section>

      {/* ------------------------------- later ------------------------------- */}
      <section className="section">
        <Reveal className="section__head">
          <p className="eyebrow">Still in the forge</p>
          <h2>What we are building next.</h2>
        </Reveal>
        <div className="later">
          {LATER.map((l, i) => (
            <Reveal key={l.name} className="card later__card" delay={i * 60}>
              <l.icon size={22} className="coral" />
              <h3>{l.name}</h3>
              <p className="muted">{l.text}</p>
              <span className="tag">
                <Lock size={11} /> Not built yet
              </span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ------------------------------- cta ------------------------------- */}
      <section className="section">
        <Reveal className="card cta">
          <Dragon stage={0} size={150} />
          <div className="cta__copy">
            <h2>Your egg is waiting.</h2>
            <p className="muted">Train, and it hatches. Free while we build.</p>
            <div className="hero__cta">
              <Link to="/app" className="btn btn--coral">
                Start training <ArrowRight size={18} />
              </Link>
            </div>
            {WAITLIST_READY && (joined ? (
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
                  {emailError ? 'That does not look like a full email address.' : 'The mailing list is not built yet: for now this only saves the address in your browser.'}
                </p>
              </form>
            ))}
          </div>
        </Reveal>
      </section>

      <footer className="foot">
        <div className="foot__grid">
          <div className="foot__brand">
            <span className="logo">
              DRAK<span>U</span>
            </span>
            <p>Train the logic and quick maths that tests check, and understand every answer along the way.</p>
            <Link to="/app" className="btn btn--coral btn--sm">
              Open the app <ArrowRight size={16} />
            </Link>
          </div>
          <nav aria-label="Train">
            <h4>Train</h4>
            <Link to="/app/math">Quick maths</Link>
            <Link to="/app/probability">Probability</Link>
            <Link to="/app/logic">Logic</Link>
            <Link to="/app/patterns">Patterns</Link>
            <Link to="/app/memory">Memory</Link>
            <Link to="/app/battle">1v1 battle</Link>
            <Link to="/app/prep">Firm prep</Link>
          </nav>
          <nav aria-label="Explore">
            <h4>Explore</h4>
            <a href="#why">Why DRAKU</a>
            <a href="#skills">Skills</a>
            <a href="#path">The path</a>
            <a href="#compare">Compare</a>
            <Link to="/app/ranks">Ranks</Link>
            <Link to="/app/stats">Your stats</Link>
          </nav>
          <div>
            <h4>Project</h4>
            <a href="https://ryzehacks.devpost.com/" target="_blank" rel="noreferrer">
              Ryze Hacks 2026
            </a>
            <span>Track: AI in Education</span>
            <span>Built by three students</span>
          </div>
        </div>
        <div className="foot__base">
          <span>© 2026 DRAKU</span>
          <span>Guest mode: your progress stays in this browser. Battle opponents are bots.</span>
        </div>
      </footer>
    </div>
  )
}
