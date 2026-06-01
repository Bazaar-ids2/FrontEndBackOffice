import { createServer } from 'vite';
const server = await createServer({
  server: {
    port: 3002,
    proxy: {
      '/prom-proxy': {
        target: 'https://runtimemetrics.onrender.com',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/prom-proxy/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', () => console.log('REQ prom-proxy'));
        }
      },
      '/api': {
        target: 'https://gateway-yuvr.onrender.com',
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', () => console.log('REQ api'));
        }
      }
    }
  }
});
await server.listen();
console.log('Test server running on 3002');
