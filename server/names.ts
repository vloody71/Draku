/** Names on the ladder are public and players can be 13, so every one is checked here before it is kept. */
import { LADDER } from '../src/lib/dragon.js'
import { NAME_MAX, NAME_MIN } from '../src/lib/ladder-format.js'

/** letters and digits of any alphabet, with spaces, - _ and ' between them. No @ . or /, so no emails or links */
const SHAPE = /^[\p{L}\p{N}](?:[\p{L}\p{M}\p{N} _'-]*[\p{L}\p{M}\p{N}])?$/u

/** names that would pass for the app itself or for one of its bots */
const TAKEN = new Set([
  'you',
  'guest',
  'bot',
  'draku',
  'alden',
  'admin',
  'administrator',
  'moderator',
  'mod',
  'staff',
  'support',
  ...LADDER.map((b) => b.name.toLowerCase()),
])

/** refused anywhere in a name */
const NEVER = ['fuck', 'nigg', 'faggot', 'hitler']
/** refused only as a whole word, since each also sits inside harmless names and places */
const WORDS = new Set([
  'shit',
  'cunt',
  'bitch',
  'slut',
  'whore',
  'dick',
  'cock',
  'penis',
  'vagina',
  'wank',
  'wanker',
  'twat',
  'rape',
  'rapist',
  'nazi',
  'porn',
  'fag',
  'retard',
  'kkk',
])

const LOOKALIKE: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't' }
const plain = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[013457]/g, (d) => LOOKALIKE[d])

/** the name as it will be shown, or null when it can't be used. A short list catches the obvious, not everything */
export function ladderName(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 200) return null
  const name = raw.normalize('NFKC').replace(/\s+/g, ' ').trim()
  const length = [...name].length
  if (length < NAME_MIN || length > NAME_MAX || !SHAPE.test(name)) return null
  const words = plain(name).split(/[^\p{L}\p{N}]+/u)
  const joined = words.join('')
  if (TAKEN.has(name.toLowerCase()) || TAKEN.has(joined)) return null
  if (NEVER.some((w) => joined.includes(w)) || WORDS.has(joined) || words.some((w) => WORDS.has(w))) return null
  return name
}
