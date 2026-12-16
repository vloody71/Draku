import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// the site's address in index.html's canonical and preview tags, no slash at the end. Vercel gives the production
// domain at build time, so preview deployments point there too
process.env.VITE_SITE_URL ||= `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'draku.vercel.app'}`

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // skip session worktrees in .claude, or their copies of the tests run too
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
})
