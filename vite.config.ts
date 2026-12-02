import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: {
    port: 1421,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**"] },
    proxy: {
      "^/visual/same/(?:upload|search)\\?": {
        target: "https://imageapi.same.energy",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/visual\/same/, ""),
      },
      "^/visual/art/api/search/image/\\?": {
        target: "https://semantic-art-search.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/visual\/art/, ""),
      },
      "/bing/images/async": {
        target: "https://www.bing.com",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/bing/, ""),
        headers: { "User-Agent": "Ganymede/0.1 (dev server)", "Accept-Language": "en-US,en;q=0.9" },
      },
    },
  },
});
