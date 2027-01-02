import { defineConfig } from 'vite'

const apiProxy = {
  '/api': {
    target: 'http://127.0.0.1:3000',
    changeOrigin: true
  }
}

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: apiProxy
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
    proxy: apiProxy
  },
  build: {
    rollupOptions: {
      input: {
        main: 'index.html',
        personalAiDemo: 'personal-ai-demo.html',
        aiNetworkDemo: 'ai-network-demo.html',
        updates: 'updates.html'
      }
    }
  }
})
