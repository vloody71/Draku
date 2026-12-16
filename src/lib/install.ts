/**
 * Chrome announces "this page can be installed" once per page load, on whichever screen happens to be open.
 * It is caught here at start-up and kept, so the install card can offer it whenever it is shown.
 */
export interface InstallPrompt extends Event {
  prompt: () => Promise<void>
}

let saved: InstallPrompt | null = null
const subs = new Set<() => void>()
const tell = () => subs.forEach((f) => f())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    saved = e as InstallPrompt
    tell()
  })
  window.addEventListener('appinstalled', () => {
    saved = null
    tell()
  })
}

export const installPrompt = {
  get: () => saved,
  subscribe(f: () => void) {
    subs.add(f)
    return () => subs.delete(f)
  },
  /** shows the browser's install dialog, a prompt can only be used once */
  use() {
    void saved?.prompt()
    saved = null
    tell()
  },
}
