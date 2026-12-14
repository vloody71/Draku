import { useState } from 'react'
import { Link } from 'react-router-dom'
import BellCurve from '../components/BellCurve'
import MyDragon from '../components/MyDragon'
import { ENERGY, MOOD_WORD, STAGES, stageFor } from '../lib/dragon'
import { eloZ, percentile } from '../lib/stats'
import { clearAttempts } from '../lib/attempts'
import { clearMistakes } from '../lib/mistakes'
import { SKILLS, myDragon, overall, peak, store, useStore } from '../lib/store'

export default function Profile() {
  const s = useStore()
  const [name, setName] = useState(s.name)
  const [dragonName, setDragonName] = useState(s.dragonName)
  const dragon = myDragon(s)
  const rating = overall(s)
  const stage = stageFor(peak(s))

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <p className="eyebrow">Profile</p>
          <h1>{s.name}</h1>
        </div>
        <Link to="/app/stats" className="btn btn--coral btn--sm">
          All stats
        </Link>
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => {
            if (confirm('Reset all progress saved in this browser? This also empties your mistake review and saved mock reports.')) {
              store.reset()
              clearMistakes()
              clearAttempts()
              setName('You')
              setDragonName('')
            }
          }}
        >
          Reset progress
        </button>
      </header>

      <div className="cols">
        <div className="card me">
          <MyDragon size={170} />
          <h3>
            {s.dragonName || stage.name} <span className="muted num">· {rating}</span>
          </h3>
          <p className="fine">
            {stage.name} · {MOOD_WORD[dragon.mood]} · energy{' '}
            <b className="num">
              {dragon.energy}/{ENERGY.max}
            </b>
          </p>
          <div className={`xpbar xpbar--energy ${dragon.mood === 'low' ? 'is-low' : ''}`} role="img" aria-label={`Dragon energy ${dragon.energy} out of ${ENERGY.max}`}>
            <span style={{ transform: `scaleX(${dragon.energy / ENERGY.max})` }} />
          </div>
          <p className="fine">
            Training feeds your dragon: {ENERGY.first} energy for the first session of a day, {ENERGY.more} for each one after. A
            skipped day costs {ENERGY.decay}. Ratings move both ways; a stage, once reached, is never taken away.
          </p>
          <div className="stages stages--labels">
            {STAGES.map((st) => (
              <span key={st.id} className={`stages__step ${st.id <= stage.id ? 'is-past' : ''} ${st.id === stage.id ? 'is-on' : ''}`}>
                <i />
                <small>{st.name}</small>
                <small className="num">{st.from || '—'}</small>
              </span>
            ))}
          </div>
          <label className="field">
            Dragon name
            <input value={dragonName} maxLength={16} placeholder="Not named yet" onChange={(e) => setDragonName(e.target.value)} onBlur={() => store.setDragonName(dragonName)} />
          </label>
          <label className="field">
            Display name
            <input value={name} maxLength={18} onChange={(e) => setName(e.target.value)} onBlur={() => store.setName(name)} />
          </label>
        </div>

        <div className="stack">
          {SKILLS.map((k) => {
            const z = eloZ(s.elo[k.id])
            return (
              <div className="card skillcard" key={k.id}>
                <div className="skillcard__head">
                  <h3>{k.name}</h3>
                  <span className="coral num skillcard__elo">{s.elo[k.id]}</span>
                </div>
                <BellCurve z={z} height={96} />
                <p className="fine">
                  Ahead of <b className="num">{percentile(z)}%</b> of players on a modelled curve, not a real one yet. It becomes the
                  real distribution once there are real players.
                </p>
              </div>
            )
          })}
        </div>
      </div>

      <h2 className="page__h">Recent</h2>
      <div className="card history">
        {s.history.length === 0 && <p className="muted">Nothing yet. Run a sprint and it shows up here.</p>}
        {s.history.map((h) => (
          <div className="history__row" key={h.t}>
            <span className="tag">{h.kind === 'patterns' ? 'Patterns' : h.kind[0].toUpperCase() + h.kind.slice(1)}</span>
            <span>{h.label}</span>
            <span className={`num ${h.delta > 0 ? 'delta--up' : h.delta < 0 ? 'delta--down' : 'muted'}`}>
              {h.delta > 0 ? `+${h.delta}` : h.delta}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
