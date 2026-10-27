import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  worker: { format: "es" },
  // Lets a Cloudflare quick tunnel reach the dev and preview servers, to try the GPS on a phone (see the README).
  server: { allowedHosts: [".trycloudflare.com"] },
  preview: { allowedHosts: [".trycloudflare.com"] },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        // The offline map (about 1.3 MB) must be precached with the app shell.
        globPatterns: ["**/*.{js,css,html,svg,png,jpg,webmanifest,pmtiles}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
      manifest: {
        name: "SAPD Heritage Game",
        short_name: "Heritage",
        display: "standalone",
        start_url: "/",
        theme_color: "#0f766e",
        background_color: "#ffffff",
      },
    }),
  ],
});
