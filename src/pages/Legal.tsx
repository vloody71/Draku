import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import SiteFooter from '../components/landing/SiteFooter'
import { LEGAL } from '../components/landing/legal'

const HACKATHON = 'https://ryzehacks.devpost.com/'

/** privacy, terms, cookies and accessibility on one page, the footer links to each section by its id */
export default function Legal() {
  const { hash } = useLocation()

  // React Router doesn't scroll to a #section by itself, this runs after the jump to the top on a new page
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
            You can play without an account, and then your progress stays in your own browser. If you sign in with Google, a copy is kept with your account so
            it follows you to other devices. The details are below.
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
          <h3>Playing as a guest</h3>
          <p>
            Your progress is saved in this browser’s <code>localStorage</code>: ratings, finished lessons and stars, the mistakes waiting for review, saved mock
            reports, your dragon’s name, the skin and theme you picked, and your sign-up answers. Those answers are where you are in your studies (school,
            undergraduate and so on), your year and what you study. They only choose where you start. It all stays on this device, and we never see it.
          </p>

          <h3>Signing in with Google</h3>
          <p>
            Signing in is up to you. If you do, Google tells DRAKU your name, email address and profile picture. We keep those with a copy of your progress (the
            same things listed above) in a database run by Neon in London, through our host Vercel. We use them to sign you in, to give you your progress back
            on any device you sign in on and, only if you join it, to put your ratings on the ladder. We don’t sell them, use them for ads or send you emails.
          </p>
          <p>
            Each sign-in also keeps a session record: when it started, and the IP address and type of browser it came from. That lets a session end on time and
            helps spot misuse. We hold all of this because you asked for an account, and only for as long as you keep it. Accounts are for people aged 13 and
            over.
          </p>
          <p>
            <b>Delete my account</b> on the Profile page removes your account, your sign-in sessions and the progress saved on it straight away. Signing out
            keeps the account and leaves your progress in that browser.
          </p>

          <h3>The ladder</h3>
          <p>
            The ladder on the Ranks page is public, so anyone can read it without an account. You are only on it if you press <b>Join the ladder</b>. It shows
            the name you picked for it, your ratings and the dragon that goes with your best one. It never shows your Google name, email address or picture. Use
            a nickname, not your full name.
          </p>
          <p>
            <b>Leave the ladder</b> on the same page takes your name and ratings off straight away, and so does deleting your account. We may remove a name that
            is offensive or pretends to be someone else.
          </p>

          <h3>Everything else</h3>
          <p>DRAKU has no analytics, trackers or ads.</p>
          <p>
            Alden, the mentor, is the one part that can send something else. If this copy of DRAKU is connected to Alden’s tutor server, asking him for help
            sends one request with the question, the answer you gave, the checked answer and the worked steps. It carries no name, account, rating or history.
            Without a tutor server, his replies are put together in your browser and nothing is sent.
          </p>
          <p>
            The page font (Nunito) is loaded from Google Fonts, so your browser asks Google’s servers for it when the page opens. That request has nothing to do
            with your progress.
          </p>
          <p>
            To delete everything in this browser, use <b>Reset progress</b> on the Profile page, or clear this site’s data in your browser settings.
          </p>
        </section>

        <section id="terms" className="legal__sec" aria-labelledby="terms-h">
          <h2 id="terms-h">Terms</h2>
          <p>
            DRAKU is a free demo, made for the Ryze Hacks 2026 hackathon. It is provided as it is. It may have mistakes, it may change, and it may go offline.
            Nobody can promise it will raise your score in a real test.
          </p>
          <p>
            Every question is generated practice in a common test format. None of them are any employer’s, firm’s or test publisher’s questions, and DRAKU is
            not connected to any of them.
          </p>
          <p>
            The opponents in battles are bots, and percentiles come from a modelled curve, not from real players. On the ladder, real players hold the places
            and any bots are labelled. Ratings come from practice played in each player’s own browser, so the ladder is for fun and proves nothing about anyone.
          </p>
        </section>

        <section id="cookies" className="legal__sec" aria-labelledby="cookies-h">
          <h2 id="cookies-h">Cookies</h2>
          <p>
            Your progress sits in <code>localStorage</code>, which works like a small notebook the browser keeps for this site on your device. As a guest, DRAKU
            sets no cookies at all.
          </p>
          <p>
            If you sign in, DRAKU sets a cookie that keeps you signed in, plus short-lived ones while Google sign-in runs. They are needed for signing in to
            work and are never used for tracking or ads, which is why there is no cookie banner to click through.
          </p>
        </section>

        <section id="accessibility" className="legal__sec" aria-labelledby="accessibility-h">
          <h2 id="accessibility-h">Accessibility</h2>
          <p>
            You can use all of DRAKU with a keyboard. Tab moves between controls, Enter or Space presses them, and the arrow keys move along rows of tabs.
            Focused controls get a visible outline.
          </p>
          <p>
            If your device is set to reduce motion, the demos on the home page stop and show their finished pictures, and the animations elsewhere are switched
            off.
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
