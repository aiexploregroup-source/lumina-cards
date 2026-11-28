import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { localDataPlugin } from './server/local-data.js'

// Local-only by default. The disk bridge is intentionally not reachable from
// other machines; do not use `--host 0.0.0.0` with this plugin enabled.
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
}

function securityHeadersPlugin() {
  const apply = (req, res, next) => {
    for (const [key, value] of Object.entries(securityHeaders)) res.setHeader(key, value)
    next()
  }
  return {
    name: 'lumina-security-headers',
    configureServer(server) { server.middlewares.use(apply) },
    configurePreviewServer(server) { server.middlewares.use(apply) },
  }
}

export default defineConfig({
  // GitHub Pages serves a project site from /<repo-name>/. The deployment
  // workflow sets VITE_BASE; local development keeps the root base.
  base: process.env.VITE_BASE || '/',
  plugins: [react(), securityHeadersPlugin(), localDataPlugin()],
  server: { host: '127.0.0.1', port: 5173 },
  preview: { host: '127.0.0.1', port: 4173 },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/node_modules[\\/](react|react-dom|scheduler|zustand|framer-motion)[\\/]/.test(id)) return 'react-vendor'
          if (/node_modules[\\/](katex|rehype-katex|remark-math|micromark-extension-math|unified|hast-util-[^\\/]+|mdast-util-[^\\/]+|remark-[^\\/]+|rehype-[^\\/]+)[\\/]/.test(id)) return 'markdown'
          if (/node_modules[\\/](@uiw|codemirror|@lezer)[\\/]/.test(id)) return 'editor'
          return undefined
        },
      },
    },
  },
})
