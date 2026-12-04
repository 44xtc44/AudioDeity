// utils.test.ts
// https://starterpick.com/guides/testing-setup-boilerplate-vitest-playwright-2026

/**
 * Make sure that:
 *   playwright runs .spec.ts - playwright.config.ts
 *   vitest runs .test.ts
 * else runner collision
 * — Playwright's describe is being picked up instead of Vitest's.
 */
import { describe, it, expect } from 'vitest';
import { formatDate } from '@utils/formatter.ts';

describe('sanityzer formatDate', () => {
  it('formats ISO string to readable date', () => {
    expect(formatDate('2024-01-15')).toBe('Mon Jan 15 2024');
  });
});
