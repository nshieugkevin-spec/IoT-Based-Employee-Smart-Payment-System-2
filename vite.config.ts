import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://config.ts
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
