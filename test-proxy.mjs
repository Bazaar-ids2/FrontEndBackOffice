import { createServer } from 'vite';
const server = await createServer({
  server: {
    port: 3001,
    proxy: {
      '/prom-proxy': {
        target: 'https://runtimemetrics.onrender.com',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/prom-proxy/, ''),
        configure: (proxy) => {
          proxy.on('proxyReq', () => console.log('REQ'));
        }
      }
    }
  }
});
await server.listen();
console.log('Test server running on 3001');
