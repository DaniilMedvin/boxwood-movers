import { copyFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// 404.html открывает вложенные адреса на GitHub Pages
const demoFiles: Plugin = {
  name: 'demo-files',
  closeBundle() {
    copyFileSync('dist/index.html', 'dist/404.html')
  },
}

export default defineConfig(({ mode }) => ({
  base: mode === 'demo' ? '/boxwood-movers/' : '/',
  plugins: [react(), mode === 'demo' && demoFiles],
  server: { proxy: { '/api': 'http://localhost:5081' } },
}))
