import { defineStore } from 'pinia'

export type TemperatureUnit = 'celsius' | 'fahrenheit'

// 여러 페이지가 같은 온도 단위를 공유할 수 있도록 Pinia 전역 저장소로 관리합니다.
export const useConfigStore = defineStore('config', {
  // state: 저장소가 직접 보관하는 원본 상태입니다.
  state: () => ({
    unit: 'celsius' as TemperatureUnit,
  }),

  // getters: state를 이용해 화면에 필요한 값을 계산합니다.
  getters: {
    unitSymbol: (state) => (state.unit === 'celsius' ? '°C' : '°F'),
  },

  // actions: state를 변경하는 동작을 한곳에 모읍니다.
  actions: {
    toggleUnit() {
      this.unit = this.unit === 'celsius' ? 'fahrenheit' : 'celsius'
    },
  },
})
