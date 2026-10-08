import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/backend': {
        target: 'http://127.0.0.1:3000',
        rewrite: (p) => p.replace(/^\/backend/, ''),
      },
      '/data': {
        target: 'http://127.0.0.1:3001',
        rewrite: (p) => p.replace(/^\/data/, ''),
      },
    },
  },
});
