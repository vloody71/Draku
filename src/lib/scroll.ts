import { useLayoutEffect } from 'react'

/** jump to the top of the page at once, opening a new view skips the smooth scrolling meant for anchor links */
export function toTop(): void {
  // newer browsers return a promise from scrollTo, so return nothing or an effect would treat it as its cleanup
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
}

/**
 * Jump to the top whenever `key` changes. Lessons opening, tests starting and results appearing change the
 * view without changing the address, so the route-level jump does not catch them.
 */
export function useScrollTop(key: unknown) {
  useLayoutEffect(() => {
    toTop()
  }, [key])
}
