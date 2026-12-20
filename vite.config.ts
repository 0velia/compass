import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Served from https://0velia.github.io/compass/
  base: '/compass/',
  plugins: [react()],
})
