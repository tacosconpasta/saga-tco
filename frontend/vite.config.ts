import { defineConfig } from 'vite'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'

// La API corre en Docker (`docker compose up`) y publica el puerto 5054. SAGA_API_URL
// permite apuntar a otra instancia sin tocar este archivo.
const API_URL = process.env.SAGA_API_URL ?? 'http://localhost:5054'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  server: {
    proxy: {
      // El navegador pide /api/...; aquí se le quita el prefijo y se reenvía a la
      // API, igual que hace NGINX en la imagen de Docker.
      '/api': {
        target: API_URL,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})
