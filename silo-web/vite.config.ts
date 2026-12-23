import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// نسخهٔ فعلی پروژه: Vite 5 + React 18 + TypeScript 5.7
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, host: true },
  build: { chunkSizeWarningLimit: 2500 },
});
