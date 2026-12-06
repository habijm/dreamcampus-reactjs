import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/react-router-dom/') ||
            id.includes('/react-router/') ||
            id.includes('\\react\\') ||
            id.includes('\\react-dom\\') ||
            id.includes('\\react-router-dom\\') ||
            id.includes('\\react-router\\')
          ) {
            return 'vendor'
          }
          if (id.includes('recharts') || id.includes('victory-vendor')) {
            return 'charts'
          }
          if (id.includes('framer-motion')) {
            return 'framer-motion'
          }
          if (id.includes('@supabase')) {
            return 'supabase'
          }
          if (id.includes('@radix-ui')) {
            return 'radix'
          }
          return undefined
        },
      },
    },
  },
})
