// vitest.config.ts
// https://starterpick.com/guides/testing-setup-boilerplate-vitest-playwright-2026
// https://starterpick.com/guides/typescript-config-boilerplate-best-practices-2026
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
