import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ExternalLink, Pencil } from 'lucide-react'
import MyDragon from '../MyDragon'
import { stageFor } from '../../lib/dragon'
import { badges } from '../../lib/insights'
import { SKILLS, peak, store, useStore, type Skill, type SocialId } from '../../lib/store'
import ShareButton from './ShareButton'
import { NETWORKS, bestRating, socialLink } from './social'

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** "December 2026" from a YYYY-MM-DD key */
const monthOf = (key: string) => {
  const [y, m] = key.split('-').map(Number)
  return m >= 1 && m <= 12 ? `${MONTHS[m - 1]} ${y}` : ''
}
/** a short mark in place of each network's logo */
const MARK: Record<SocialId, string> = { instagram: 'IG', tiktok: 'TT', x: 'X', youtube: 'YT', discord: 'DC', linkedin: 'in', github: 'GH' }
const HINT: Record<SocialId, string> = {
  instagram: '@handle or link',
  tiktok: '@handle or link',
  x: '@handle or link',
  youtube: '@handle or link',
  discord: 'username or invite link',
  linkedin: 'profile link',
  github: 'username or link',
}
const BIO_MAX = 160

/** the player's card with who they are, their dragon, best rating and links. Switches to a form for editing */
export default function ProfileCard() {
  const s = useStore()
  const [editing, setEditing] = useState(false)
  const editBtn = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(false)

  // back from the form, focus returns to the button that opened it
  useEffect(() => {
    if (wasEditing.current && !editing) editBtn.current?.focus()
    wasEditing.current = editing
  }, [editing])

  const accent = s.profile.accent ? `sk-${s.profile.accent}` : ''
  if (editing) return <ProfileForm onClose={() => setEditing(false)} />

  const stage = stageFor(peak(s))
  const { rating, skill, level } = bestRating(s)
  const list = badges(s)
  const links = NETWORKS.flatMap((n) => {
    const link = socialLink(n.id, s.profile.socials[n.id] ?? '')
    return link?.ok ? [{ n, link }] : []
  })
  const since = monthOf(s.profile.since)

  return (
    <section className={`card idcard ${accent}`} aria-labelledby="idcard-name">
      <span className="idcard__avatar">
        <MyDragon size={84} />
      </span>
      <div>
        <h2 id="idcard-name" className="idcard__name">
          {s.name}
        </h2>
        <p className="idcard__meta">
          {s.dragonName ? `${s.dragonName}, ${stage.name.toLowerCase()}` : `${stage.name} dragon`}
          {since && ` · since ${since}`}
        </p>
      </div>

      {s.profile.bio && <p className="idcard__bio">{s.profile.bio}</p>}

      <dl className="idcard__facts">
        <div>
          <dt>{level ? 'Best rating' : `Best, ${skill.name}`}</dt>
          <dd>
            <b className={`num ${level ? '' : `sk-${skill.id} sc`}`}>{rating}</b>
          </dd>
        </div>
        <div>
          <dt>Badges</dt>
          <dd>
            <b className="num">{list.filter((b) => b.earned).length}</b> of {list.length}
          </dd>
        </div>
        <div>
          <dt>Longest streak</dt>
          <dd>
            <b className="num">{s.bestStreak}</b> {s.bestStreak === 1 ? 'day' : 'days'}
          </dd>
        </div>
      </dl>

      {links.length > 0 && (
        <ul className="idcard__links" aria-label="Links">
          {links.map(({ n, link }) =>
            link.url ? (
              <li key={n.id}>
                <a className="social" href={link.url} target="_blank" rel="noreferrer" aria-label={`${n.name}: ${link.label} (opens in a new tab)`}>
                  <span className="social__mark" aria-hidden="true">
                    {MARK[n.id]}
                  </span>
                  <span className="social__label">{link.label}</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </li>
            ) : (
              <li key={n.id}>
                <span className="social">
                  <span className="social__mark" aria-hidden="true">
                    {MARK[n.id]}
                  </span>
                  <span className="sr-only">{n.name}: </span>
                  <span className="social__label">{link.label}</span>
                </span>
              </li>
            ),
          )}
        </ul>
      )}

      <div className="idcard__actions">
        <button ref={editBtn} className="btn btn--sm btn--ghost" onClick={() => setEditing(true)}>
          <Pencil size={15} /> Edit
        </button>
        <ShareButton />
      </div>
    </section>
  )
}

function ProfileForm({ onClose }: { onClose: () => void }) {
  const s = useStore()
  const [name, setName] = useState(s.name)
  const [dragon, setDragon] = useState(s.dragonName)
  const [bio, setBio] = useState(s.profile.bio)
  const [accent, setAccent] = useState<Skill | null>(s.profile.accent)
  const [socials, setSocials] = useState<Partial<Record<SocialId, string>>>(s.profile.socials)
  /** only boxes left at least once (or all of them after a save attempt) show their error */
  const [checked, setChecked] = useState<Set<SocialId>>(new Set())
  const first = useRef<HTMLInputElement>(null)
  const form = useRef<HTMLFormElement>(null)

  useEffect(() => {
    first.current?.focus()
  }, [])

  const errors = Object.fromEntries(
    NETWORKS.map((n) => {
      const link = socialLink(n.id, socials[n.id] ?? '')
      return [n.id, link && !link.ok ? link.error : null]
    }),
  ) as Record<SocialId, string | null>

  function save(e: FormEvent) {
    e.preventDefault()
    const bad = NETWORKS.find((n) => errors[n.id])
    if (bad) {
      setChecked(new Set(NETWORKS.map((n) => n.id)))
      form.current?.querySelector<HTMLInputElement>(`#social-${bad.id}`)?.focus()
      return
    }
    store.setName(name)
    store.setDragonName(dragon)
    const kept = Object.fromEntries(
      Object.entries(socials)
        .map(([k, v]) => [k, (v ?? '').trim()])
        .filter(([, v]) => v),
    )
    store.setProfile({ bio: bio.trim().slice(0, BIO_MAX), accent, socials: kept })
    onClose()
  }

  // the card previews the colour being picked
  const live = accent ? `sk-${accent}` : ''

  return (
    <form ref={form} className={`card idcard idcard--edit ${live}`} onSubmit={save} aria-label="Edit your card" noValidate>
      <div className="idform__row">
        <label className="field">
          Name
          <input ref={first} value={name} maxLength={18} placeholder="You" onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          Dragon's name
          <input value={dragon} maxLength={16} placeholder="Not named yet" onChange={(e) => setDragon(e.target.value)} />
        </label>
      </div>

      <label className="field">
        <span className="field__top">
          Bio{' '}
          <small className="num">
            {bio.length}/{BIO_MAX}
          </small>
        </span>
        <textarea value={bio} maxLength={BIO_MAX} rows={2} placeholder="What you're training for, in a line" onChange={(e) => setBio(e.target.value)} />
      </label>

      <fieldset className="idform__set">
        <legend>Card colour</legend>
        <div className="swatches">
          <label className="swatch swatch--none">
            <input type="radio" name="accent" checked={accent === null} onChange={() => setAccent(null)} />
            <i aria-hidden="true" />
            <span>Coral</span>
          </label>
          {SKILLS.map((k) => (
            <label key={k.id} className={`swatch sk-${k.id}`}>
              <input type="radio" name="accent" checked={accent === k.id} onChange={() => setAccent(k.id)} />
              <i aria-hidden="true" />
              <span>{k.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="idform__set">
        <legend>Links</legend>
        <p className="fine">A handle or a link for each. They show on this card in this browser and nowhere else.</p>
        <div className="idform__links">
          {NETWORKS.map((n) => {
            const err = checked.has(n.id) ? errors[n.id] : null
            return (
              <label key={n.id} className="field">
                <span className="field__top">
                  <span className="social__mark" aria-hidden="true">
                    {MARK[n.id]}
                  </span>
                  {n.name}
                </span>
                <input
                  id={`social-${n.id}`}
                  value={socials[n.id] ?? ''}
                  placeholder={HINT[n.id]}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={err ? `social-${n.id}-err` : undefined}
                  onChange={(e) => setSocials({ ...socials, [n.id]: e.target.value })}
                  onBlur={() => setChecked(new Set(checked).add(n.id))}
                />
                {err && (
                  <small id={`social-${n.id}-err`} className="field__err">
                    {err}
                  </small>
                )}
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="idcard__actions">
        <button type="submit" className="btn btn--sm btn--skill">
          Save
        </button>
        <button type="button" className="btn btn--sm btn--ghost" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  )
}
