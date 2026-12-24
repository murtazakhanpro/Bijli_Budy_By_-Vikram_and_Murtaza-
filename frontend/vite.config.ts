import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `npm run build:pages` builds the static GitHub Pages demo (mode "pages") into ../docs.
export default defineConfig(({ mode }) => ({
  base: mode === "pages" ? "/Bijli_Budy_By_-Vikram_and_Murtaza-/" : "/",
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
}));
