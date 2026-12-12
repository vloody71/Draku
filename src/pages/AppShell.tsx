import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { BarChart3, Brain, Briefcase, Calculator, Dices, Flame, Home, Menu, Puzzle, Shapes, Swords, Trophy, User } from 'lucide-react'
import MyDragon from '../components/MyDragon'
import { stageFor } from '../lib/dragon'
import { liveStreak, overall, useStore } from '../lib/store'

const NAV = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/math', label: 'Quick maths', icon: Calculator },
  { to: '/app/probability', label: 'Probability', icon: Dices, extra: true },
  { to: '/app/logic', label: 'Logic', icon: Puzzle },
  { to: '/app/patterns', label: 'Patterns', icon: Shapes, extra: true },
  { to: '/app/memory', label: 'Memory', icon: Brain, extra: true },
  { to: '/app/prep', label: 'Firm prep', icon: Briefcase, extra: true },
  { to: '/app/battle', label: 'Battle', icon: Swords },
  { to: '/app/ranks', label: 'Ranks', icon: Trophy, extra: true },
  { to: '/app/stats', label: 'Stats', icon: BarChart3, extra: true },
  { to: '/app/profile', label: 'Profile', icon: User },
]

export default function AppShell() {
  const s = useStore()
  const rating = overall(s)
  const { pathname } = useLocation()
  const [more, setMore] = useState(false)
  const extras = NAV.filter((n) => n.extra)
  const onExtra = extras.some((n) => pathname.startsWith(n.to))
  return (
    <div className="shell">
      <aside className="side">
        <Link to="/" className="logo">
          DRAK<span>U</span>
        </Link>
        {more && (
          <div className="side__sheet" id="more-sections">
            {extras.map((n) => (
              <NavLink key={n.to} to={n.to} className={({ isActive }) => `side__link ${isActive ? 'is-on' : ''}`} onClick={() => setMore(false)}>
                <n.icon size={19} />
                <span>{n.label}</span>
              </NavLink>
            ))}
          </div>
        )}
        <nav className="side__nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setMore(false)} className={({ isActive }) => `side__link ${isActive ? 'is-on' : ''} ${n.extra ? 'side__link--extra' : ''}`}>
              <n.icon size={19} />
              <span>{n.label}</span>
            </NavLink>
          ))}
          <button className={`side__link side__more ${onExtra || more ? 'is-on' : ''}`} aria-expanded={more} aria-controls="more-sections" onClick={() => setMore(!more)}>
            <Menu size={19} />
            <span>More</span>
          </button>
        </nav>
        <Link to="/app/profile" className="side__me">
          <MyDragon size={54} />
          <span>
            <b>{s.name}</b>
            <small className="num">
              {rating} · {stageFor(rating).name}
            </small>
          </span>
        </Link>
      </aside>

      <main className="main">
        <div className="topbar">
          <span className="chip">
            <Flame size={14} className="coral" /> <b className="num">{liveStreak(s)}</b> day streak
          </span>
          <span className="chip">Guest mode · progress stays in this browser</span>
        </div>
        <Outlet />
      </main>
    </div>
  )
}
