import { defineConfig } from 'vite';
import path from 'path';
export default defineConfig({
  resolve: {
    alias: {
      '@state': path.resolve(import.meta.dirname, './src/frontend/state'),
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
      '@core': path.resolve(import.meta.dirname, './src/core'),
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
