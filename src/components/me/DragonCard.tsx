import { ENERGY, MOOD_WORD, STAGES, nextStage, stageFor } from '../../lib/dragon'
import { myDragon, peak, useStore } from '../../lib/store'

/** The dragon's stage and energy, with the rules folded away. The drawing itself is on the profile card. */
export default function DragonCard() {
  const s = useStore()
  const dragon = myDragon(s)
  const best = peak(s)
  const stage = stageFor(best)
  const next = nextStage(best)
  return (
    <section className="card dragoncard" aria-labelledby="dragon-h">
      <h3 id="dragon-h">{s.dragonName || 'Your dragon'}</h3>
      <p className="fine">
        {stage.name} · {MOOD_WORD[dragon.mood]} · energy{' '}
        <b className="num">
          {dragon.energy}/{ENERGY.max}
        </b>
      </p>
      <div className={`xpbar xpbar--energy ${dragon.mood === 'low' ? 'is-low' : ''}`} role="img" aria-label={`Energy ${dragon.energy} out of ${ENERGY.max}`}>
        <span style={{ transform: `scaleX(${dragon.energy / ENERGY.max})` }} />
      </div>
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
      <details className="dragoncard__how">
        <summary>How it grows</summary>
        <p className="fine">The stage follows your best rating ever, so it never goes back.</p>
        <p className="fine">
          Energy goes up {ENERGY.first} for your first session of the day and {ENERGY.more} for each one after. Every day you skip takes {ENERGY.decay} off.
        </p>
      </details>
    </section>
  )
}
