import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';

const proxyTarget = process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:8000';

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
    /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(origin) &&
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
