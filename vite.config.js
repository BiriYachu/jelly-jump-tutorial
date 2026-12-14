import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// base './' so the built page works from any folder (GitHub Pages, a file, any host).
// viteSingleFile puts everything in one index.html, like the original tutorial.
export default defineConfig({
  base: './',
  // The built page goes to docs/, which the GitHub Pages workflow publishes.
  build: { outDir: 'docs', emptyOutDir: true },
  plugins: [react(), viteSingleFile()],
});
