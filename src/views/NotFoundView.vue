<script setup lang="ts">
// 존재하지 않는 URL에서 RouterLink로 새로고침 없이 대시보드로 돌아갑니다.
import { RouterLink } from 'vue-router'
</script>

<template>
  <main class="not-found-page">
    <div class="weather-orbit" aria-hidden="true">
      <span>☁️</span>
    </div>
    <p class="error-code">404</p>
    <h1>예보에 없는 경로입니다.</h1>
    <p class="description">요청한 페이지를 찾을 수 없습니다. 날씨 대시보드에서 다시 시작해 주세요.</p>
    <RouterLink to="/">대시보드로 돌아가기</RouterLink>
  </main>
</template>

<style scoped>
.not-found-page {
  display: grid;
  min-height: 100svh;
  align-content: center;
  justify-items: center;
  padding: 100px 24px 40px;
  color: #fff;
  text-align: center;
  background:
    radial-gradient(circle at 50% 40%, rgb(90 151 202 / 22%), transparent 30%),
    linear-gradient(160deg, #172e4c, #071326 68%);
}

.weather-orbit {
  display: grid;
  width: 92px;
  height: 92px;
  margin-bottom: 20px;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 16%);
  border-radius: 50%;
  background: rgb(255 255 255 / 7%);
  box-shadow: 0 0 60px rgb(94 179 235 / 18%);
}

.weather-orbit span {
  font-size: 42px;
}

.error-code {
  margin: 0;
  color: #8fd1ff;
  font-size: 13px;
  letter-spacing: 0.15em;
}

h1 {
  margin: 5px 0 10px;
  font-size: clamp(32px, 9vw, 48px);
  font-weight: 400;
  letter-spacing: -0.04em;
}

.description {
  max-width: 420px;
  margin: 0;
  color: rgb(255 255 255 / 56%);
  line-height: 1.7;
}

a {
  margin-top: 26px;
  padding: 11px 17px;
  border-radius: 999px;
  background: #fff;
  color: #10213a;
  text-decoration: none;
}
</style>
