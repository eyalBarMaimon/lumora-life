import { defineConfig } from 'vite';
// relative asset paths so the built game also runs from any folder or static host
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1200 } });
