<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import cloudVideo from '../assets/cloud.mp4'
import rainVideo from '../assets/rain.mp4'
import sunVideo from '../assets/sun.mp4'
import BaseDashboardCard from '../components/exercise/BaseDashboardCard.vue'
import { useTemperature } from '../composables/useTemperature'
import { cityDetailMocks, type CityDetailMock } from '../data/cityDetailMocks'
import type { WeatherCondition } from '../types/weather'

// route는 현재 URL 정보를 읽고, router는 다른 URL로 이동할 때 사용합니다.
const route = useRoute()
const router = useRouter()
const { formatTemperature } = useTemperature()
// URL에 해당하는 도시가 없을 수도 있으므로 null을 허용합니다.
const city = ref<CityDetailMock | null>(null)

// 날씨 상태와 로컬 배경 영상의 대응 관계입니다.
const videoByCondition: Record<WeatherCondition, string> = {
  cloud: cloudVideo,
  rain: rainVideo,
  sun: sunVideo,
}

const backgroundVideo = computed(() => {
  return city.value ? videoByCondition[city.value.condition] : cloudVideo
})

// /weather/:cityId의 cityId로 목업 목록에서 상세 도시를 찾습니다.
const selectCityFromRoute = () => {
  const cityId = String(route.params.cityId ?? '')
  city.value = cityDetailMocks.find((item) => item.id === cityId) ?? null
}

const goToDashboard = () => {
  void router.push('/')
}

// 첫 진입뿐 아니라 같은 화면에서 cityId만 바뀌는 경우에도 도시를 다시 선택합니다.
onMounted(selectCityFromRoute)
watch(() => route.params.cityId, selectCityFromRoute)
</script>

<template>
  <main class="detail-page">
    <video
      :key="backgroundVideo"
      class="detail-background"
      autoplay
      muted
      loop
      playsinline
      aria-hidden="true"
    >
      <source :src="backgroundVideo" type="video/mp4" />
    </video>
    <div class="detail-overlay" aria-hidden="true"></div>

    <div v-if="city" class="detail-shell">
      <button type="button" class="back-button" @click="goToDashboard">
        <span aria-hidden="true">‹</span> 대시보드
      </button>

      <header class="detail-header">
        
        <p>{{ city.baseCity }}</p>
        <br/>
        <h1>{{ city.name }}</h1>
        <div class="temperature-line">
          <span aria-hidden="true">{{ city.icon }}</span>
          <strong>{{ formatTemperature(city.temp) }}</strong>
          
        </div>
        <br/>
        <p class="status">{{ city.status }}</p>
        
        <p>
          최고 {{ formatTemperature(city.high) }} · 최저 {{ formatTemperature(city.low) }}
        </p>
      </header>

      <BaseDashboardCard class="summary-card">
        <p class="card-label">오늘의 날씨</p>
        <p class="summary">{{ city.summary }}</p>
      </BaseDashboardCard>

      <div class="metrics-grid">
        <BaseDashboardCard>
          <article class="metric">
            <span>체감온도</span>
            <strong>{{ formatTemperature(city.feelsLike) }}</strong>
            <p>현재 기온과 비슷합니다</p>
          </article>
        </BaseDashboardCard>

        <BaseDashboardCard>
          <article class="metric">
            <span>습도</span>
            <strong>{{ city.humidity }}%</strong>
            <p>현재 상대 습도</p>
          </article>
        </BaseDashboardCard>

        <BaseDashboardCard>
          <article class="metric">
            <span>바람</span>
            <strong>{{ city.windSpeed }}</strong>
            <p>초속 {{ city.windSpeed }}m</p>
          </article>
        </BaseDashboardCard>

        <BaseDashboardCard>
          <article class="metric">
            <span>강수확률</span>
            <strong>{{ city.rainChance }}%</strong>
            <p>오늘 예상 확률</p>
          </article>
        </BaseDashboardCard>

        <BaseDashboardCard>
          <article class="metric">
            <span>기압</span>
            <strong>{{ city.pressure }}</strong>
            <p>hPa</p>
          </article>
        </BaseDashboardCard>

        <BaseDashboardCard>
          <article class="metric">
            <span>가시거리</span>
            <strong>{{ city.visibility }}</strong>
            <p>{{ city.visibility }}km</p>
          </article>
        </BaseDashboardCard>
      </div>

      <BaseDashboardCard>
        <div class="location-card">
          <div>
            <span>관측 기준 좌표</span>
            <strong>{{ city.coordinates }}</strong>
          </div>
          <span class="location-mark" aria-hidden="true">⌖</span>
        </div>
      </BaseDashboardCard>
    </div>

    <div v-else class="missing-city">
      <p class="missing-code">지역 정보 없음</p>
      <h1>등록되지 않은 도시 코드입니다.</h1>
      <p>대시보드에서 제공되는 지역을 다시 선택해 주세요.</p>
      <button type="button" @click="goToDashboard">대시보드로 돌아가기</button>
    </div>
  </main>
</template>

<style scoped>
.detail-page {
  position: relative;
  min-height: 100svh;
  overflow: hidden;
  isolation: isolate;
  color: #fff;
}

.detail-background,
.detail-overlay {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
}

.detail-background {
  z-index: -3;
  object-fit: cover;
}

.detail-overlay {
  z-index: -2;
  background:
    radial-gradient(circle at 50% 8%, rgb(128 165 205 / 20%), transparent 40%),
    linear-gradient(180deg, rgb(4 16 35 / 42%), rgb(3 12 27 / 78%));
}

.detail-shell,
.missing-city {
  width: min(calc(100% - 36px), 540px);
  margin: 0 auto;
  padding: 92px 0 42px;
}

.back-button {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 11px 7px 7px;
  border: 1px solid rgb(255 255 255 / 15%);
  border-radius: 999px;
  background: rgb(255 255 255 / 8%);
  color: rgb(255 255 255 / 78%);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

.back-button span {
  font-size: 22px;
  line-height: 0.6;
}

.detail-header {
  display: grid;
  justify-items: center;
  padding: 28px 0 34px;
  text-align: center;
  text-shadow: 0 2px 14px rgb(0 8 22 / 28%);
}

.detail-header p,
.detail-header h1 {
  margin: 0;
}

.detail-header > p:first-child {
  color: rgb(255 255 255 / 66%);
  font-size: 13px;
}

.detail-header h1 {
  font-size: 26px;
  font-weight: 400;
}

.temperature-line {
  display: flex;
  align-items: center;
  gap: 14px;
  margin: 2px 0 -5px;
}

.temperature-line span {
  font-size: 48px;
  filter: drop-shadow(0 5px 12px rgb(0 0 0 / 25%));
}

.temperature-line strong {
  font-size: 62px;
  font-weight: 400;
  letter-spacing: -0.07em;
  line-height: 1;
}

.detail-header .status {
  color: rgb(255 255 255 / 72%);
  font-size: 17px;
}

.summary-card {
  padding: 18px;
}

.card-label,
.summary {
  margin: 0;
}

.card-label,
.metric > span,
.location-card span {
  color: rgb(255 255 255 / 58%);
  font-size: 12px;
}

.summary {
  margin-top: 8px;
  font-size: 15px;
  line-height: 1.65;
}

.metrics-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 12px 0;
}

.metric {
  display: grid;
  min-height: 132px;
  padding: 17px;
}

.metric strong {
  align-self: center;
  font-size: 34px;
  font-weight: 400;
}

.metric p {
  align-self: end;
  margin: 0;
  color: rgb(255 255 255 / 54%);
  font-size: 11px;
}

.location-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px;
}

.location-card div {
  display: grid;
  gap: 4px;
}

.location-card strong {
  font-weight: 500;
}

.location-mark {
  font-size: 28px !important;
}

.missing-city {
  display: grid;
  min-height: 100svh;
  align-content: center;
  justify-items: center;
  text-align: center;
}

.missing-city h1,
.missing-city p {
  margin: 0;
}

.missing-code {
  color: #8fd1ff;
  font-size: 13px;
}

.missing-city button {
  margin-top: 24px;
  padding: 11px 17px;
  border: 0;
  border-radius: 999px;
  background: #fff;
  color: #10213a;
  font: inherit;
  cursor: pointer;
}

@media (max-width: 380px) {
  .metrics-grid {
    grid-template-columns: 1fr;
  }
}
</style>
