import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { configDefaults, defineConfig } from 'vitest/config'
import { withPageTags } from './src/lib/pagehtml.ts'
import { PAGE_PATHS, pageMeta } from './src/lib/title.ts'

// the site's address in index.html's canonical and preview tags, no slash at the end. Vercel gives the production
// domain at build time, so preview deployments point there too
process.env.VITE_SITE_URL ||= `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || 'draku.vercel.app'}`

// shared links are read without running scripts, so every page gets its own copy of index.html with its own tags.
// Vercel serves these files before the catch-all rewrite to index.html
function pageHtml(): Plugin {
  let outDir = 'dist'
  return {
    name: 'draku-page-html',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const indexFile = resolve(outDir, 'index.html')
      if (!existsSync(indexFile)) return
      const html = readFileSync(indexFile, 'utf8')
      const site = process.env.VITE_SITE_URL!
      for (const path of PAGE_PATHS) {
        const out = withPageTags(html, pageMeta(path), site)
        if (path === '/') writeFileSync(indexFile, out)
        else {
          mkdirSync(resolve(outDir, `.${path}`), { recursive: true })
          writeFileSync(resolve(outDir, `.${path}`, 'index.html'), out)
        }
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), pageHtml()],
  test: {
    // skip session worktrees in .claude, or their copies of the tests run too
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
})
