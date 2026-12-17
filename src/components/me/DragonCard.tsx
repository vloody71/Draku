import { STAGES, nextStage, stageFor } from '../../lib/dragon'
import { peak, useStore } from '../../lib/store'

/** the dragon's stage and the ones still to come, the drawing itself is on the profile card */
export default function DragonCard() {
  const s = useStore()
  const best = peak(s)
  const stage = stageFor(best)
  const next = nextStage(best)
  return (
    <section className="card dragoncard" aria-labelledby="dragon-h">
      <h3 id="dragon-h">{s.dragonName || 'Your dragon'}</h3>
      <p className="fine">{stage.name}</p>
      <div className="stages stages--labels">
        {STAGES.map((st) => (
          <span key={st.id} className={`stages__step ${st.id <= stage.id ? 'is-past' : ''} ${st.id === stage.id ? 'is-on' : ''}`}>
            <i />
            <small>{st.name}</small>
            <small className="num">{st.from || '—'}</small>
          </span>
        ))}
      </div>
      <p className="fine">{next ? `Next: ${next.name}, at ${next.from} in any subject.` : 'Fully grown.'}</p>
      <p className="fine">The stage follows your best rating ever, so it never goes back.</p>
    </section>
  )
}
