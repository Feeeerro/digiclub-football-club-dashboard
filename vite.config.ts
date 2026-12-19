import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Le regole girano in Node, molto più rapido; solo le pagine hanno bisogno di un browser simulato.
export default defineConfig({
  base: './',
  plugins: [react()],
  test: {
    projects: [
      { extends: true, test: { name: 'regole', globals: true, environment: 'node', include: ['src/**/*.test.ts'] } },
      { extends: true, test: { name: 'pagine', globals: true, environment: 'jsdom', setupFiles: './src/test-setup.ts', include: ['src/**/*.test.tsx'] } },
    ],
  },
})
