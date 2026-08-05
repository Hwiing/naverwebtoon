// 배경 영상과 아이콘 선택에 사용하는 날씨 상태를 세 종류로 제한합니다.
export type WeatherCondition = 'sun' | 'cloud' | 'rain'

// API를 요청하기 위해 필요한 지역 기본 정보입니다.
export interface WeatherLocation {
  id: string
  name: string
  baseCity: string
  latitude: number
  longitude: number
}

// 지역 기본 정보에 현재 날씨와 데이터 출처를 더한 카드용 구조입니다.
export interface CityWeather extends WeatherLocation {
  temp: number
  status: string
  high: number
  low: number
  condition: WeatherCondition
  rainChance: number
  updatedAt: string
  isLoaded: boolean
  source: 'open-meteo' | 'mock'
}

// 시간별 예보 한 칸의 구조입니다.
export interface HourlyForecast {
  time: string
  icon: string
  temp: number
  rainChance: number
}

// 10일 예보 한 행과 온도 범위 막대의 위치를 나타냅니다.
export interface DailyForecast {
  day: string
  icon: string
  rainChance: number
  low: number
  high: number
  rangeStart: number
  rangeEnd: number
}

// 도시 카드, 시간별 예보, 일별 예보를 하나로 묶은 최종 화면 데이터입니다.
export interface LocationForecast {
  city: CityWeather
  hourly: HourlyForecast[]
  daily: DailyForecast[]
}
