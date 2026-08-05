import './assets/main.css'
import 'element-plus/dist/index.css'

import { createPinia } from 'pinia'
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

// 앱의 시작점: Pinia와 Router를 전역 플러그인으로 등록한 뒤 #app에 Vue를 연결합니다.
createApp(App).use(createPinia()).use(router).mount('#app')
