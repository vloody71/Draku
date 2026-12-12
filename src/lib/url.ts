/** Keeps the address in step with what is on screen, so a reload or a shared link opens the same course and tab. */
export function setQuery(patch: Record<string, string | null>) {
  const url = new URL(window.location.href)
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) url.searchParams.delete(k)
    else url.searchParams.set(k, v)
  }
  window.history.replaceState(window.history.state, '', url)
}

const TABS = ['path', 'methods', 'train', 'records'] as const
export type PageTab = (typeof TABS)[number]

/** The tab named in the address, or the path. */
export function tabFromUrl(): PageTab {
  const t = new URLSearchParams(window.location.search).get('tab')
  return TABS.find((x) => x === t) ?? 'path'
}

/** After a course switch the old switcher is gone from the page: put keyboard focus on the new one's chosen button. */
export function focusChosen(selector: string) {
  document.querySelector<HTMLElement>(`${selector} [aria-checked="true"]`)?.focus()
}
