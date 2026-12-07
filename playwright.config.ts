
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',

  use: {
    baseURL: 'http://localhost:5173',
    locale: 'en-IN',
    channel: 'chrome',
    headless: true,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },

  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        channel: 'chrome',
      },
    },
    {
      name: 'mobile',
      use: {
        ...devices['Pixel 7'],
        channel: 'chrome',
      },
    },
  ],

  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: false,

    // Dummy public values: tests never contact Supabase.
    env: {
      VITE_SUPABASE_URL: 'https://nmdrxooabavnomrnxaxf.supabase.co',
      VITE_SUPABASE_ANON_KEY: "sb_publishable_1CuVMmHmTKjRYgZ3RcoROA_I13eCrj3",
    },
  },
});
