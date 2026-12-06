import { defineConfig, devices } from "@playwright/test";
import path from "path";

// 시스템 Chromium 경로 (Nix 환경). 존재하지 않으면 Playwright 기본값 사용.
const SYSTEM_CHROMIUM = "/nix/store/lpdrfl6n16q5zdf8acp4bni7yczzcx3h-idx-builtins/bin/chromium";
import fs from "fs";
const chromiumExecutable = process.env.RESETEDU_CHROMIUM || (fs.existsSync(SYSTEM_CHROMIUM) ? SYSTEM_CHROMIUM : undefined);

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 2,
  reporter: [["list"], ["json", { outputFile: "tests/browser/results.json" }]],
  use: {
    baseURL: "http://localhost:4321",
    trace: "off",
  },

  // 정적 빌드 out/ 를 Python으로 서빙
  webServer: {
    command: `python3 -m http.server 4321 --directory ${path.resolve(__dirname, "out")}`,
    url: "http://localhost:4321",
    reuseExistingServer: !process.env.CI,
    timeout: 10000,
  },

  projects: [
    {
      name: "desktop-chrome",
      use: {
        ...devices["Desktop Chrome"],
        ...(chromiumExecutable ? { launchOptions: { executablePath: chromiumExecutable } } : {}),
      },
    },
    {
      name: "mobile-chrome",
      use: {
        ...devices["Pixel 5"],
        ...(chromiumExecutable ? { launchOptions: { executablePath: chromiumExecutable } } : {}),
      },
    },
  ],
});
