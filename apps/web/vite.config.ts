import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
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
