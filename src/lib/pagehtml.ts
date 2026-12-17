import type { PageMeta } from './title.ts'

function escapeAttr(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

/** the full address of a page: the site's address without a slash at the end, then the page's path */
export function pageUrl(site: string, path: string): string {
  return path === '/' ? `${site}/` : `${site}${path}`
}

/** index.html with the title, description, canonical and share tags of one page, for crawlers that do not run scripts */
export function withPageTags(html: string, meta: PageMeta, site: string): string {
  const url = escapeAttr(pageUrl(site, meta.path))
  let out = html
  const set = (pattern: RegExp, tag: string) => {
    out = out.replace(pattern, () => tag)
  }
  set(/<title>[^<]*<\/title>/, `<title>${escapeAttr(meta.title)}</title>`)
  set(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeAttr(meta.description)}" />`)
  set(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`)
  set(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`)
  set(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escapeAttr(meta.shareTitle)}" />`)
  set(
    /<meta property="og:description" content="[^"]*" \/>/,
    `<meta property="og:description" content="${escapeAttr(meta.shareDescription)}" />`,
  )
  return out
}
