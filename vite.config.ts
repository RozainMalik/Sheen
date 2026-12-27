import { defineConfig } from 'vite';

export default defineConfig({
  // NOHMR=1 keeps pages from reloading while files are being edited (used for screenshots).
  server: { hmr: process.env.NOHMR ? false : undefined },
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
});
