import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  const monorepoEnv = mode === "test" ? {} : loadEnv("frontend", "..", "VITE_");
  const merged = { ...monorepoEnv, ...env };
  const proxyTarget = merged.VITE_PROXY_TARGET || "http://127.0.0.1:8000";

  const define: Record<string, string> = {};
  for (const [key, value] of Object.entries(monorepoEnv)) {
    if (!(key in env)) {
      define[`import.meta.env.${key}`] = JSON.stringify(value);
    }
  }

  return {
    define,
    plugins: [react(), tailwindcss()],
    server: {
      host: true,
      port: 3000,
      proxy: {
        "/api": {
          target: proxyTarget,
          changeOrigin: true,
        },
        "/media": {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: "dist",
      sourcemap: false,
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/tests/setup.ts"],
      globals: true,
    },
  };
});
