import { defineConfig } from "@playwright/test";
/* eigener, selten benutzter Port; nie einen fremden Server wiederverwenden (sonst testet man evtl. anderen Code) */
const PORT = Number(process.env.PORT) || 4317;
export default defineConfig({
  testDir: "./test",
  testMatch: /.*\.spec\.mjs/,
  testIgnore: ["**/werkstatt/**"],
  fullyParallel: true,
  reporter: "list",
  timeout: 60_000,
  snapshotPathTemplate: "{testDir}/golden/screens/{arg}{ext}",
  /* fehlende Bilder nie still anlegen, nur über npm run test:update */
  updateSnapshots: process.env.UPDATE_GOLDEN ? "all" : "none",
  use: {
    baseURL: `http://localhost:${PORT}`,
    browserName: "chromium",
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  },
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort --host localhost`,
    timeout: 120_000,
    url: `http://localhost:${PORT}/index.html`,
    env: { PORT: String(PORT) },
    reuseExistingServer: false,
  },
});
