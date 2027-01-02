import { defineConfig, devices } from '@playwright/test';

const SITE = 'http://localhost:4173/userscripts/';
// The script tests need no server, so start one only when the site's run.
const testsSite = !process.argv.includes('--project=scripts');

// Everything runs in WebKit, Safari's engine, as an iPhone.
export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Playwright's default is half the cores.
  workers: process.env.CI ? '100%' : undefined,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['iPhone 15'],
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
  projects: [
    { name: 'scripts', testDir: 'tests/scripts' },
    { name: 'site', testDir: 'tests/site', use: { baseURL: SITE } },
  ],
  // The built Worker in workerd, as Cloudflare runs it.
  webServer: testsSite
    ? {
        command: 'pnpm run preview --port 4173 --strictPort',
        url: SITE,
        reuseExistingServer: !process.env.CI,
      }
    : undefined,
});
