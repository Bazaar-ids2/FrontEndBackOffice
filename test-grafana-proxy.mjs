import { createServer } from 'vite';

const grafanaAuth = "Basic " + Buffer.from("3270550:glc_eyJvIjoiMTc5NDQ0NSIsIm4iOiJiYXphYXItcHJvbWV0aGV1cy1yZWFkZXItcmVhZC10b2tlbiIsImsiOiJPN1M0MXlDZW1pM3pxdjVVeDQzMzdnNXQiLCJtIjp7InIiOiJ1cyJ9fQ==").toString("base64");

const server = await createServer({
  server: {
    port: 3005,
    proxy: {
      "/prom-proxy": {
        target: "https://prometheus-prod-67-prod-us-west-0.grafana.net",
        changeOrigin: true,
        secure: true,
        rewrite: (p) => p.replace(/^\/prom-proxy/, "/api/prom"),
        configure: (proxy) => {
          proxy.on("proxyReq", (proxyReq) => {
            proxyReq.setHeader("Authorization", grafanaAuth);
            console.log("PROXYING REQ:", proxyReq.path);
          });
          proxy.on("proxyRes", (proxyRes) => {
            console.log("PROXY RES STATUS:", proxyRes.statusCode);
          });
          proxy.on("error", (err) => {
            console.log("PROXY ERR:", err);
          });
        }
      }
    }
  }
});
await server.listen();
console.log('Test server running on 3005');
