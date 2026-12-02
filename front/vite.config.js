import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // en desarrollo (npm run dev) las peticiones a /api se mandan al backend
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
  build: {
    // leaflet + geoman + react pesan ~740 kB sin comprimir (~215 kB gzip)
    chunkSizeWarningLimit: 900,
  },
})
