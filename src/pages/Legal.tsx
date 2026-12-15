import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import SiteFooter from '../components/landing/SiteFooter'
import { LEGAL } from '../components/landing/legal'

const HACKATHON = 'https://ryzehacks.devpost.com/'

/** Privacy, terms, cookies and accessibility on one page. The footer links to each section by its id. */
export default function Legal() {
  const { hash } = useLocation()

  // React Router does not scroll to a #section by itself; this runs after the jump to the top on a new page
  useEffect(() => {
    if (!hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView()
  }, [hash])

  return (
    <div className="land legal">
      <header className="nav">
        <Link to="/" className="logo" aria-label="DRAKU home">
          DRAK<span>U</span>
        </Link>
        <Link to="/" className="nav__back">
          <ArrowLeft size={16} /> <span className="nav__long">Back to the home page</span>
          <span className="nav__short">Home</span>
        </Link>
        <Link to="/app" className="btn btn--coral btn--sm">
          Open the app <ArrowRight size={16} />
        </Link>
      </header>

      <main className="legal__main">
        <div className="legal__head">
          <p className="eyebrow">The small print</p>
          <h1>Privacy, terms, cookies and accessibility</h1>
          <p className="legal__lead">
            DRAKU keeps your progress in your own browser. There are no accounts, and nothing about you is sent to us. The details
            are below.
          </p>
          <nav className="legal__toc" aria-label="On this page">
            {LEGAL.map((l) => (
              <a key={l.id} href={`#${l.id}`}>
                {l.name}
              </a>
            ))}
          </nav>
        </div>

        <section id="privacy" className="legal__sec" aria-labelledby="privacy-h">
          <h2 id="privacy-h">Privacy</h2>
          <p>
            Your progress is saved in this browser’s <code>localStorage</code>: ratings, finished lessons, the mistakes waiting for
            review, saved mock reports and your dragon’s name and energy. It stays on this device. We never see it.
          </p>
          <p>
            There are no accounts, so we hold no name, email address or password. There are no analytics, no trackers and no ads.
          </p>
          <p>
            Alden, the mentor, is the one part that can send something. If this copy of DRAKU is connected to Alden’s tutor server,
            asking him for help sends one request with the question, the answer you gave, the checked answer and the worked steps.
            It carries no name, rating or history. Without a tutor server, his replies are put together in your browser and nothing
            is sent.
          </p>
          <p>
            The page font (Nunito) is loaded from Google Fonts, so your browser asks Google’s servers for it when the page opens.
            That request has nothing to do with your progress.
          </p>
          <p>
            To delete everything, use <b>Reset progress</b> on the Profile page, or clear this site’s data in your browser settings.
          </p>
        </section>

        <section id="terms" className="legal__sec" aria-labelledby="terms-h">
          <h2 id="terms-h">Terms</h2>
          <p>
            DRAKU is a free demo, made for the Ryze Hacks 2026 hackathon. It is provided as it is. It may have mistakes, it may
            change, and it may go offline. Nobody can promise it will raise your score in a real test.
          </p>
          <p>
            Every question is generated practice in a common test format. None of them are any employer’s, firm’s or test
            publisher’s questions, and DRAKU is not connected to any of them.
          </p>
          <p>
            The opponents in battles and on the ladder are bots, and percentiles come from a modelled curve, not from real players.
          </p>
        </section>

        <section id="cookies" className="legal__sec" aria-labelledby="cookies-h">
          <h2 id="cookies-h">Cookies</h2>
          <p>
            DRAKU sets no cookies. Your progress sits in <code>localStorage</code>, which works like a small notebook the browser
            keeps for this site on your device. Nothing in it is sent to a server, so there is no cookie banner to click through.
          </p>
        </section>

        <section id="accessibility" className="legal__sec" aria-labelledby="accessibility-h">
          <h2 id="accessibility-h">Accessibility</h2>
          <p>
            You can use all of DRAKU with a keyboard. Tab moves between controls, Enter or Space presses them, and the arrow keys
            move along rows of tabs. Focused controls get a visible outline.
          </p>
          <p>
            If your device is set to reduce motion, DRAKU follows it: the demos on the home page stop and show their finished
            pictures, and the animations elsewhere are switched off.
          </p>
          <p>
            Something hard to use, or missing a label? Tell us on the{' '}
            <a href={HACKATHON} target="_blank" rel="noreferrer" className="legal__link">
              Ryze Hacks 2026 hackathon page
            </a>
            .
          </p>
        </section>
      </main>

      <SiteFooter home={false} />
    </div>
  )
}
