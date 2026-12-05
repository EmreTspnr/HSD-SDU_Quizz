import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const proxyTarget = process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000';

const LOCAL_OR_LAN_ORIGIN_RE =
  /^https?:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})(:\d+)?$/i;

function rewriteDevOrigin(
  proxyReq: {
    getHeader: (name: string) => unknown;
    setHeader: (name: string, value: string) => void;
  },
  req: { headers?: Record<string, string | string[] | undefined> },
) {
  const rawOrigin = proxyReq.getHeader('origin') ?? req.headers?.origin;
  const origin = Array.isArray(rawOrigin) ? rawOrigin[0] : rawOrigin;
  if (
    typeof origin === 'string' &&
    LOCAL_OR_LAN_ORIGIN_RE.test(origin) &&
    origin !== 'http://localhost:5173'
  ) {
    proxyReq.setHeader('origin', 'http://localhost:5173');
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
    proxy: {
      '/api': {
        target: proxyTarget,
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => {
            rewriteDevOrigin(proxyReq, req);
          });
        },
      },
      '/socket.io': {
        target: proxyTarget,
        ws: true,
        changeOrigin: true,
        configure: (proxy) => {
          proxy.on('proxyReq', (proxyReq, req) => {
            rewriteDevOrigin(proxyReq, req);
          });
          proxy.on('proxyReqWs', (proxyReq, req) => {
            rewriteDevOrigin(proxyReq, req);
          });
        },
      },
    },
  },
});
