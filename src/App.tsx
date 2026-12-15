import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AppShell from './pages/AppShell'
import Battle from './pages/Battle'
import DailyPage from './pages/DailyPage'
import Home from './pages/Home'
import Landing from './pages/Landing'
import Legal from './pages/Legal'
import LogicPage from './pages/LogicPage'
import MathPage from './pages/MathPage'
import MemoryPage from './pages/MemoryPage'
import PatternsPage from './pages/PatternsPage'
import ProbabilityPage from './pages/ProbabilityPage'
import PrepPage from './pages/PrepPage'
import Profile from './pages/Profile'
import Review from './pages/Review'
import Ranks from './pages/Ranks'
import Stats from './pages/Stats'
import TricksPage from './pages/TricksPage'
import { useScrollTop } from './lib/scroll'

export default function App() {
  const { pathname } = useLocation()

  // a new page always opens at its top, even when the link was pressed far down the old one
  useScrollTop(pathname)

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/legal" element={<Legal />} />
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
  )
}
