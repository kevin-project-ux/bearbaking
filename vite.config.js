import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url' // <--- 確保有這行
import { resolve } from 'node:path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  base: '/bearbaking/', // 記得改成您在 GitHub 上的 Repo 名稱（前後都要有斜線）
  resolve: {
      alias: {
          // 讓 @ 符號正確指向 src 資料夾
          '@': fileURLToPath(new URL('./src', import.meta.url))
      }
  },
  build: {
      rollupOptions: {
          input: {
              demo: resolve(import.meta.dirname, 'demo.html'),
              privacy: resolve(import.meta.dirname, 'privacy.html'),
              about: resolve(import.meta.dirname, 'about.html'),
              tutorial: resolve(import.meta.dirname, 'tutorial.html'),
              terms: resolve(import.meta.dirname, 'terms.html'),
              usage: resolve(import.meta.dirname, 'usage.html'),
              nav: resolve(import.meta.dirname, 'nav.html'),
              index: resolve(import.meta.dirname, 'index.html'),
              main: resolve(import.meta.dirname, 'manager.html'),
              order: resolve(import.meta.dirname, 'order.html')
          }
      }
  }
})
