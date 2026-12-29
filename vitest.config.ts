import { defineConfig } from 'vitest/config'

// Unit tests run in a jsdom environment with globals (describe/it/expect) enabled.
export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
  },
})
