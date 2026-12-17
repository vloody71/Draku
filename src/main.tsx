import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './lib/install'
import App from './App'
import AppError from './components/AppError'
import './styles/base.css'
import './styles/landing.css'
import './styles/app.css'
import './styles/path.css'
import './styles/pages.css'

// pages are fetched when first opened, so after a deploy a tab still on the old build asks for page files that are gone
// reload once to pick up the new build
// the ten-second guard stops a reload loop if the file really is missing
window.addEventListener('vite:preloadError', (event) => {
  const KEY = 'draku:reloaded-at'
  if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 10_000) return
  sessionStorage.setItem(KEY, String(Date.now()))
  event.preventDefault()
  window.location.reload()
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppError>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AppError>
  </StrictMode>,
)
