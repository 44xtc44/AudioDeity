import { defineConfig } from 'vitest/config'; // get defineConfig 'test' working
import path from 'path';
export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom', // Use 'node' for pure backend/unit logic
    setupFiles: './vitest.setup.ts', // Optional: for custom matchers like @testing-library/jest-dom
    coverage: {
      provider: 'v8', // or 'istanbul'
      reporter: ['text', 'lcov'],
    },
  },
  resolve: {
    alias: {
      '@state': path.resolve(import.meta.dirname, './src/frontend/state'),
      '@core': path.resolve(import.meta.dirname, './src/frontend/core'),
      '@layout': path.resolve(import.meta.dirname, './src/frontend/layout'),
      '@controls': path.resolve(
        import.meta.dirname,
        './src/frontend/layout/app_controls',
      ),
      '@header': path.resolve(
        import.meta.dirname,
        './src/frontend/layout/container/app_header',
      ),
      '@playlist': path.resolve(
        import.meta.dirname,
        './src/frontend/layout/container/app_playlist',
      ),
      '@bottomSheet': path.resolve(
        import.meta.dirname,
        './src/frontend/layout/container/bottom-sheet',
      ),
      '@tsTypes': path.resolve(
        import.meta.dirname,
        './src/frontend/layout/container/types',
      ),
      '@utils': path.resolve(
        import.meta.dirname,
        './src/frontend/layout/container/utils',
      ),
    },
  },
});
