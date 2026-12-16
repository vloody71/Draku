/**
 * social links on the profile card and the text the Share button sends, pure so it can be tested.
 * A link is built only from a handle that passes the network's own character rules, or from a link on that
 * network's own site, rebuilt on https with its query string dropped. Anything else is refused
 */
import { stageFor } from '../../lib/dragon'
import { badges } from '../../lib/insights'
import { SKILLS, peak, type SocialId, type State } from '../../lib/store'

export interface Network {
  id: SocialId
  name: string
  /** the network's own sites, without www. */
  hosts: string[]
  /** what a handle may contain */
  handle: RegExp
  /** the profile page for a handle, null where a handle has no public page (Discord) */
  page: ((h: string) => string) | null
}

export const NETWORKS: Network[] = [
  { id: 'instagram', name: 'Instagram', hosts: ['instagram.com'], handle: /^[A-Za-z0-9._]{1,30}$/, page: (h) => `https://www.instagram.com/${h}/` },
  { id: 'tiktok', name: 'TikTok', hosts: ['tiktok.com'], handle: /^[A-Za-z0-9._]{2,24}$/, page: (h) => `https://www.tiktok.com/@${h}` },
  { id: 'x', name: 'X', hosts: ['x.com', 'twitter.com'], handle: /^[A-Za-z0-9_]{1,15}$/, page: (h) => `https://x.com/${h}` },
  { id: 'youtube', name: 'YouTube', hosts: ['youtube.com'], handle: /^[A-Za-z0-9._-]{3,30}$/, page: (h) => `https://www.youtube.com/@${h}` },
  { id: 'discord', name: 'Discord', hosts: ['discord.gg', 'discord.com'], handle: /^[a-z0-9._]{2,32}$/, page: null },
  { id: 'linkedin', name: 'LinkedIn', hosts: ['linkedin.com'], handle: /^[A-Za-z0-9-]{3,100}$/, page: (h) => `https://www.linkedin.com/in/${h}` },
  { id: 'github', name: 'GitHub', hosts: ['github.com'], handle: /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/, page: (h) => `https://github.com/${h}` },
]

const ALL_HOSTS = NETWORKS.flatMap((n) => n.hosts)
const onHost = (host: string, hosts: string[]) => hosts.some((h) => host === h || host.endsWith(`.${h}`))

export type SocialLink =
  /** url is null for a Discord username, which has no public page, so it is shown as text */
  | { ok: true; url: string | null; label: string }
  | { ok: false; error: string }

/** a handle or a link as the player typed it, turned into a safe https link and a short label. Null when the box is empty */
export function socialLink(id: SocialId, raw: string): SocialLink | null {
  const net = NETWORKS.find((n) => n.id === id)!
  const t = raw.trim()
  if (!t) return null
  const scheme = /^[a-z][a-z0-9+.-]*:/i.test(t)
  let url: URL | null = null
  try {
    url = new URL(scheme ? t : `https://${t}`)
  } catch {
    url = null
  }
  const host = url?.hostname.toLowerCase().replace(/^(www|m|mobile)\./, '') ?? ''
  if (url && onHost(host, net.hosts)) {
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return { ok: false, error: 'Use a link that starts with https://.' }
    const path = url.pathname.replace(/\/+$/, '')
    if (!path) return { ok: false, error: `That is ${net.name}'s front page. Add your handle or the link to your page.` }
    let shown = path
    try {
      shown = decodeURIComponent(path)
    } catch {
      /* a broken escape, show the path as it is */
    }
    const label = `${host}${shown}`
    return { ok: true, url: `https://${url.hostname.toLowerCase()}${path}`, label: label.length > 40 ? `${label.slice(0, 39)}…` : label }
  }
  if (scheme || (url && onHost(host, ALL_HOSTS)) || t.includes('/')) return { ok: false, error: `That isn't a ${net.name} link. Type your handle or paste a link from ${net.hosts[0]}.` }
  const handle = t.replace(/^@/, '')
  if (!net.handle.test(handle)) return { ok: false, error: `"${t}" can't be a ${net.name} handle.` }
  return { ok: true, url: net.page ? net.page(handle) : null, label: id === 'discord' ? handle : `@${handle}` }
}

/** the best rating held now and the subject it is in, `level` when every subject has the same rating as at the start */
export function bestRating(s: Pick<State, 'elo'>) {
  const top = SKILLS.reduce((a, b) => (s.elo[b.id] > s.elo[a.id] ? b : a))
  return { rating: s.elo[top.id], skill: top, level: SKILLS.every((k) => s.elo[k.id] === s.elo[top.id]) }
}

/** the Share button sends the player's name, the dragon's name and stage, the best rating and the badge count, nothing else */
export function shareText(s: State) {
  const stage = stageFor(peak(s)).name
  const { rating, skill, level } = bestRating(s)
  const earned = badges(s).filter((b) => b.earned).length
  const a = /^[AEIOU]/.test(stage) ? 'an' : 'a'
  const dragon = s.dragonName ? `My dragon ${s.dragonName} is ${a} ${stage}` : `My dragon is ${a} ${stage}`
  const best = level ? `every subject is at ${rating}` : `my best rating is ${rating} in ${skill.name}`
  return `${s.name} on DRAKU. ${dragon}, ${best}, and I have ${earned} of ${badges(s).length} badges.`
}
