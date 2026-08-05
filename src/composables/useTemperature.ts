import { useConfigStore } from '../stores/configStore'

// 메인과 상세 페이지에서 중복되는 온도 변환 로직을 재사용하는 Composable입니다.
export const useTemperature = () => {
  const configStore = useConfigStore()

  // API와 목업의 원본 온도는 항상 섭씨로 두고, 표시할 때만 선택 단위로 변환합니다.
  const convertTemperature = (celsius: number) => {
    if (configStore.unit === 'fahrenheit') {
      return Math.round((celsius * 9) / 5 + 32)
    }

    return Math.round(celsius)
  }

  // 숫자 변환과 단위 기호 결합을 한 번에 처리합니다.
  const formatTemperature = (celsius: number) => {
    return `${convertTemperature(celsius)}${configStore.unitSymbol}`
  }

  return {
    convertTemperature,
    formatTemperature,
  }
}
