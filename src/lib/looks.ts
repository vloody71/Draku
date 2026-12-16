/**
 * Alden's skins and the app's colour themes. Each one is unlocked by something done in training, so they work as
 * achievements you can wear: a rating reached, a streak kept, lessons passed or gold stars won.
 */
import { starsOf } from './course'
import type { State } from './store'

export type SkinId = 'hood' | 'ember' | 'frost' | 'moss' | 'gold' | 'void'
export type ThemeId = 'wine' | 'ocean' | 'forest' | 'amber' | 'violet' | 'midnight'

export interface Look {
  skin: SkinId
  theme: ThemeId
}
export const DEFAULT_LOOK: Look = { skin: 'hood', theme: 'wine' }

/** what unlocks something: a count that has to reach `at` */
export type Need = { kind: 'free' } | { kind: 'streak' | 'rating' | 'lessons' | 'gold' | 'stars' | 'wins'; at: number }

export interface Skin {
  id: SkinId
  name: string
  /** hood, face and eye colours */
  cloak: string
  face: string
  eyes: string
  crown?: boolean
  need: Need
}

export interface Theme {
  id: ThemeId
  name: string
  /** the two colours shown on its swatch */
  swatch: [string, string]
  need: Need
}

export const SKINS: Skin[] = [
  { id: 'hood', name: 'Classic', cloak: 'var(--wine)', face: 'var(--bg)', eyes: 'var(--coral)', need: { kind: 'free' } },
  { id: 'ember', name: 'Ember', cloak: '#c2410c', face: '#1c1210', eyes: '#fde68a', need: { kind: 'streak', at: 3 } },
  { id: 'frost', name: 'Frost', cloak: '#3b6fd8', face: '#0e1626', eyes: '#bae6fd', need: { kind: 'lessons', at: 10 } },
  { id: 'moss', name: 'Moss', cloak: '#3f7d4e', face: '#0f1a12', eyes: '#d9f99d', need: { kind: 'gold', at: 3 } },
  { id: 'gold', name: 'Gold', cloak: '#c99a2e', face: '#1d1608', eyes: '#fff3c4', crown: true, need: { kind: 'rating', at: 1200 } },
  { id: 'void', name: 'Void', cloak: '#2d2838', face: '#07060a', eyes: '#c4b5fd', need: { kind: 'streak', at: 30 } },
]

export const THEMES: Theme[] = [
  { id: 'wine', name: 'Wine', swatch: ['#8f1535', '#de7c66'], need: { kind: 'free' } },
  { id: 'forest', name: 'Forest', swatch: ['#23693b', '#9bd46a'], need: { kind: 'rating', at: 1000 } },
  { id: 'ocean', name: 'Ocean', swatch: ['#1b5f86', '#4fc1c6'], need: { kind: 'streak', at: 7 } },
  { id: 'amber', name: 'Amber', swatch: ['#9a5a12', '#f4c26b'], need: { kind: 'wins', at: 5 } },
  { id: 'violet', name: 'Violet', swatch: ['#5b36a8', '#e59ad6'], need: { kind: 'stars', at: 30 } },
  { id: 'midnight', name: 'Midnight', swatch: ['#33476f', '#8fd3ff'], need: { kind: 'rating', at: 1400 } },
]

/** the counts unlocks are measured against */
export function tally(s: Pick<State, 'bestStreak' | 'peak' | 'lessons' | 'wins'>) {
  const stats = Object.entries(s.lessons)
  return {
    streak: s.bestStreak,
    rating: s.peak,
    lessons: stats.filter(([, st]) => starsOf(st) > 0).length,
    gold: stats.filter(([, st]) => starsOf(st) === 3).length,
    stars: stats.reduce((n, [, st]) => n + starsOf(st), 0),
    wins: s.wins,
  }
}
export type Tally = ReturnType<typeof tally>

/** how far along an unlock is, as [have, need], with need 0 for free ones */
export function progressOf(need: Need, t: Tally): [number, number] {
  if (need.kind === 'free') return [0, 0]
  return [Math.min(t[need.kind], need.at), need.at]
}

export const unlocked = (need: Need, t: Tally) => need.kind === 'free' || t[need.kind] >= need.at

/** what to do to unlock it, in a few words */
export function needText(need: Need): string {
  switch (need.kind) {
    case 'free':
      return 'Yours from the start'
    case 'streak':
      return `Keep a ${need.at}-day streak`
    case 'rating':
      return `Reach ${need.at} in any subject`
    case 'lessons':
      return `Pass ${need.at} lessons`
    case 'gold':
      return `Win ${need.at} bonus rounds`
    case 'stars':
      return `Earn ${need.at} stars`
    case 'wins':
      return `Win ${need.at} battles`
  }
}

/** the look to show: the one chosen, or the default for any part no longer unlocked (a save from elsewhere, say) */
export function lookIn(s: Pick<State, 'bestStreak' | 'peak' | 'lessons' | 'wins'> & { look?: Partial<Look> }): Look {
  const t = tally(s)
  const skin = SKINS.find((k) => k.id === s.look?.skin)
  const theme = THEMES.find((k) => k.id === s.look?.theme)
  return {
    skin: skin && unlocked(skin.need, t) ? skin.id : DEFAULT_LOOK.skin,
    theme: theme && unlocked(theme.need, t) ? theme.id : DEFAULT_LOOK.theme,
  }
}

export const skinOf = (id: SkinId) => SKINS.find((k) => k.id === id) ?? SKINS[0]
