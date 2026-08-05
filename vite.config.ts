import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vite.dev/config/
export default defineConfig({
  // GitHub Pages의 저장소 하위 주소(/skala-vue/)에서 asset 경로가 맞도록 설정합니다.
  base: '/skala-vue/',
  plugins: [
    vue(),
  ],
  resolve: {
    // '@/...'를 프로젝트의 src 폴더 경로로 사용할 수 있게 만드는 별칭입니다.
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
