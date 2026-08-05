import { createRouter, createWebHistory } from 'vue-router'

// URL과 실제로 보여줄 View 컴포넌트의 연결표입니다.
// 각 View는 해당 주소에 들어왔을 때만 내려받도록 동적 import로 지연 로딩합니다.
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'weather-home',
      component: () => import('../views/WeatherHomeView.vue'),
    },
    {
      path: '/weather/about',
      name: 'weather-about',
      component: () => import('../views/WeatherAboutView.vue'),
    },
    {
      // :cityId는 gyeonggi처럼 주소마다 달라지는 동적 경로 값입니다.
      path: '/weather/:cityId',
      name: 'weather-detail',
      component: () => import('../views/WeatherDetailView.vue'),
    },
    {
      path: '/signup',
      name: 'signup',
      component: () => import('../views/SignupView.vue'),
    },
    {
      path: '/newsletter',
      name: 'newsletter-products',
      component: () => import('../views/NewsletterProductsView.vue'),
    },
    {
      // 위에서 일치하지 않은 모든 주소를 404 페이지로 보냅니다.
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('../views/NotFoundView.vue'),
    },
  ],
  // 페이지를 이동할 때 이전 스크롤 위치 대신 화면 맨 위에서 시작합니다.
  scrollBehavior() {
    return { top: 0 }
  },
})

export default router
