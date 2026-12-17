import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // During development, requests to /api/... are forwarded to the Python backend.
    // So the frontend can always call "/api/recommend" without caring where the backend runs.
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
