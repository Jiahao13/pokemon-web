import { defineConfig } from 'vite';

export default defineConfig({
  base: '/pokemon-web/',
  build: { chunkSizeWarningLimit: 2000 },
});
