import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  reporter: [
    ['list'],
    ['allure-playwright', { resultsDir: 'test-results/allure' }],
  ],
  use: {
    browserName: 'chromium',
    baseURL: process.env.BASE_URL || 'https://uitestingplayground.com',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
});
