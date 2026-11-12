import { defaultClientConditions, defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// In development and in docker the PWA reaches the API on its own origin under /api, which is
// stripped before it arrives (nginx does the same in the container, ADR 0004).
const api = { "/api": { target: "http://localhost:3000", changeOrigin: true, rewrite: (path: string) => path.replace(/^\/api/, "") } };

export default defineConfig({
  worker: { format: "es" },
  // game-core is consumed from its TypeScript source here (no build step); the API uses its compiled output (ADR 0007).
  resolve: { conditions: ["@sapd/source", ...defaultClientConditions] },
  // Lets a Cloudflare quick tunnel reach the dev and preview servers, to try the GPS on a phone (see the README).
  server: { allowedHosts: [".trycloudflare.com"], proxy: api },
  preview: { allowedHosts: [".trycloudflare.com"], proxy: api },
  build: {
    // MapLibre alone is about 1.1 MB minified and cannot be split further; it loads only with the game screen.
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        // Libraries in chunks of their own: a release that only changes the game keeps their hashes,
        // so an installed app downloads again only the code that changed.
        codeSplitting: {
          groups: [
            // JavaScript only: MapLibre's stylesheet is loaded by the entry (see main.tsx) and must not
            // pull the library's code into the login page.
            { name: "maplibre", test: /node_modules[\\/](maplibre-gl|pmtiles)[\\/].*\.m?js$/ },
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        // The offline map (about 1.3 MB) must be precached with the app shell.
        globPatterns: ["**/*.{js,css,html,svg,png,jpg,webp,webmanifest,pmtiles,ico}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
      manifest: {
        name: "ArtDex · Lucera",
        short_name: "ArtDex",
        display: "standalone",
        // The compass maths assumes the phone is held upright (ADR 0006).
        orientation: "portrait",
        start_url: "/",
        // The ink of the interface (--ink in styles/base.css), so the installed app and the page match.
        theme_color: "#2b3a8c",
        background_color: "#ffffff",
        // PWA icons: square, 192 and 512 px
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
          },
        ],
      },
    }),
  ],
});
