import { defineConfig } from '@playwright/test';

export default defineConfig({
  projects: [
    {
      name: 'e2e',
      testDir: './tests/e2e',
      testMatch: '**/*.spec.ts', // Playwright only
      use: { browserName: 'chromium' },
    },
  ],
});
