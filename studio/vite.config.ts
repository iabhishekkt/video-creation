import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  root: path.resolve(__dirname, "src/dashboard"),
  publicDir: path.resolve(__dirname, "public"),
  base: "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src/dashboard"),
    },
  },
  build: {
    outDir: path.resolve(__dirname, "dist-dashboard"),
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return undefined;
          if (id.includes("three") || id.includes("@react-three") || id.includes("postprocessing")) {
            return "vendor-three";
          }
          if (id.includes("remotion") || id.includes("@remotion")) {
            return "vendor-remotion";
          }
          if (id.includes("react") || id.includes("scheduler")) {
            return "vendor-react";
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api/": "http://127.0.0.1:8765",
      "/fern_assets/": "http://127.0.0.1:8765",
      "/fonts/": "http://127.0.0.1:8765",
      "/prev_climax/": "http://127.0.0.1:8765",
      "/audio/": "http://127.0.0.1:8765",
      "/exports/": "http://127.0.0.1:8765",
    },
  },
});
