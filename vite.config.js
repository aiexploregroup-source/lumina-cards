import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { localDataPlugin } from './server/local-data.js'

export default defineConfig({
  plugins: [react(), localDataPlugin()],
  server: { port: 5173 },
  preview: { port: 4173 },
})
