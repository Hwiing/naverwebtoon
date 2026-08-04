import { useConfigStore } from '../stores/configStore'

export const useTemperature = () => {
  const configStore = useConfigStore()

  const convertTemperature = (celsius: number) => {
    if (configStore.unit === 'fahrenheit') {
      return Math.round((celsius * 9) / 5 + 32)
    }

    return Math.round(celsius)
  }

  const formatTemperature = (celsius: number) => {
    return `${convertTemperature(celsius)}${configStore.unitSymbol}`
  }

  return {
    convertTemperature,
    formatTemperature,
  }
}
