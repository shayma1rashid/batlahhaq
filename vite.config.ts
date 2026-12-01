import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base must match the GitHub Pages repo name
export default defineConfig({
  base: '/batlahhaq/',
  plugins: [react()],
})
