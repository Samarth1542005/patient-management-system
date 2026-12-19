import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  server: {
    // Use the same origin for local sign-in and authenticated requests.
    proxy: { '/api': 'http://127.0.0.1:8000' },
  },
  optimizeDeps: {
    force: true
  }
})