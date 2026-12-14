import { describe, expect, it } from 'vitest'
import { hydrate } from '../../lib/store'
import { bestRating, shareText, socialLink } from './social'

describe('social links', () => {
  it('builds a profile link from a handle, with or without the @', () => {
    expect(socialLink('instagram', '@maks.trains')).toEqual({ ok: true, url: 'https://www.instagram.com/maks.trains/', label: '@maks.trains' })
    expect(socialLink('tiktok', 'maks_t')).toEqual({ ok: true, url: 'https://www.tiktok.com/@maks_t', label: '@maks_t' })
    expect(socialLink('x', 'maks')).toMatchObject({ url: 'https://x.com/maks' })
    expect(socialLink('youtube', '@MaksTrains')).toMatchObject({ url: 'https://www.youtube.com/@MaksTrains' })
    expect(socialLink('linkedin', 'maks-g')).toMatchObject({ url: 'https://www.linkedin.com/in/maks-g' })
    expect(socialLink('github', 'octocat')).toMatchObject({ url: 'https://github.com/octocat' })
  })

  it('keeps a link on the network, on https, without its query or trailing slash', () => {
    expect(socialLink('x', 'twitter.com/someone?s=21')).toEqual({ ok: true, url: 'https://twitter.com/someone', label: 'twitter.com/someone' })
    expect(socialLink('x', 'http://x.com/someone')).toMatchObject({ url: 'https://x.com/someone' })
    expect(socialLink('github', 'https://github.com/octocat?tab=repositories')).toMatchObject({ url: 'https://github.com/octocat' })
    expect(socialLink('linkedin', 'linkedin.com/in/maks-g/')).toMatchObject({ url: 'https://linkedin.com/in/maks-g' })
    expect(socialLink('youtube', 'https://m.youtube.com/@chan')).toMatchObject({ url: 'https://m.youtube.com/@chan', label: 'youtube.com/@chan' })
    expect(socialLink('discord', 'https://discord.gg/abc123')).toMatchObject({ url: 'https://discord.gg/abc123' })
  })

  it('shows a Discord username as text, since it has no public page', () => {
    expect(socialLink('discord', 'maks.d')).toEqual({ ok: true, url: null, label: 'maks.d' })
  })

  it('refuses anything that is not a handle or a link on that network', () => {
    for (const [id, raw] of [
      ['linkedin', 'https://evil.example/in/maks'],
      ['instagram', 'instagram.com.evil.example/maks'],
      ['instagram', 'https://evilinstagram.com/maks'],
      ['x', 'instagram.com/maks'],
      ['github', 'javascript:alert(1)'],
      ['github', 'octo cat'],
      ['github', 'ftp://github.com/octocat'],
      ['instagram', 'https://instagram.com/'],
      ['tiktok', 'a"><script>'],
      ['x', 'way_too_long_for_x_handles'],
    ] as const) {
      expect(socialLink(id, raw), `${id}: ${raw}`).toMatchObject({ ok: false })
    }
  })

  it('treats an empty box as no link', () => {
    expect(socialLink('github', '   ')).toBeNull()
  })
})

describe('share text', () => {
  it('names the player, the dragon stage, the best rating and the badges, and nothing else', () => {
    const s = hydrate(null)
    expect(shareText(s)).toBe('You on DRAKU. My dragon is an Egg, every subject is at 800, and I have 0 of 12 badges.')
    const more = { ...s, name: 'Maks', dragonName: 'Ember', elo: { ...s.elo, logic: 1120 }, peak: 1120, profile: { ...s.profile, bio: 'secret plans' } }
    expect(bestRating(more)).toMatchObject({ rating: 1120, skill: { id: 'logic' } })
    const text = shareText(more)
    expect(text).toBe('Maks on DRAKU. My dragon Ember is a Drake, my best rating is 1120 in Logic, and I have 2 of 12 badges.')
    expect(text).not.toContain('secret')
  })
})
