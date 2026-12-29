import { defineConfig } from "@playwright/test";
/* Werkstatt-Tests: laufen gegen den Vite-Dev-Server (die Werkstatt steckt nicht im Build) */
export default defineConfig({
  testDir: "./test/werkstatt",
  testMatch: /.*\.spec\.mjs/,
  fullyParallel: false,
  workers: 1 /* Tests ändern die Level-Kopie, Live-Neuladen würde andere Tests stören */,
  reporter: "list",
  timeout: 60_000,
  use: {
    baseURL: "http://localhost:4318",
    browserName: "chromium",
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
  },
  webServer: {
    /* eigene Kopie der Level-Dateien: Tests ändern nie src/levels (dort editiert evtl. gerade jemand) */
    command:
      "node tools/level-edit/copy-levels.mjs && GURKE_LEVEL_DIR=.werkstatt-test/levels npx vite --port 4318 --strictPort --host localhost --bypass-lock",
    url: "http://localhost:4318/index.html",
    timeout: 120_000,
    reuseExistingServer: false,
  },
});
