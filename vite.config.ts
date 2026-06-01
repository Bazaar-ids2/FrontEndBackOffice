import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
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
        // Grafana Cloud Prometheus — reader token (read-only scope).
        // http-proxy uses only the HOST from target; the path comes from rewrite.
        target: "https://prometheus-prod-67-prod-us-west-0.grafana.net",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/api\/prometheus/, "/api/prom/api/v1"),
        configure: (proxy) => {
          const token = Buffer.from(
            "3270550:glc_eyJvIjoiMTc5NDQ0NSIsIm4iOiJiYXphYXItcHJvbWV0aGV1cy1yZWFkZXItcmVhZC10b2tlbiIsImsiOiJPN1M0MXlDZW1pM3pxdjVVeDQzMzdnNXQiLCJtIjp7InIiOiJ1cyJ9fQ=="
          ).toString("base64");
          proxy.on("proxyReq", (proxyReq) => {
            proxyReq.removeHeader("origin");
            proxyReq.setHeader("Authorization", `Basic ${token}`);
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
});
