
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// In development, calls to /api are forwarded to FastAPI, so the browser never
// needs CORS and the API key stays on the server.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        "/api": env.VITE_PROXY_TARGET || "http://localhost:8000"
      }
    }
  };
});
