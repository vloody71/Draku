import { useLayoutEffect } from 'react'

/** Jump to the top of the page at once. The page's smooth scrolling is for anchor links, not for opening a new view. */
export function toTop(): void {
  // newer browsers return a promise from scrollTo; nothing may be returned, or an effect would treat it as its cleanup
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}

/**
 * Jump to the top whenever `key` changes: a lesson opening, a test starting, a result appearing.
 * These change the view without changing the address, so the route-level jump does not catch them.
 */
export function useScrollTop(key: unknown) {
  useLayoutEffect(() => {
    toTop()
  }, [key])
}
