// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    tsconfigPaths: true, // read all path shortener
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['**/*.test.ts'], // Vitest only
    exclude: ['**/node_modules/**', '**/tests/e2e/**'],
  },
});
