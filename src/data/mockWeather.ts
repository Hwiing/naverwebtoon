import type { DailyForecast, HourlyForecast, LocationForecast } from '../types/weather'

// 반복되는 시간별 목업 객체를 입력 배열로부터 생성합니다.
const createHourlyForecast = (
  icon: string,
  temperatures: number[],
  rainChances: number[],
): HourlyForecast[] => {
  const times = ['현재', '오후 6시', '오후 7시', '오후 8시', '오후 9시', '오후 10시', '오후 11시', '오전 12시']

  return times.map((time, index) => ({
    time,
    icon,
    temp: temperatures[index]!,
    rainChance: rainChances[index]!,
  }))
}

// 최저·최고 기온을 비교해 각 날짜의 온도 막대 위치까지 계산합니다.
const createDailyForecast = (
  icons: string[],
  lows: number[],
  highs: number[],
  rainChances: number[],
): DailyForecast[] => {
  const days = ['오늘', '화', '수', '목', '금', '토', '일', '월', '화', '수']
  const overallLow = Math.min(...lows)
  const overallHigh = Math.max(...highs)
  const temperatureSpan = Math.max(1, overallHigh - overallLow)

  return days.map((day, index) => ({
    day,
    icon: icons[index]!,
    rainChance: rainChances[index]!,
    low: lows[index]!,
    high: highs[index]!,
    rangeStart: ((lows[index]! - overallLow) / temperatureSpan) * 100,
    rangeEnd: ((highs[index]! - overallLow) / temperatureSpan) * 100,
  }))
}

// API 호출 없이 항상 표시할 뉴욕과 중국의 학습용 고정 예보입니다.
export const mockForecasts: LocationForecast[] = [
  {
    city: {
      id: 'mock-new-york',
      name: '뉴욕',
      baseCity: '비 오는 날 · 목업',
      latitude: 40.71,
      longitude: -74.01,
      temp: 18,
      status: '비',
      high: 20,
      low: 16,
      condition: 'rain',
      rainChance: 90,
      updatedAt: '',
      isLoaded: true,
      source: 'mock',
    },
    hourly: createHourlyForecast(
      '🌧️',
      [18, 18, 17, 17, 16, 16, 16, 15],
      [90, 90, 85, 80, 80, 75, 70, 65],
    ),
    daily: createDailyForecast(
      ['🌧️', '🌧️', '🌦️', '☁️', '⛅', '☀️', '⛅', '🌧️', '🌦️', '☁️'],
      [16, 15, 14, 15, 16, 17, 18, 17, 16, 15],
      [20, 19, 21, 22, 23, 25, 24, 22, 21, 20],
      [90, 85, 65, 30, 20, 10, 20, 75, 60, 30],
    ),
  },
  {
    city: {
      id: 'mock-china',
      name: '중국',
      baseCity: '베이징 · 목업',
      latitude: 39.9,
      longitude: 116.4,
      temp: 21,
      status: '흐림',
      high: 24,
      low: 17,
      condition: 'cloud',
      rainChance: 35,
      updatedAt: '',
      isLoaded: true,
      source: 'mock',
    },
    hourly: createHourlyForecast(
      '☁️',
      [21, 21, 20, 20, 19, 19, 18, 18],
      [35, 35, 30, 30, 25, 25, 20, 20],
    ),
    daily: createDailyForecast(
      ['☁️', '☁️', '⛅', '🌦️', '☁️', '⛅', '☀️', '☀️', '⛅', '☁️'],
      [17, 16, 17, 18, 18, 19, 20, 19, 18, 17],
      [24, 23, 25, 24, 25, 27, 29, 28, 26, 25],
      [35, 30, 20, 55, 30, 20, 10, 10, 20, 30],
    ),
  },
]
