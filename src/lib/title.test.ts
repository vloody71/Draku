import { describe, expect, it } from 'vitest'
import { pageTitle, SITE_TITLE } from './title'

const ROUTES = [
  '/',
  '/legal',
  '/app',
  '/app/math',
  '/app/tricks',
  '/app/probability',
  '/app/logic',
  '/app/patterns',
  '/app/memory',
  '/app/battle',
  '/app/daily',
  '/app/prep',
  '/app/ranks',
  '/app/stats',
  '/app/review',
  '/app/profile',
]

describe('page titles', () => {
  it('gives every route its own title', () => {
    expect(new Set(ROUTES.map(pageTitle)).size).toBe(ROUTES.length)
  })

  it('reads a path the way the routes do', () => {
    expect(pageTitle('/app/math/')).toBe(pageTitle('/app/math'))
    expect(pageTitle('/Legal')).toBe(pageTitle('/legal'))
    expect(pageTitle('/app/daily/logic')).toBe(pageTitle('/app/daily'))
  })

  it('uses the landing title for unknown paths', () => {
    for (const path of ['/nope', '/app/nope', '/app/math/extra', '/app/daily/a/b']) expect(pageTitle(path), path).toBe(SITE_TITLE)
  })
})
