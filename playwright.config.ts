import { defineConfig, devices } from "@playwright/test";

const nodeBinary =
  process.env.PLAYWRIGHT_NODE_BINARY ||
  "/home/bacancy/.npm/_npx/ebaba8b9e55fd0a9/node_modules/node/bin/node";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: false,
  retries: 0,
  timeout: 180_000,
  expect: {
    timeout: 15_000,
  },
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    headless: true,
  },
  webServer: {
    command: `${nodeBinary} ./node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3100`,
    url: "http://127.0.0.1:3100/login",
    timeout: 180_000,
    reuseExistingServer: false,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
