import { useEffect, useState } from 'react'
import { Download, Smartphone } from 'lucide-react'
import { arrowNav } from '../lib/keys'

interface InstallPrompt extends Event {
  prompt: () => Promise<void>
}

const STEPS = {
  ios: ['Open DRAKU in Safari.', 'Tap the Share button (the square with an arrow).', 'Choose “Add to Home Screen”, then “Add”.'],
  android: ['Open DRAKU in Chrome.', 'Tap the ⋮ menu in the top right.', 'Choose “Add to Home screen” or “Install app”.'],
}

/** How to put DRAKU on a phone's home screen. Offers a one-tap install where the browser allows it. */
export default function InstallGuide() {
  const [os, setOs] = useState<'ios' | 'android'>(() => (/iphone|ipad|ipod/i.test(navigator.userAgent) ? 'ios' : 'android'))
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)

  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault()
      setPrompt(e as InstallPrompt)
    }
    window.addEventListener('beforeinstallprompt', on)
    return () => window.removeEventListener('beforeinstallprompt', on)
  }, [])

  return (
    <div className="card install">
      <div className="install__head">
        <Smartphone size={22} className="coral" />
        <h3>Put DRAKU on your phone</h3>
        <div className="seg" role="radiogroup" onKeyDown={arrowNav} aria-label="Phone type">
          <button role="radio" aria-checked={os === 'ios'} className={`seg__btn ${os === 'ios' ? 'is-on' : ''}`} onClick={() => setOs('ios')}>
            iPhone
          </button>
          <button role="radio" aria-checked={os === 'android'} className={`seg__btn ${os === 'android' ? 'is-on' : ''}`} onClick={() => setOs('android')}>
            Android
          </button>
        </div>
      </div>
      <ol className="install__steps" key={os}>
        {STEPS[os].map((t, i) => (
          <li key={t} style={{ animationDelay: `${i * 70}ms` }}>
            <span className="num">{i + 1}</span>
            {t}
          </li>
        ))}
      </ol>
      {prompt && (
        <button
          className="btn btn--coral btn--sm"
          onClick={() => {
            void prompt.prompt()
            setPrompt(null)
          }}
        >
          <Download size={16} /> Install now
        </button>
      )}
    </div>
  )
}
