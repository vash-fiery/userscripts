import { defineConfig, devices } from '@playwright/test';

// Userscript tests run in WebKit, Safari's engine, emulating an iPhone.
export default defineConfig({
  testDir: 'tests/userscripts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: { trace: 'off', screenshot: 'only-on-failure' },
  projects: [{ name: 'iPhone Safari', use: { ...devices['iPhone 15'] } }],
});
