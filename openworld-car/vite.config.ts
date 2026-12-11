import { defineConfig } from 'vite';
import wasm from 'vite-plugin-wasm';

export default defineConfig({
  base: './',
  plugins: [wasm()],
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1500
  },
  server: {
    port: 3000,
    open: true
  }
});