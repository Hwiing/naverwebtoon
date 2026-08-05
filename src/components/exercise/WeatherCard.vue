<script setup lang="ts">
import { computed } from 'vue'
import { useTemperature } from '../../composables/useTemperature'
import type { CityWeather } from '../../types/weather'

// 카드가 표시할 도시 객체와 현재 선택 여부를 부모로부터 받습니다.
const props = defineProps<{
  city: CityWeather
  selected: boolean
}>()

// 카드 선택과 상세보기는 서로 다른 이벤트로 부모에게 알립니다.
const emit = defineEmits<{
  'select-card': [city: CityWeather]
  'click-detail': [city: CityWeather]
}>()

const { formatTemperature } = useTemperature()

// API의 condition 값을 화면에 표시할 날씨 아이콘으로 변환합니다.
const weatherIcon = computed(() => {
  const icons = {
    sun: '☀️',
    cloud: '☁️',
    rain: '🌧️',
  }

  return icons[props.city.condition]
})
</script>

<template>
  <article
    class="weather-card"
    :class="{ selected }"
    role="button"
    tabindex="0"
    :aria-label="`${city.name} 날씨 선택`"
    @click="emit('select-card', city)"
    @keydown.enter="emit('select-card', city)"
    @keydown.space.prevent="emit('select-card', city)"
  >
    <div class="city-summary">
      <span class="weather-icon" aria-hidden="true">{{ weatherIcon }}</span>
      <div>
        <h3>{{ city.name }}</h3>
        <p>{{ city.baseCity }} · {{ city.status }}</p>
      </div>
    </div>

    <div class="temperature">
      <strong>{{ city.isLoaded ? formatTemperature(city.temp) : '—' }}</strong>
      <span v-if="city.isLoaded">
        최고 {{ formatTemperature(city.high) }} · 최저 {{ formatTemperature(city.low) }}
      </span>
      <span v-else>실시간 날씨 조회 중</span>
    </div>

    <button type="button" :disabled="!city.isLoaded" @click.stop="emit('click-detail', city)">
      상세
    </button>
  </article>
</template>

<style scoped>
.weather-card {
  position: relative;
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px 1 8px;
  width: 100%;
  min-width: 0;
  padding: 18px;
  border: 1px solid rgb(255 255 255 / 12%);
  border-radius: 18px;
  background: rgb(255 255 255 / 7%);
  color: #fff;
  cursor: pointer;
  scroll-snap-align: start;
  transition:
    background-color 0.2s,
    border-color 0.2s,
    transform 0.2s;
}

.weather-card:hover,
.weather-card:focus-visible,
.weather-card.selected {
  border-color: rgb(255 255 255 / 38%);
  background: rgb(255 255 255 / 14%);
  outline: none;
  transform: translateY(-2px);
}

.weather-card.selected::before {
  position: absolute;
  top: 12px;
  right: 12px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 0 10px rgb(255 255 255 / 80%);
  content: '';
}

.city-summary {
  display: flex;
  align-items: center;
  gap: 10px;
}

.weather-icon {
  font-size: 26px;
  filter: drop-shadow(0 2px 5px rgb(0 0 0 / 20%));
}

h3,
p {
  margin: 0;
}

h3 {
  font-size: 14px;
  font-weight: 500;
  white-space: nowrap;
}

p,
.temperature span {
  color: rgb(255 255 255 / 62%);
  font-size: 12px;
}

.temperature {
  display: grid;
  justify-items: end;
  padding-right: 14px;
}

.temperature strong {
  font-size: 21px;
  font-weight: 400;
  line-height: 1;
}

button {
  grid-column: 1 / -1;
  justify-self: start;
  padding: 5px 10px;
  border: 1px solid rgb(255 255 255 / 16%);
  border-radius: 999px;
  background: rgb(255 255 255 / 8%);
  color: rgb(255 255 255 / 72%);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}

button:hover,
button:focus-visible {
  background: rgb(255 255 255 / 18%);
  color: #fff;
  outline: none;
}

button:disabled {
  cursor: wait;
  opacity: 0.5;
}
</style>
