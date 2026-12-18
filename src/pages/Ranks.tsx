import { useState } from 'react'
import Dragon from '../components/Dragon'
import { LADDER, stageFor } from '../lib/dragon'
import { SKILLS, peak, useStore, type Skill } from '../lib/store'
import { arrowNav } from '../lib/keys'

export default function Ranks() {
  const s = useStore()
  const [skill, setSkill] = useState<Skill>('math')
  const rows = [...LADDER.map((r) => ({ ...r, bot: true })), { name: s.name, elo: s.elo[skill], bot: false }].sort((a, b) => b.elo - a.elo)

  return (
    <div className="page page--narrow">
      <header className="page__head">
        <div>
          <p className="eyebrow">Ranks</p>
          <h1>Rating ladder</h1>
        </div>
        <div className="seg" role="radiogroup" onKeyDown={arrowNav} aria-label="Skill">
          {SKILLS.map((k) => (
            <button
              key={k.id}
              role="radio"
              aria-checked={skill === k.id}
              className={`seg__btn ${skill === k.id ? 'is-on' : ''}`}
              onClick={() => setSkill(k.id)}
            >
              {k.name}
            </button>
          ))}
        </div>
      </header>
      <p className="muted">Demo ladder. Every row except yours is a bot with a fixed rating. Real players join the ladder once accounts are built.</p>
      <ol className="card ladder">
        {rows.map((r, i) => (
          <li key={r.name + r.bot} className={`ladder__row ${r.bot ? '' : 'is-me'}`} style={{ animationDelay: `${i * 40}ms` }}>
            <span className="ladder__pos num">{i + 1}</span>
            {/* a bot's dragon follows its rating, the player's follows the best rating ever reached and never shrinks */}
            <Dragon stage={stageFor(r.bot ? r.elo : peak(s)).id} size={40} />
            <b>{!r.bot && r.name === 'You' ? 'Guest' : r.name}</b>
            {r.bot ? <span className="tag">BOT</span> : <span className="tag tag--coral">YOU</span>}
            <span className="ladder__elo num">{r.elo}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
