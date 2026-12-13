import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative base so Capacitor Android WebView resolves JS/CSS from the local asset server.
  base: './',
  plugins: [
    react(),
    {
      name: 'capacitor-strip-crossorigin',
      transformIndexHtml(html) {
        // `crossorigin` on module scripts can fail to load under Capacitor's local https origin.
        return html.replace(/\s+crossorigin(?:="[^"]*")?/g, '')
      },
    },
  ],
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: true,
    port: 4173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2019',
    cssTarget: 'chrome80',
  },
})
