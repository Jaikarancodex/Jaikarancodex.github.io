import { defineConfig } from 'vite';

export default defineConfig({
  // The 3D chunk is loaded on demand, after the page is readable
  build: { chunkSizeWarningLimit: 700 },
});
