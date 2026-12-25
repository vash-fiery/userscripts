import { defineConfig, devices } from '@playwright/test';

// Userscript tests run in WebKit, Safari's engine, emulating an iPhone.
export default defineConfig({
  testDir: 'tests/userscripts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Playwright's default is half the cores.
  workers: process.env.CI ? '100%' : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    trace: 'off',
    screenshot: 'only-on-failure',
    launchOptions: {
      // Machines without a GPU draw WebKit's GPU painting on the CPU, which is
      // slow until its shaders are cached. In CI, where they never are, that
      // held up the first tap for up to 15 seconds and WebKit often didn't
      // quit, which Playwright waits 30 seconds for.
      env: { ...process.env, WEBKIT_SKIA_ENABLE_CPU_RENDERING: '1' },
    },
  },
  projects: [{ name: 'iPhone Safari', use: { ...devices['iPhone 15'] } }],
});
