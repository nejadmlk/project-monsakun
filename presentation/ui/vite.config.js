// Mengimpor plugin React resmi untuk Vite
import react from '@vitejs/plugin-react'
// Mengimpor helper defineConfig dari Vite
import { defineConfig } from 'vite'

// Mengekspor konfigurasi build dan dev server Vite
export default defineConfig({
  // Mendaftarkan plugin React ke pipeline Vite
  plugins: [react()],
  // Mengatur server pengembangan lokal Vite
  server: {
    // Meneruskan request /api dari frontend lokal ke backend Express port 5000
    proxy: {
      // Mencocokkan semua path yang diawali /api
      '/api': {
        // Mengarahkan tujuan proxy ke server Express lokal
        target: 'http://localhost:5000',
        // Mengubah header Origin agar sesuai dengan server target
        changeOrigin: true,
      },
    },
  },
  // Mengatur server preview hasil build lokal Vite
  preview: {
    // Meneruskan request /api saat menjalankan vite preview ke backend port 5000
    proxy: {
      // Mencocokkan semua path yang diawali /api
      '/api': {
        // Mengarahkan tujuan proxy ke server Express lokal
        target: 'http://localhost:5000',
        // Mengubah header Origin agar sesuai dengan server target
        changeOrigin: true,
      },
    },
  },
})
