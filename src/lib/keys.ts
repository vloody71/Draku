import type { KeyboardEvent } from 'react'

/**
 * Arrow-key movement for a row of buttons marked up as tabs or radio buttons: Left/Right (and Up/Down)
 * move to the neighbouring button and choose it, Home and End jump to the ends. Put it on the container.
 */
export function arrowNav(e: KeyboardEvent<HTMLElement>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (step === undefined && e.key !== 'Home' && e.key !== 'End') return
  const items = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="tab"], [role="radio"]')].filter((b) => !b.hasAttribute('disabled'))
  const at = items.indexOf(document.activeElement as HTMLElement)
  if (at < 0 || items.length < 2) return
  e.preventDefault()
  const next = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : (at + step! + items.length) % items.length
  items[next].focus()
  items[next].click()
}
