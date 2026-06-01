import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

/**
 * Dev proxy strategy:
 *   /prom-proxy/* → https://runtimemetrics.onrender.com/*
 *   (Backend proxy al Prometheus con Grafana Cloud integration)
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
        target: "https://runtimemetrics.onrender.com",
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/prom-proxy/, ""),
        headers: {
          "User-Agent": "Bazaar-Frontend/1.0",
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
