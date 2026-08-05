<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import cloudVideo from '../assets/cloud.mp4'
import rainVideo from '../assets/rain.mp4'
import sunVideo from '../assets/sun.mp4'
import BaseDashboardCard from '../components/exercise/BaseDashboardCard.vue'
import SearchBar from '../components/exercise/SearchBar.vue'
import WeatherCard from '../components/exercise/WeatherCard.vue'
import { useTemperature } from '../composables/useTemperature'
import { mockForecasts } from '../data/mockWeather'
import { createLoadingCity, fetchLocationForecast } from '../services/openMeteo'
import type {
  CityWeather,
  LocationForecast,
  WeatherCondition,
  WeatherLocation,
} from '../types/weather'

const router = useRouter()
const { formatTemperature } = useTemperature()

// 화면에서 직접 변하는 검색어, 선택 도시, 로딩·오류 상태입니다.
const searchQuery = ref('')
const selectedCityId = ref('gyeonggi')
const selectedCityInfo = ref('실시간 날씨 정보를 불러오고 있습니다.')
const isLoading = ref(false)
const apiError = ref('')
// 도시 ID를 key로 사용해 시간별·일별 예보를 빠르게 꺼낼 수 있게 저장합니다.
const forecastByLocation = ref<Record<string, LocationForecast>>(
  Object.fromEntries(mockForecasts.map((forecast) => [forecast.city.id, forecast])),
)
// 새 요청이나 페이지 이탈 시 진행 중인 Axios 요청을 취소하기 위해 보관합니다.
let requestController: AbortController | null = null

// Open-Meteo에서 실시간으로 조회할 국내 지역과 기준 좌표입니다.
const locations: WeatherLocation[] = [
  {
    id: 'gyeonggi',
    name: '경기도',
    baseCity: '수원시 기준',
    latitude: 37.27,
    longitude: 127.0,
  },
  {
    id: 'chungbuk',
    name: '충청북도',
    baseCity: '청주시 기준',
    latitude: 36.63,
    longitude: 127.49,
  },
  {
    id: 'gyeongnam',
    name: '경상남도',
    baseCity: '창원시 기준',
    latitude: 35.23,
    longitude: 128.68,
  },
]

// API 응답 전에는 로딩용 도시를, 해외 도시는 목업 데이터를 사용합니다.
const weatherList = ref<CityWeather[]>([
  ...locations.map(createLoadingCity),
  ...mockForecasts.map((forecast) => forecast.city),
])

// computed는 관련 ref가 바뀔 때 선택 도시를 자동으로 다시 계산합니다.
const selectedCity = computed(() => {
  return weatherList.value.find((city) => city.id === selectedCityId.value) ?? weatherList.value[0]!
})

const filteredWeatherList = computed(() => {
  const query = searchQuery.value.trim()
  return weatherList.value.filter((city) => city.name.includes(query))
})

// 선택된 도시의 날씨 상태에 따라 배경 영상을 교체합니다.
const videoByCondition: Record<WeatherCondition, string> = {
  cloud: cloudVideo,
  rain: rainVideo,
  sun: sunVideo,
}

const backgroundVideo = computed(() => videoByCondition[selectedCity.value.condition])

// 선택 도시의 예보 객체에서 템플릿이 사용할 배열만 안전하게 꺼냅니다.
const selectedForecast = computed(() => forecastByLocation.value[selectedCityId.value])
const hourlyForecast = computed(() => selectedForecast.value?.hourly ?? [])
const dailyForecast = computed(() => selectedForecast.value?.daily ?? [])

// 현재 상태와 이후 강수확률을 바탕으로 카드 상단 안내 문구를 만듭니다.
const forecastNotice = computed(() => {
  if (!selectedCity.value.isLoaded) return 'Open-Meteo에서 예보를 불러오는 중입니다'
  if (selectedCity.value.condition === 'rain') return '현재 비가 내리고 있습니다'
  const rainyHour = hourlyForecast.value.slice(1).find((hour) => hour.rainChance >= 50)
  if (rainyHour) return `${rainyHour.time}경 비가 예상됩니다`
  if (selectedCity.value.condition === 'sun') return '당분간 맑은 날씨가 이어집니다'
  return '당분간 큰 비 소식은 없습니다'
})

const lastUpdatedLabel = computed(() => {
  if (selectedCity.value.source === 'mock') return '목업 데이터'
  if (!selectedCity.value.updatedAt) return '업데이트 대기 중'
  const time = selectedCity.value.updatedAt.slice(11, 16)
  return `${time} 기준 업데이트`
})

// 학습용 watch 예시: 상태 안내 문구가 바뀔 때마다 콘솔에 기록합니다.
watch(selectedCityInfo, (newInfo) => {
  console.log(`👁️ [watch 감지] 상태 바 문구가 업데이트되었습니다 -> "${newInfo}"`)
})

const updateSearchQuery = (value: string) => {
  searchQuery.value = value
}

// 자식 WeatherCard가 올려보낸 도시를 선택하고 화면을 상단으로 이동합니다.
const selectCity = (city: CityWeather) => {
  selectedCityId.value = city.id
  selectedCityInfo.value = `${city.name}의 날씨로 변경되었습니다.`
  searchQuery.value = ''
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

const showDetail = (city: CityWeather) => {
  void router.push(`/weather/${city.id}`)
}

// 세 지역을 동시에 요청하고, 성공한 지역만 화면 데이터에 반영합니다.
const loadWeather = async () => {
  // 중복 호출이 시작되면 이전 요청을 중단해 늦은 응답이 새 상태를 덮지 않게 합니다.
  requestController?.abort()
  const controller = new AbortController()
  requestController = controller
  isLoading.value = true
  apiError.value = ''

  const results = await Promise.allSettled(
    locations.map((location) => fetchLocationForecast(location, controller.signal)),
  )
  if (controller.signal.aborted) return
  const failedLocations: string[] = []

  // allSettled를 사용했으므로 일부 지역 실패와 성공을 각각 처리할 수 있습니다.
  results.forEach((result, index) => {
    const location = locations[index]!
    if (result.status === 'fulfilled') {
      forecastByLocation.value[location.id] = result.value
      const cityIndex = weatherList.value.findIndex((city) => city.id === location.id)
      if (cityIndex >= 0) weatherList.value[cityIndex] = result.value.city
    } else if (result.reason?.name !== 'AbortError') {
      failedLocations.push(location.name)
    }
  })

  if (failedLocations.length > 0) {
    apiError.value = `${failedLocations.join(', ')} 날씨를 불러오지 못했습니다.`
  } else {
    selectedCityInfo.value = `${selectedCity.value.name} 실시간 날씨`
  }

  isLoading.value = false
}

// 화면 진입 시 데이터를 받고, 이탈 시 아직 진행 중인 네트워크 요청을 정리합니다.
onMounted(loadWeather)
onBeforeUnmount(() => requestController?.abort())
</script>

<template>
  <main class="weather-page">
    <video
      :key="backgroundVideo"
      class="weather-background"
      autoplay
      muted
      loop
      playsinline
      aria-hidden="true"
    >
      <source :src="backgroundVideo" type="video/mp4" />
    </video>
    <div class="background-overlay" aria-hidden="true"></div>

    <div class="weather-shell">
      <header class="current-weather">
        <div class="location-label">
          <span aria-hidden="true">⌖</span>
          {{ selectedCity.baseCity }}
          
          <button
            v-if="selectedCity.source === 'open-meteo'"
            type="button"
            class="refresh-button"
            :disabled="isLoading"
            aria-label="실시간 날씨 새로고침"
            @click="loadWeather"
          >
            ↻
          </button>
        </div>
        <br/>
        <h1>{{ selectedCity.name }}</h1>
        <p class="current-temperature">
          {{ selectedCity.isLoaded ? formatTemperature(selectedCity.temp) : '—' }}
        </p>
        <br/>
        <p class="condition">{{ selectedCity.status }}</p>
        <p v-if="selectedCity.isLoaded" class="high-low">
          최고 {{ formatTemperature(selectedCity.high) }} · 최저
          {{ formatTemperature(selectedCity.low) }}
        </p>
        <p v-else class="high-low">Open-Meteo 연결 중</p>
      </header>

      <BaseDashboardCard class="search-panel">
        <SearchBar :search-query="searchQuery" @update-search="updateSearchQuery" />

        <div class="city-results" aria-label="도시 목록">
          <WeatherCard
            v-for="weatherItem in filteredWeatherList"
            :key="weatherItem.id"
            :city="weatherItem"
            :selected="weatherItem.id === selectedCity.id"
            @select-card="selectCity"
            @click-detail="showDetail"
          />

          <p v-if="filteredWeatherList.length === 0" class="empty-message">
            일치하는 도시가 없습니다.
          </p>
        </div>
      </BaseDashboardCard>

      <BaseDashboardCard>
        <div class="hourly-forecast">
          <p class="forecast-notice">{{ forecastNotice }}</p>

          <div v-if="hourlyForecast.length > 0" class="hourly-list" aria-label="시간대별 날씨">
            <div v-for="hour in hourlyForecast" :key="hour.time" class="hourly-item">
              <span class="hour-time">{{ hour.time }}</span>
              <span class="hour-icon" aria-hidden="true">{{ hour.icon }}</span>
              <span class="rain-chance">{{ hour.rainChance }}%</span>
              <strong>{{ formatTemperature(hour.temp) }}</strong>
            </div>
          </div>
          <p v-else class="loading-message">시간대별 예보를 준비하고 있습니다.</p>
        </div>
      </BaseDashboardCard>

      <BaseDashboardCard>
        <div class="daily-forecast">
          <h2><span class="calendar-icon" aria-hidden="true"></span>10일간의 일기예보</h2>

          <div v-if="dailyForecast.length > 0" class="daily-list">
            <div
              v-for="(day, index) in dailyForecast"
              :key="`${selectedCity.id}-${index}`"
              class="daily-row"
            >
              <strong class="day-name">{{ day.day }}</strong>
              <div class="daily-condition">
                <span class="daily-icon" aria-hidden="true">{{ day.icon }}</span>
                <span class="rain-chance">{{ day.rainChance }}%</span>
              </div>
              <span class="low-temp">{{ formatTemperature(day.low) }}</span>
              <div class="temperature-track" aria-hidden="true">
                <span
                  class="temperature-range"
                  :style="{
                    left: `${day.rangeStart}%`,
                    width: `${day.rangeEnd - day.rangeStart}%`,
                  }"
                ></span>
              </div>
              <span class="high-temp">{{ formatTemperature(day.high) }}</span>
            </div>
          </div>
          <p v-else class="loading-message">10일 예보를 준비하고 있습니다.</p>
        </div>
      </BaseDashboardCard>

      <footer class="weather-footer">
        <span class="footer-dot"></span>
        <p aria-live="polite">
          <template v-if="apiError">{{ apiError }}</template>
          <template v-else>
            {{ selectedCityInfo }} · {{ lastUpdatedLabel }}
            <template v-if="selectedCity.source === 'open-meteo'">
              · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
            </template>
          </template>
        </p>
        <button type="button" aria-label="현재 도시 상세 정보" @click="showDetail(selectedCity)">
          ⓘ
        </button>
      </footer>
    </div>
  </main>
</template>

<style scoped>
.weather-page {
  position: relative;
  min-height: 100svh;
  overflow: hidden;
  isolation: isolate;
  color: #fff;
}

.weather-background,
.background-overlay {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
}

.weather-background {
  z-index: -3;
  object-fit: cover;
}

.background-overlay {
  z-index: -2;
  background:
    radial-gradient(circle at 50% 5%, rgb(119 149 184 / 20%), transparent 37%),
    linear-gradient(180deg, rgb(5 17 35 / 35%) 0%, rgb(4 15 32 / 52%) 45%, rgb(2 10 24 / 76%) 100%);
  pointer-events: none;
}

.weather-shell {
  display: grid;
  gap: 16px;
  width: min(100%, 480px);
  margin: 0 auto;
  padding: max(92px, calc(env(safe-area-inset-top) + 76px)) 18px
    max(26px, env(safe-area-inset-bottom));
}

.current-weather {
  display: grid;
  justify-items: center;
  padding: 10px 0 28px;
  text-align: center;
  text-shadow: 0 2px 12px rgb(0 10 28 / 24%);
}

.location-label {
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0 0 2px;
  color: rgb(255 255 255 / 72%);
  font-size: 12px;
  letter-spacing: 0.04em;
}

.refresh-button {
  display: grid;
  width: 22px;
  height: 22px;
  margin-left: 3px;
  padding: 0;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 18%);
  border-radius: 50%;
  background: rgb(255 255 255 / 8%);
  color: inherit;
  font: inherit;
  font-size: 15px;
  cursor: pointer;
}

.refresh-button:disabled {
  cursor: wait;
  opacity: 0.5;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.current-weather h1 {
  margin: 0;
  font-size: clamp(22px, 5.6vw, 28px);
  font-weight: 400;
  letter-spacing: -0.035em;
  line-height: 1.2;
}

.current-temperature {
  margin: -2px 0 -8px;
  font-size: clamp(74px, 19.5vw, 88px);
  font-weight: 400;
  letter-spacing: -0.075em;
  line-height: 1;
}

.condition,
.high-low {
  margin: 0;
  font-size: 17px;
  line-height: 1.45;
}

.condition {
  color: rgb(255 255 255 / 76%);
}

.high-low {
  font-weight: 500;
}

.search-panel {
  padding: 0 0 14px;
}

.city-results {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-height: 200px;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 2px 14px 3px;
  overscroll-behavior: contain;
  scrollbar-color: rgb(255 255 255 / 24%) transparent;
  scrollbar-width: thin;
  scroll-snap-type: y proximity;
}

.hourly-list::-webkit-scrollbar {
  display: none;
}

.city-results::-webkit-scrollbar {
  width: 5px;
}

.city-results::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: rgb(255 255 255 / 24%);
}

.empty-message {
  width: 100%;
  margin: 8px 0 2px;
  color: rgb(255 255 255 / 64%);
  text-align: center;
}

.hourly-forecast {
  padding: 0 0 18px;
}

.forecast-notice {
  margin: 0;
  padding: 17px 18px 14px;
  border-bottom: 1px solid rgb(255 255 255 / 12%);
  font-size: 15px;
}

.hourly-list {
  display: flex;
  gap: 22px;
  overflow-x: auto;
  padding: 18px 18px 2px;
  scrollbar-width: none;
}

.loading-message {
  margin: 0;
  padding: 26px 18px;
  color: rgb(255 255 255 / 58%);
  font-size: 13px;
  text-align: center;
}

.hourly-item {
  display: grid;
  flex: 0 0 46px;
  justify-items: center;
  gap: 7px;
}

.hour-time {
  min-width: max-content;
  font-size: 12px;
  font-weight: 500;
}

.hour-icon,
.daily-icon {
  font-size: 25px;
  filter: drop-shadow(0 2px 5px rgb(0 0 0 / 24%));
}

.rain-chance {
  color: #78c8ff;
  font-size: 11px;
  font-weight: 500;
}

.hourly-item strong {
  font-size: 17px;
  font-weight: 500;
}

.daily-forecast h2 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  padding: 15px 18px 12px;
  border-bottom: 1px solid rgb(255 255 255 / 12%);
  color: rgb(255 255 255 / 60%);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0.04em;
}

.calendar-icon {
  position: relative;
  width: 13px;
  height: 12px;
  border: 1px solid currentcolor;
  border-radius: 3px;
}

.calendar-icon::before {
  position: absolute;
  top: 3px;
  left: 0;
  width: 100%;
  height: 1px;
  background: currentcolor;
  content: '';
}

.daily-list {
  padding: 0 18px;
}

.daily-row {
  display: grid;
  grid-template-columns: 44px 48px 28px minmax(86px, 1fr) 28px;
  align-items: center;
  gap: 8px;
  min-height: 52px;
  border-bottom: 1px solid rgb(255 255 255 / 10%);
}

.daily-row:last-child {
  border-bottom: 0;
}

.day-name {
  font-size: 15px;
  font-weight: 500;
  text-align: center;
}

.daily-condition {
  display: grid;
  justify-items: center;
  line-height: 1;
}

.daily-icon {
  font-size: 20px;
}

.low-temp,
.high-temp {
  color: rgb(255 255 255 / 58%);
  text-align: right;
  font-size : 10px
}

.high-temp {
  color: #fff;
}

.temperature-track {
  position: relative;
  height: 4px;
  overflow: hidden;
  border-radius: 999px;
  background: rgb(255 255 255 / 15%);
}

.temperature-range {
  position: absolute;
  top: 0;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #78bfff, #a8d56f 48%, #ffd060 100%);
  box-shadow: 0 0 8px rgb(123 194 255 / 22%);
}

.weather-footer {
  display: grid;
  grid-template-columns: 24px 1fr 30px;
  align-items: center;
  min-height: 48px;
  padding: 2px 5px;
  color: rgb(255 255 255 / 62%);
  font-size: 12px;
  text-align: center;
}

.weather-footer p {
  margin: 0;
}

.weather-footer a {
  color: inherit;
  text-underline-offset: 2px;
}

.footer-dot {
  width: 5px;
  height: 5px;
  margin: auto;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 0 4px rgb(255 255 255 / 12%);
}

.weather-footer button {
  border: 0;
  background: transparent;
  color: rgb(255 255 255 / 76%);
  font: inherit;
  font-size: 20px;
  cursor: pointer;
}

@media (min-width: 760px) {
  .weather-shell {
    padding-top: 104px;
    padding-bottom: 42px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .weather-background {
    display: none;
  }

  .weather-page {
    background: linear-gradient(180deg, #425876, #0a1930 62%, #050d1b);
  }
}
</style>
