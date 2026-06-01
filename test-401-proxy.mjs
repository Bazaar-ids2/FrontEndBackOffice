import { createServer } from 'vite';

const server = await createServer({
  server: {
    port: 3006,
    proxy: {
      "/prom-proxy": {
        target: "https://prometheus-prod-67-prod-us-west-0.grafana.net",
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/prom-proxy/, "/api/prom"),
        configure: (proxy) => {
          // NO AUTH HEADER SET
          proxy.on("proxyRes", (proxyRes) => {
            console.log("PROXY RES STATUS:", proxyRes.statusCode);
          });
        }
      }
    }
  }
});
await server.listen();
console.log('Test server running on 3006');
