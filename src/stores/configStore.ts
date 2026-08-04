import { defineStore } from 'pinia'

export type TemperatureUnit = 'celsius' | 'fahrenheit'

export const useConfigStore = defineStore('config', {
  state: () => ({
    unit: 'celsius' as TemperatureUnit,
  }),

  getters: {
    unitSymbol: (state) => (state.unit === 'celsius' ? '°C' : '°F'),
  },

  actions: {
    toggleUnit() {
      this.unit = this.unit === 'celsius' ? 'fahrenheit' : 'celsius'
    },
  },
})
