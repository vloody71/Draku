import { configDefaults } from 'vitest/config'
import { describe, expect, it } from 'vitest'
import config from './vite.config.ts'

type NamedPlugin = { name?: string; apply?: unknown }

const plugins = ((config.plugins ?? []) as unknown[]).flat(Infinity).filter(Boolean) as NamedPlugin[]

describe('vite.config', () => {
  it('registers the react plugin and the page html plugin', () => {
    const names = plugins.map((p) => p.name ?? '')
    expect(names.some((n) => n.includes('react'))).toBe(true)
    expect(names).toContain('draku-page-html')
  })

  it('runs the page html plugin only during builds', () => {
    const page = plugins.find((p) => p.name === 'draku-page-html')
    expect(page?.apply).toBe('build')
  })

  it('keeps the vitest defaults and skips session worktrees', () => {
    const exclude = config.test?.exclude ?? []
    for (const pattern of configDefaults.exclude) expect(exclude).toContain(pattern)
    expect(exclude).toContain('.claude/**')
  })

  it('sets the site address for the page tags', () => {
    expect(process.env.VITE_SITE_URL).toMatch(/^https:\/\/[^/]+$/)
  })
})
