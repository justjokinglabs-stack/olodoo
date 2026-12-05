import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Agent worktrees live under .claude/worktrees; their copies must not run here.
  // e2e/ holds Playwright specs (`pnpm test:e2e`), which need a running server.
  test: { exclude: [...configDefaults.exclude, '.claude/**', 'e2e/**'] },
})
