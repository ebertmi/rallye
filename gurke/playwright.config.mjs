import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./test",
  testMatch: /.*\.spec\.mjs/,
  fullyParallel: true,
  reporter: "list",
  timeout: 60_000,
  snapshotPathTemplate: "{testDir}/golden/screens/{arg}{ext}",
  use: { baseURL: "http://localhost:4173", browserName: "chromium",
         viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  webServer: { command: "node test/server.mjs", url: "http://localhost:4173/index.html",
               reuseExistingServer: true },
});
