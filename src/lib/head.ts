import { pageUrl } from './pagehtml'
import { pageMeta } from './title'

function setContent(selector: string, value: string) {
  document.head.querySelector(selector)?.setAttribute('content', value)
}

/** points the tab title, description, canonical address and share tags at the page for an address */
export function applyPageMeta(pathname: string) {
  const meta = pageMeta(pathname)
  const canonical = document.head.querySelector('link[rel="canonical"]')
  // the site's address is already in the canonical link that index.html was built with
  const site = new URL(canonical?.getAttribute('href') ?? window.location.origin).origin
  const url = pageUrl(site, meta.path)
  document.title = meta.title
  canonical?.setAttribute('href', url)
  setContent('meta[name="description"]', meta.description)
  setContent('meta[property="og:url"]', url)
  setContent('meta[property="og:title"]', meta.shareTitle)
  setContent('meta[property="og:description"]', meta.shareDescription)
}
