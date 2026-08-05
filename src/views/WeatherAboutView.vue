<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import BaseDashboardCard from '../components/exercise/BaseDashboardCard.vue'
import nightVideo from '../assets/night.mp4'

const router = useRouter()
// 템플릿의 배경 video 요소를 가리키는 반응형 참조입니다.
const backgroundVideo = ref<HTMLVideoElement | null>(null)

// 영상 메타데이터가 준비된 뒤 기본 속도의 절반으로 재생합니다.
const slowDownVideo = () => {
  if (backgroundVideo.value) {
    backgroundVideo.value.playbackRate = 0.5
  }
}

// Router를 이용하면 전체 페이지를 새로고침하지 않고 홈으로 이동합니다.
const goToDashboard = () => {
  void router.push('/')
}
</script>

<template>
  <main class="about-page">
    <video
      ref="backgroundVideo"
      :key="nightVideo"
      class="weatherabout-background"
      autoplay
      muted
      loop
      playsinline
      aria-hidden="true"
      @loadedmetadata="slowDownVideo"
    >
      <source :src="nightVideo" type="video/mp4" />
    </video>
    <div class="background-overlay" aria-hidden="true"></div>
    <div class="about-glow" aria-hidden="true"></div>

    <div class="about-shell">
      <header>
        <p class="eyebrow">ABOUT THE PROJECT</p>
        <h1>날씨를 더 SKALA하게<br />바라보는 방법</h1>
        <p class="description">
          SKALA Weather는 실시간 지역 날씨를
          대시보드에서 탐색하는 Vue 프로젝트입니다.
        </p>
      </header>

      <div class="about-grid">
        <BaseDashboardCard class="about-card">
          <article>
            <span class="feature-number">01</span>
            <h2>실시간 예보</h2>
            <p>Open-Meteo API로 실시간 및 10일 예보를 제공합니다.</p>
          </article>
        </BaseDashboardCard>

        <BaseDashboardCard class="about-card">
          <article>
            <span class="feature-number">02</span>
            <h2>동적인 화면</h2>
            <p>맑음, 흐림, 비 상태에 따라 배경 영상과 예보 콘텐츠가 함께 변경됩니다.</p>
          </article>
        </BaseDashboardCard>

        <BaseDashboardCard class="about-card">
          <article>
            <span class="feature-number">03</span>
            <h2>Vue 학습 구조</h2>
            <p>API 계층을 컴포넌트별로 나눠 구성했습니다.</p>
          </article>
        </BaseDashboardCard>
      </div>

      <button type="button" class="dashboard-button" @click="goToDashboard">
        날씨 대시보드로 돌아가기 <span aria-hidden="true">→</span>
      </button>
    </div>
  </main>
</template>

<style scoped>
.about-page {
  position: relative;
  min-height: 100svh;
  overflow: hidden;
  isolation: isolate;
  color: #fff;
}

.about-card {
  transition:
    background-color 0.2s,
    transform 0.2s;
}

.about-card:hover {
  background: rgb(255 255 255 / 13%);
  color: #fff;
  outline: none;
  transform: translateY(-3px);
}

.about-glow {
  position: fixed;
  top: 18%;
  left: 50%;
  width: 320px;
  height: 320px;
  border-radius: 50%;
  background: rgb(117 191 244 / 10%);
  filter: blur(70px);
  pointer-events: none;
  transform: translateX(-50%);
}

.about-shell {
  position: relative;
  z-index: 1;
  display: grid;
  gap: 24px;
  width: min(calc(100% - 36px), 720px);
  margin: 0 auto;
  padding: 122px 0 56px;
}

header {
  max-width: 570px;
}

.eyebrow {
  margin: 0 0 10px;
  color: #8fd1ff;
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.15em;
}

h1 {
  margin: 0;
  font-size: clamp(38px, 9vw, 62px);
  font-weight: 400;
  letter-spacing: -0.045em;
  line-height: 1.12;
}

.weatherabout-background,
.background-overlay {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
}

.weatherabout-background {
  z-index: -3;
  object-fit: cover;
  object-position: center;
}

.background-overlay {
  z-index: -2;
  background:
    radial-gradient(circle at 20% 15%, rgb(62 132 190 / 16%), transparent 34%),
    linear-gradient(155deg, rgb(7 19 38 / 26%), rgb(2 9 21 / 66%));
  pointer-events: none;
}

.description {
  max-width: 520px;
  margin: 22px 0 0;
  color: rgb(255 255 255 / 62%);
  font-size: 15px;
  line-height: 1.7;
}

.about-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

article {
  display: grid;
  min-height: 220px;
  align-content: end;
  padding: 20px;
}

.feature-number {
  align-self: start;
  margin-bottom: auto;
  color: #8fd1ff;
  font-size: 32px;
  text-align: center;
}

h2 {
  margin: 40px 0 8px;
  font-size: 18px;
  font-weight: 500;
  text-align: center;
}

article p {
  margin: 10px;
  color: rgb(255 255 255 / 55%);
  font-size: 12px;
  line-height: 1.6;
  text-align: center;
}

.dashboard-button {
  justify-self: start;
  padding: 12px 18px;
  border: 1px solid rgb(255 255 255 / 18%);
  border-radius: 999px;
  background: rgb(255 255 255 / 10%);
  color: #fff;
  font: inherit;
  cursor: pointer;
}

.dashboard-button span {
  margin-left: 8px;
}

@media (max-width: 640px) {
  .about-grid {
    grid-template-columns: 1fr;
  }

  article {
    min-height: 160px;
  }
}
</style>
