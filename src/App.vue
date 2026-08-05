<script setup lang="ts">
// App.vue는 모든 페이지가 공유하는 내비게이션과 페이지 출력 영역을 담당합니다.
import { RouterLink, RouterView } from 'vue-router'
import UnitToggler from './components/exercise/UnitToggler.vue'
</script>

<template>
  <div class="app-shell">
    <header class="navigation-bar">
      <div class="navigation-actions">
        <nav aria-label="주요 메뉴">
          <RouterLink to="/">대시보드</RouterLink>
          <RouterLink to="/weather/about">소개</RouterLink>
          <RouterLink to="/signup">회원가입</RouterLink>
          <RouterLink to="/newsletter">구독상품</RouterLink>
        </nav>
        <UnitToggler />
      </div>
    </header>

    <RouterView v-slot="{ Component }">
      <Transition name="page" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
}

.navigation-bar {
  position: fixed;
  z-index: 20;
  top: max(14px, env(safe-area-inset-top));
  left: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  width: min(calc(100% - 28px), 450px);
  min-height: 52px;
  padding: 7px 9px;
  border: 1px solid rgb(255 255 255 / 16%);
  border-radius: 18px;
  background: rgb(15 30 53 / 2%);
  box-shadow: 0 12px 30px rgb(0 8 24 / 18%);
  backdrop-filter: blur(22px) saturate(135%);
  -webkit-backdrop-filter: blur(22px) saturate(135%);
  transform: translateX(-50%);
}

nav {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 3px;
  overflow-x: auto;
  scrollbar-width: none;
}

nav::-webkit-scrollbar {
  display: none;
}

.navigation-actions {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
}

nav a {
  padding: 8px 11px;
  border-radius: 11px;
  color: rgb(255 255 255 / 60%);
  font-size: 12px;
  white-space: nowrap;
  text-decoration: none;
  transition:
    color 0.2s,
    background-color 0.2s;
}

nav a:hover,
nav a:focus-visible,
nav a.router-link-exact-active {
  background: rgb(255 255 255 / 13%);
  color: #fff;
  outline: none;
}

.page-enter-active,
.page-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.page-enter-from,
.page-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (max-width: 430px) {
  nav a {
    padding: 8px;
    font-size: 11px;
  }
}
</style>
