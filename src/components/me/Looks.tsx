import { Check, Lock } from 'lucide-react'
import { AldenMark } from '../Alden'
import { SKINS, THEMES, lookIn, needText, progressOf, tally, unlocked, type Need, type Tally } from '../../lib/looks'
import { store, useStore } from '../../lib/store'

/** how close a locked one is, as a thin bar with the count under it */
function Progress({ need, t }: { need: Need; t: Tally }) {
  const [have, of] = progressOf(need, t)
  return (
    <span className="looks__need">
      <span className="looks__bar" aria-hidden="true">
        <span style={{ width: `${(have / of) * 100}%` }} />
      </span>
      <small className="num">
        {needText(need)} · {have}/{of}
      </small>
    </span>
  )
}

/** Alden's skins and the app's colour themes, each unlocked by an achievement */
export default function Looks() {
  const s = useStore()
  const t = tally(s)
  const look = lookIn(s)
  const open = (n: Need) => unlocked(n, t)
  const count = SKINS.filter((k) => open(k.need)).length + THEMES.filter((k) => open(k.need)).length

  return (
    <section className="card looks" aria-labelledby="looks-h">
      <div className="looks__head">
        <h3 id="looks-h">Skins and themes</h3>
        <span className="chip">
          <b className="num">
            {count}/{SKINS.length + THEMES.length}
          </b>{' '}
          unlocked
        </span>
      </div>
      <p className="fine">Unlock more as you train: keep a streak, raise a rating, win battles and earn stars.</p>

      <h4 className="looks__sub">Alden</h4>
      <div className="looks__grid">
        {SKINS.map((k) => {
          const on = look.skin === k.id
          const free = open(k.need)
          return (
            <button key={k.id} className={`looks__item ${on ? 'is-on' : ''}`} disabled={!free} aria-pressed={on} onClick={() => store.setLook({ skin: k.id })}>
              <span className="looks__pic">
                <AldenMark size={40} skin={k.id} />
                {!free && <Lock className="looks__lock" size={14} aria-hidden="true" />}
              </span>
              <b>
                {k.name} {on && <Check size={14} aria-label="worn now" />}
              </b>
              {free ? <small>{on ? 'Wearing' : 'Unlocked'}</small> : <Progress need={k.need} t={t} />}
            </button>
          )
        })}
      </div>

      <h4 className="looks__sub">App theme</h4>
      <div className="looks__grid">
        {THEMES.map((k) => {
          const on = look.theme === k.id
          const free = open(k.need)
          return (
            <button key={k.id} className={`looks__item ${on ? 'is-on' : ''}`} disabled={!free} aria-pressed={on} onClick={() => store.setLook({ theme: k.id })}>
              <span className="looks__pic">
                <span className="looks__swatch" style={{ background: `linear-gradient(135deg, ${k.swatch[0]} 50%, ${k.swatch[1]} 50%)` }} />
                {!free && <Lock className="looks__lock" size={14} aria-hidden="true" />}
              </span>
              <b>
                {k.name} {on && <Check size={14} aria-label="in use" />}
              </b>
              {free ? <small>{on ? 'In use' : 'Unlocked'}</small> : <Progress need={k.need} t={t} />}
            </button>
          )
        })}
      </div>
    </section>
  )
}
