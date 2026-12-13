import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  retries: 0,
  timeout: 30_000,
  use: {
    baseURL: process.env.PIZZA_API_URL ?? 'http://127.0.0.1:8080',
    extraHTTPHeaders: { Accept: 'application/json' },
  },
  reporter: [
    ['list'],
    ['allure-playwright', {
      resultsDir: 'test-results/allure',
      detail: false,
      environmentInfo: { 'Node.js': process.version, Platform: process.platform },
    }],
  ],
});
