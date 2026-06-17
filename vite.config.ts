import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

/**
 * Dev proxy strategy:
 *   /prom-proxy/* → Grafana Cloud Prometheus (same as CF Pages Function in production)
 */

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
    middlewareMode: false,
    proxy: {
      "^/prom-proxy": {
        target: "https://prometheus-prod-67-prod-us-west-0.grafana.net",
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/prom-proxy/, "/api/prom"),
        headers: {
          "Authorization": "Basic " + Buffer.from(
            `${process.env.VITE_GRAFANA_USER ?? "3270550"}:${process.env.VITE_GRAFANA_PASSWORD ?? "glc_eyJvIjoiMTc5NDQ0NSIsIm4iOiJiYXphYXItcHJvbWV0aGV1cy1yZWFkZXItcmVhZC10b2tlbiIsImsiOiJPN1M0MXlDZW1pM3pxdjVVeDQzMzdnNXQiLCJtIjp7InIiOiJ1cyJ9fQ=="}`
          ).toString("base64"),
        },
        configure: (proxy) => {
          proxy.on("proxyRes", (proxyRes, req) => {
            console.log(`[Prom Proxy] ${req.method} ${req.url} → ${proxyRes.statusCode}`);
          });
          proxy.on("error", (err, req, res: any) => {
            console.error("[Prom Proxy Error]", err.message);
            res.statusCode = 502;
            res.end(JSON.stringify({ error: err.message }));
          });
        },
      },
      "^/api": {
        target: "https://gateway-yuvr.onrender.com",
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyReq) => {
            proxyReq.removeHeader("origin");
          });
        },
      },
    },
  },
});
