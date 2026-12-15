import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { LEGAL } from './legal'

const SECTIONS = [
  { id: 'why', name: 'Why DRAKU' },
  { id: 'skills', name: 'Skills' },
  { id: 'path', name: 'How it works' },
  { id: 'compare', name: 'Compare' },
]

/** The footer of the public pages. `home` is true on the landing page, where the section links stay on the page. */
export default function SiteFooter({ home }: { home: boolean }) {
  return (
    <footer className="foot">
      <div className="foot__grid">
        <div className="foot__brand">
          <Link to="/" className="logo" aria-label="DRAKU home">
            DRAK<span>U</span>
          </Link>
          <p>Practice for numerical and logic tests, with the working shown for every answer you miss.</p>
          <Link to="/app" className="btn btn--coral btn--sm">
            Open the app <ArrowRight size={16} />
          </Link>
        </div>
        <nav aria-label="Train">
          <h2 className="foot__h">Train</h2>
          <Link to="/app/math">Quick maths</Link>
          <Link to="/app/probability">Probability</Link>
          <Link to="/app/logic">Logic</Link>
          <Link to="/app/patterns">Patterns</Link>
          <Link to="/app/memory">Memory</Link>
          <Link to="/app/battle">1v1 battle</Link>
          <Link to="/app/prep">Test prep</Link>
        </nav>
        <nav aria-label="Explore">
          <h2 className="foot__h">Explore</h2>
          {SECTIONS.map((s) =>
            home ? (
              <a key={s.id} href={`#${s.id}`}>
                {s.name}
              </a>
            ) : (
              <Link key={s.id} to={`/#${s.id}`}>
                {s.name}
              </Link>
            ),
          )}
          <Link to="/app/ranks">Ranks</Link>
          <Link to="/app/stats">Your stats</Link>
        </nav>
        <nav aria-label="Legal">
          <h2 className="foot__h">Legal</h2>
          {LEGAL.map((l) => (
            <Link key={l.id} to={`/legal#${l.id}`}>
              {l.name}
            </Link>
          ))}
        </nav>
        <div className="foot__col">
          <h2 className="foot__h">Project</h2>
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
  )
}
