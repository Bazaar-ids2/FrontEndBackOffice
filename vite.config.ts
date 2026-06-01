import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

// Vite's loadEnv reads .env, .env.local, etc.
// .env.local is gitignored via the *.local rule — secrets never hit the repo.
// We use "" as prefix to load ALL vars (not just VITE_-prefixed ones).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  const grafanaUser = env.GRAFANA_CLOUD_USER ?? "";
  const grafanaPass = env.GRAFANA_CLOUD_PASSWORD ?? "";
  const basicToken = Buffer.from(`${grafanaUser}:${grafanaPass}`).toString("base64");

  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    optimizeDeps: {
      include: ["echarts", "echarts-for-react"],
    },
    server: {
      port: 3000,
      open: true,
      proxy: {
        "/api/prometheus": {
          // Grafana Cloud Prometheus — reader token loaded from .env.local (gitignored).
          // http-proxy uses only the HOST from target; rewrite prepends the full API path.
          target: "https://prometheus-prod-67-prod-us-west-0.grafana.net",
          changeOrigin: true,
          secure: true,
          rewrite: (p) => p.replace(/^\/api\/prometheus/, "/api/prom/api/v1"),
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => {
              proxyReq.removeHeader("origin");
              proxyReq.setHeader("Authorization", `Basic ${basicToken}`);
            });
            proxy.on("error", (err, _req, res: any) => {
              console.error("[Prometheus proxy error]", err.message);
              res.writeHead?.(502, { "Content-Type": "application/json" });
              res.end?.(JSON.stringify({ error: err.message }));
            });
          },
        },
        "/api": {
          target: "https://gateway-yuvr.onrender.com",
          changeOrigin: true,
          secure: true,
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => {
              proxyReq.removeHeader("origin");
            });
          },
        },
      },
    },
  };
});
