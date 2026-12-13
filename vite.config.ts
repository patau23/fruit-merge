import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base lets the production build run from any sub-path (itch.io, GitHub Pages, etc.).
  base: './',
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2022',
    // Phaser alone is ~1.3 MB minified, so the default 500 kB warning is just noise.
    chunkSizeWarningLimit: 2000,
  },
});
