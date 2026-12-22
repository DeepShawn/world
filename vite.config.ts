import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 2000, rollupOptions: { input: process.env.MV_OFFLINE ? { offline: 'offline.html' } : { index: 'index.html' } }, outDir: process.env.MV_OFFLINE ? 'out/offline' : 'dist', emptyOutDir: true },
});
