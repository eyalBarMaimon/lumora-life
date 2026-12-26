import { defineConfig } from 'vite';
// relative asset paths so the built game also runs from any folder or static host
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 1400, rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined) } } } });
