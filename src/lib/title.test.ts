import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'
import { withPageTags } from './pagehtml'
import { pageMeta, pageTitle, SITE_TITLE } from './title'

const SITE = 'https://draku.example'
const HTML = indexHtml.replaceAll('%VITE_SITE_URL%', SITE)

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

describe('page share tags', () => {
  it('gives every route its own description, share title and address', () => {
    const metas = ROUTES.map(pageMeta)
    for (const key of ['description', 'shareTitle', 'path'] as const) expect(new Set(metas.map((m) => m[key])).size, key).toBe(ROUTES.length)
  })

  it('shares /app/math as the maths page, not the home page', () => {
    const meta = pageMeta('/app/math/')
    expect(meta.shareTitle).toBe('Quick maths | DRAKU')
    expect(meta.path).toBe('/app/math')
    expect(pageMeta('/app/daily/logic').path).toBe('/app/daily')
  })

  it('writes a page into index.html', () => {
    for (const path of ['/legal', '/app/math', '/app/battle']) {
      const meta = pageMeta(path)
      const out = withPageTags(HTML, meta, SITE)
      expect(out, path).toContain(`<link rel="canonical" href="${SITE}${path}" />`)
      expect(out, path).toContain(`<meta property="og:url" content="${SITE}${path}" />`)
      expect(out, path).toContain(`<meta property="og:title" content="${meta.shareTitle}" />`)
      expect(out, path).toContain(`<meta property="og:description" content="${meta.shareDescription}" />`)
      expect(out, path).toContain(`<meta name="description" content="${meta.description}" />`)
      expect(out, path).toContain(`<title>${meta.title}</title>`)
    }
  })

  it('leaves the landing page as index.html has it', () => {
    const squash = (text: string) => text.replace(/\s+/g, ' ')
    expect(squash(withPageTags(HTML, pageMeta('/'), SITE))).toBe(squash(HTML))
  })
})
