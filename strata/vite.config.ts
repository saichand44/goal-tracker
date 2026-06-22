import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The dev server proxies /api to the Express backend (server/index.ts on :5174),
// so the browser only ever talks to one origin. In production the same Express
// process serves the built dist/ and the /api routes from one port.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5174",
    },
  },
  build: {
    outDir: "dist",
  },
});
