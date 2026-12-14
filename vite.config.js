import { defineConfig } from 'vite';

export default defineConfig({
  // MapLibre loads a worker file, so it must stay as plain ES modules in dev.
  optimizeDeps: { exclude: ['maplibre-gl'] },
  worker: { format: 'es' },
});
