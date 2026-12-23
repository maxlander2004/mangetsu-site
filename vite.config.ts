import { defineConfig } from 'vite'

// Static site: relative base so it works both locally and under a GitHub Pages
// subpath (e.g. https://<user>.github.io/<repo>/).
export default defineConfig({
  base: './',
  server: { port: 3001, host: '0.0.0.0' },
  preview: { port: 3001, host: '0.0.0.0' },
  build: { outDir: 'dist', assetsDir: 'assets' },
})
