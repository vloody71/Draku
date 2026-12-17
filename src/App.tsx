import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import PageError from './components/PageError'
import PageWait from './components/PageWait'
import Landing from './pages/Landing'
import { useScrollTop } from './lib/scroll'
import { applyPageMeta } from './lib/head'

/*
 * the landing page is part of the first download
 * every other page is fetched the first time it's opened, so someone arriving at / doesn't wait for the whole app
 * the shell and Home, where "Start training" leads, are fetched in the background once the landing page is idle
 */
const shell = () => import('./pages/AppShell')
const home = () => import('./pages/Home')
const AppShell = lazy(shell)
const Home = lazy(home)
const Legal = lazy(() => import('./pages/Legal'))
const MathPage = lazy(() => import('./pages/MathPage'))
const TricksPage = lazy(() => import('./pages/TricksPage'))
const ProbabilityPage = lazy(() => import('./pages/ProbabilityPage'))
const LogicPage = lazy(() => import('./pages/LogicPage'))
const PatternsPage = lazy(() => import('./pages/PatternsPage'))
const MemoryPage = lazy(() => import('./pages/MemoryPage'))
const Battle = lazy(() => import('./pages/Battle'))
const DailyPage = lazy(() => import('./pages/DailyPage'))
const PrepPage = lazy(() => import('./pages/PrepPage'))
const Ranks = lazy(() => import('./pages/Ranks'))
const Stats = lazy(() => import('./pages/Stats'))
const Review = lazy(() => import('./pages/Review'))
const Profile = lazy(() => import('./pages/Profile'))
const Welcome = lazy(() => import('./pages/Welcome'))

/** fetch the shell and Home once the landing page is idle so "Start training" opens at once */
function useWarmApp(onLanding: boolean) {
  useEffect(() => {
    if (!onLanding) return
    const warm = () => void Promise.all([shell(), home()]).catch(() => {})
    // older Safari has no requestIdleCallback
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(warm, { timeout: 4000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(warm, 2000)
    return () => window.clearTimeout(id)
  }, [onLanding])
}

export default function App() {
  const { pathname } = useLocation()

  // a new page always opens at the top, even when the link was far down the old one
  useScrollTop(pathname)
  useWarmApp(pathname === '/')
  // names the page in tabs, history and screen readers, and gives it its own description, canonical and share tags
  useEffect(() => {
    applyPageMeta(pathname)
  }, [pathname])

  return (
    <PageError path={pathname}>
      <Suspense fallback={<PageWait />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/legal" element={<Legal />} />
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/app" element={<AppShell />}>
            <Route index element={<Home />} />
            <Route path="math" element={<MathPage />} />
            <Route path="tricks" element={<TricksPage />} />
            <Route path="probability" element={<ProbabilityPage />} />
            <Route path="logic" element={<LogicPage />} />
            <Route path="patterns" element={<PatternsPage />} />
            <Route path="memory" element={<MemoryPage />} />
            <Route path="battle" element={<Battle />} />
            <Route path="daily" element={<DailyPage />} />
            <Route path="daily/:part" element={<DailyPage />} />
            <Route path="prep" element={<PrepPage />} />
            <Route path="ranks" element={<Ranks />} />
            <Route path="stats" element={<Stats />} />
            <Route path="review" element={<Review />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </PageError>
  )
}
