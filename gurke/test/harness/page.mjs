import { fileURLToPath } from "node:url";

const INIT = fileURLToPath(new URL("./init.js", import.meta.url));

/* Öffnet das Spiel deterministisch; gibt gesammelte Seitenfehler zurück. */
export async function openGame(page, base = "") {
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.route("**/*", (r) => (new URL(r.request().url()).hostname === "localhost" ? r.continue() : r.abort()));
  await page.addInitScript({ path: INIT });
  await page.goto(base + "/index.html?alle");
  await page.waitForFunction(() => typeof play === "function");
  return { errors };
}
