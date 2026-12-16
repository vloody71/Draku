import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // skip session worktrees in .claude, or their copies of the tests run too
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
})
