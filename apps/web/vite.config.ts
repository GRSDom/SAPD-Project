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
  // Lets a Cloudflare or Serveo tunnel reach the dev and preview servers, to try the GPS on a phone (see the README).
  server: {
    allowedHosts: [
      ".serveousercontent.com",
      "bceb0a1faddb0092-193-204-48-66.serveousercontent.com"
    ],
    proxy: api
  },
  preview: {
    allowedHosts: [
      ".serveousercontent.com",
      "bceb0a1faddb0092-193-204-48-66.serveousercontent.com"
    ],
    proxy: api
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
        name: "SAPD Heritage Game",
        short_name: "Heritage",
        display: "standalone",
        // The compass maths assumes the phone is held upright (ADR 0006).
        orientation: "portrait",
        start_url: "/",
        theme_color: "#0f766e",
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
          }
        ]
      },
    }),
  ],
});