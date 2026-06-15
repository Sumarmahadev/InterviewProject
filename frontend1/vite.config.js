import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return
          const parts = id.split('node_modules/')[1]?.split('/') ?? []
          const pkg = parts[0]?.startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0]

          if (!pkg) return

          if (
            pkg === 'react' ||
            pkg === 'react-dom' ||
            pkg === 'react-router-dom' ||
            pkg === '@remix-run/router' ||
            pkg === 'scheduler'
          )
            return 'react'

          if (pkg?.startsWith('@stream-io/')) return 'stream-video'
          if (pkg === 'stream-chat') return 'stream-chat'
          if (pkg?.startsWith('@tanstack/')) return 'tanstack'
          if (pkg === 'zod') return 'zod'
          if (pkg === 'date-fns') return 'date-fns'

          // Let Rollup decide for the rest to avoid circular chunking.
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
