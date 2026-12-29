import { defineConfig } from "vite";
import { levelDirPlugin, levelEditPlugin } from "./tools/level-edit/vite-plugin.mjs";
export default defineConfig({
  base: "./",
  plugins: [levelDirPlugin(), levelEditPlugin()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
    rolldownOptions: {
      output: {
        /* Phaser als eigene Datei: Spiel-Updates laden es nicht neu */
        codeSplitting: { groups: [{ name: "phaser", test: /node_modules[\\/]phaser/ }] },
      },
    },
  },
  server: { port: 5173 },
});
