import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Brain,
  Briefcase,
  Calculator,
  CalendarDays,
  Dices,
  Flame,
  Home,
  LogIn,
  Menu,
  Puzzle,
  RotateCcw,
  Shapes,
  Sparkles,
  Swords,
  Trophy,
  User,
} from 'lucide-react'
import MyDragon from '../components/MyDragon'
import PageError from '../components/PageError'
import PageWait from '../components/PageWait'
import TutorDock from '../components/tutor/TutorDock'
import { AldenMark } from '../components/Alden'
import KeepWhich from '../components/KeepWhich'
import Evolution from '../components/Evolution'
import { signIn, startAccount, useAccount } from '../lib/account'
import { stageFor } from '../lib/dragon'
import { tutor, useTutor } from '../lib/focus'
import { lookIn } from '../lib/looks'
import { useDueMistakes } from '../lib/mistakes'
import { nextStep } from '../lib/next'
import { liveStreak, overall, peak, useStore, type Skill } from '../lib/store'

const NAV: { to: string; label: string; icon: typeof Home; end?: boolean; extra?: boolean; badge?: boolean; skill?: Skill }[] = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/daily', label: 'Daily', icon: CalendarDays },
  { to: '/app/review', label: 'Review', icon: RotateCcw, extra: true, badge: true },
  { to: '/app/math', label: 'Quick maths', icon: Calculator, skill: 'math' },
  { to: '/app/tricks', label: 'Olympiad tricks', icon: Sparkles, extra: true, skill: 'math' },
  { to: '/app/probability', label: 'Probability', icon: Dices, extra: true, skill: 'prob' },
  { to: '/app/logic', label: 'Logic', icon: Puzzle, skill: 'logic' },
  { to: '/app/patterns', label: 'Patterns', icon: Shapes, extra: true, skill: 'patterns' },
  { to: '/app/memory', label: 'Memory', icon: Brain, extra: true, skill: 'memory' },
  { to: '/app/prep', label: 'Test prep', icon: Briefcase, extra: true },
  { to: '/app/battle', label: 'Battle', icon: Swords },
  { to: '/app/ranks', label: 'Ranks', icon: Trophy, extra: true },
  { to: '/app/stats', label: 'Stats', icon: BarChart3, extra: true },
  // on a phone the profile sits under More, so Daily has room in the bottom bar
  { to: '/app/profile', label: 'Profile', icon: User, extra: true },
]

export default function AppShell() {
  const s = useStore()
  const acc = useAccount()
  const t = useTutor()
  // once per visit: who is signed in, and whether this browser or the account has the newer progress
  useEffect(() => void startAccount(), [])
  // the colour theme the player picked, for the app only: the landing and legal pages keep the brand colours
  const theme = lookIn(s).theme
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'wine') delete root.dataset.theme
    else root.dataset.theme = theme
    return () => {
      delete root.dataset.theme
    }
  }, [theme])
  const rating = overall(s)
  const { pathname } = useLocation()
  // the sheet belongs to the page it was opened on, so it closes by itself on any navigation
  const [openAt, setOpenAt] = useState<string | null>(null)
  const more = openAt === pathname
  const setMore = (on: boolean) => setOpenAt(on ? pathname : null)
  useEffect(() => {
    if (!more) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenAt(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [more])
  // wrong answers waiting for review, skipped questions don't count as mistakes
  const due = useDueMistakes()
  const badge = (n: (typeof NAV)[number]) =>
    n.badge &&
    due > 0 && (
      <b className="side__badge num" aria-label={`${due} to review`}>
        {due}
      </b>
    )
  // the one thing to do next, on every page but Home, which shows the whole path
  const next = pathname === '/app' ? null : nextStep(s, due)
  const extras = NAV.filter((n) => n.extra)
  const onExtra = extras.some((n) => pathname.startsWith(n.to))
  // a brand new player signs up first: a few questions and a level for each subject
  if (s.about === null && s.sessions === 0 && Object.keys(s.lessons).length === 0) return <Navigate to="/welcome" replace />
  return (
    <div className="shell">
      <aside className="side">
        <Link to="/" className="logo">
          DRAK<span>U</span>
        </Link>
        <nav className="side__nav">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              onClick={() => setMore(false)}
              className={({ isActive }) =>
                `side__link ${isActive ? 'is-on' : ''} ${n.extra ? 'side__link--extra' : ''} ${n.skill ? `side__link--skill sk-${n.skill}` : ''}`
              }
            >
              <n.icon size={19} />
              <span>{n.label}</span>
              {badge(n)}
            </NavLink>
          ))}
          {/* on a phone Alden sits in the bottom bar, left of More, instead of floating over the page */}
          <button
            className={`side__link side__alden ${t.open ? 'is-on' : ''}`}
            aria-expanded={t.open}
            aria-label={t.open ? 'Close Alden' : 'Ask Alden'}
            onClick={() => {
              setMore(false)
              tutor.setOpen(!t.open)
            }}
          >
            <AldenMark size={21} />
            <span>Alden</span>
          </button>
          <button
            className={`side__link side__more ${onExtra ? 'is-on' : ''} ${more ? 'is-open' : ''}`}
            aria-expanded={more}
            aria-controls={more ? 'more-sections' : undefined}
            onClick={() => setMore(!more)}
          >
            <Menu size={19} />
            <span>{extras.find((n) => pathname.startsWith(n.to))?.label ?? 'More'}</span>
          </button>
        </nav>
        {more && (
          <>
            <button className="side__backdrop" aria-label="Close the menu" onClick={() => setMore(false)} />
            <div className="side__sheet" id="more-sections">
              {extras.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  className={({ isActive }) => `side__link ${isActive ? 'is-on' : ''} ${n.skill ? `side__link--skill sk-${n.skill}` : ''}`}
                  onClick={() => setMore(false)}
                >
                  <n.icon size={19} />
                  <span>{n.label}</span>
                  {badge(n)}
                </NavLink>
              ))}
            </div>
          </>
        )}
        <Link to="/app/profile" className="side__me">
          <MyDragon size={54} />
          <span>
            <b>{s.name}</b>
            <small className="num">
              {rating} · {stageFor(peak(s)).name}
            </small>
          </span>
        </Link>
      </aside>

      <main className="main">
        <div className="topbar">
          <span className="chip">
            <Flame size={14} className="coral" /> <b className="num">{liveStreak(s)}</b> day streak
          </span>
          {next && (
            <Link to={next.to} className="chip chip--next">
              Next: <b>{next.title}</b> <ArrowRight size={14} />
            </Link>
          )}
          {acc.state === 'off' && (
            <Link to="/app/profile#save" className="chip">
              Guest · saved in this browser
            </Link>
          )}
          {acc.state === 'guest' && (
            <button className="chip chip--sign" onClick={() => void signIn()}>
              <LogIn size={14} /> Sign in to keep your progress
            </button>
          )}
          {acc.state === 'in' && (
            <Link to="/app/profile#account" className="chip chip--me">
              {acc.user.image ? <img src={acc.user.image} alt="" width={20} height={20} referrerPolicy="no-referrer" /> : null}
              <b>{acc.user.name.split(' ')[0]}</b> · saved to your account
            </Link>
          )}
        </div>
        {/* a page still being fetched or one that failed to load shows here, so the sidebar and top bar stay put */}
        <PageError path={pathname}>
          <Suspense fallback={<PageWait />}>
            <Outlet />
          </Suspense>
        </PageError>
      </main>
      <TutorDock />
      <KeepWhich />
      <Evolution />
    </div>
  )
}
