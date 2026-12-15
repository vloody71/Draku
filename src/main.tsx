import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './lib/install'
import App from './App'
import './styles/base.css'
import './styles/landing.css'
import './styles/app.css'
import './styles/path.css'
import './styles/pages.css'

// Pages are fetched when first opened. After a new deploy, a tab still running the old build asks for page files that
// are gone: reload once to pick up the new build. The ten-second guard stops a reload loop if the file is really missing.
window.addEventListener('vite:preloadError', (event) => {
  const KEY = 'draku:reloaded-at'
  if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 10_000) return
  sessionStorage.setItem(KEY, String(Date.now()))
  event.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
