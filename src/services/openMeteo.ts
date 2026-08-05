import axios from 'axios'
import type {
  DailyForecast,
  HourlyForecast,
  LocationForecast,
  WeatherCondition,
  WeatherLocation,
} from '../types/weather'

// 배포 환경마다 API 주소와 키를 바꿀 수 있으며, 무료 API는 키 없이 동작합니다.
const OPEN_METEO_BASE_URL =
  import.meta.env.VITE_OPEN_METEO_BASE_URL || 'https://api.open-meteo.com/v1'
const OPEN_METEO_API_KEY = import.meta.env.VITE_OPEN_METEO_API_KEY?.trim()

// 공통 주소와 제한 시간을 가진 Axios 인스턴스를 한 번 만들어 모든 요청에서 재사용합니다.
const openMeteoApi = axios.create({
  baseURL: OPEN_METEO_BASE_URL,
  timeout: 10_000,
})

// Open-Meteo 원본 JSON 중 이 프로젝트에서 사용하는 필드만 타입으로 선언합니다.
interface OpenMeteoResponse {
  current: {
    time: string
    temperature_2m: number
    weather_code: number
  }
  hourly: {
    time: string[]
    temperature_2m: number[]
    precipitation_probability: number[]
    weather_code: number[]
  }
  daily: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_probability_max: number[]
  }
}

// WMO 날씨 코드를 화면용 한글 상태, 배경 조건, 아이콘으로 변환합니다.
const describeWeatherCode = (code: number) => {
  if (code === 0) return { status: '맑음', condition: 'sun' as const, icon: '☀️' }
  if (code === 1) return { status: '대체로 맑음', condition: 'sun' as const, icon: '🌤️' }
  if (code === 2) return { status: '구름 조금', condition: 'cloud' as const, icon: '⛅' }
  if (code === 3) return { status: '흐림', condition: 'cloud' as const, icon: '☁️' }
  if ([45, 48].includes(code)) return { status: '안개', condition: 'cloud' as const, icon: '🌫️' }
  if ([51, 53, 55, 56, 57].includes(code)) {
    return { status: '이슬비', condition: 'rain' as const, icon: '🌦️' }
  }
  if ([61, 63, 65, 66, 67].includes(code)) {
    return { status: '비', condition: 'rain' as const, icon: '🌧️' }
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return { status: '눈', condition: 'cloud' as const, icon: '🌨️' }
  }
  if ([80, 81, 82].includes(code)) {
    return { status: '소나기', condition: 'rain' as const, icon: '🌦️' }
  }
  if ([95, 96, 99].includes(code)) {
    return { status: '뇌우', condition: 'rain' as const, icon: '⛈️' }
  }

  return { status: '날씨 정보 없음', condition: 'cloud' as const, icon: '☁️' }
}

// API의 ISO 시간 문자열을 사용자가 읽기 쉬운 오전·오후 표기로 바꿉니다.
const formatHour = (isoTime: string) => {
  const hour = Number(isoTime.slice(11, 13))
  if (hour === 0) return '오전 12시'
  if (hour < 12) return `오전 ${hour}시`
  if (hour === 12) return '오후 12시'
  return `오후 ${hour - 12}시`
}

// 첫 날짜는 '오늘', 이후 날짜는 한국어 요일로 표시합니다.
const formatDay = (isoDate: string, index: number) => {
  if (index === 0) return '오늘'

  return new Intl.DateTimeFormat('ko-KR', {
    weekday: 'short',
    timeZone: 'Asia/Seoul',
  }).format(new Date(`${isoDate}T00:00:00+09:00`))
}

// 시간별 배열에서 API가 알려준 현재 시각과 가장 가까운 위치를 찾습니다.
const getCurrentHourIndex = (times: string[], currentTime: string) => {
  const currentHour = `${currentTime.slice(0, 13)}:00`
  const exactIndex = times.indexOf(currentHour)
  if (exactIndex >= 0) return exactIndex

  return Math.max(0, times.findIndex((time) => time > currentTime) - 1)
}

// 긴 시간별 API 배열에서 현재부터 다음 7시간까지의 화면용 데이터만 만듭니다.
const buildHourlyForecast = (data: OpenMeteoResponse): HourlyForecast[] => {
  const currentIndex = getCurrentHourIndex(data.hourly.time, data.current.time)
  const nextHourIndex = Math.min(currentIndex + 1, data.hourly.time.length - 1)
  const currentWeather = describeWeatherCode(data.current.weather_code)
  const forecast: HourlyForecast[] = [
    {
      time: '현재',
      icon: currentWeather.icon,
      temp: Math.round(data.current.temperature_2m),
      rainChance: data.hourly.precipitation_probability[currentIndex] ?? 0,
    },
  ]

  for (let index = nextHourIndex; index < Math.min(nextHourIndex + 7, data.hourly.time.length); index += 1) {
    forecast.push({
      time: formatHour(data.hourly.time[index]!),
      icon: describeWeatherCode(data.hourly.weather_code[index] ?? 3).icon,
      temp: Math.round(data.hourly.temperature_2m[index] ?? data.current.temperature_2m),
      rainChance: data.hourly.precipitation_probability[index] ?? 0,
    })
  }

  return forecast
}

// 10일 최저·최고 기온과 온도 막대의 상대 위치를 계산합니다.
const buildDailyForecast = (data: OpenMeteoResponse): DailyForecast[] => {
  const lows = data.daily.temperature_2m_min
  const highs = data.daily.temperature_2m_max
  const overallLow = Math.min(...lows)
  const overallHigh = Math.max(...highs)
  const temperatureSpan = Math.max(1, overallHigh - overallLow)

  return data.daily.time.map((date, index) => {
    const low = Math.round(lows[index] ?? overallLow)
    const high = Math.round(highs[index] ?? overallHigh)

    return {
      day: formatDay(date, index),
      icon: describeWeatherCode(data.daily.weather_code[index] ?? 3).icon,
      rainChance: data.daily.precipitation_probability_max[index] ?? 0,
      low,
      high,
      rangeStart: ((low - overallLow) / temperatureSpan) * 100,
      rangeEnd: ((high - overallLow) / temperatureSpan) * 100,
    }
  })
}

// 실제 응답이 도착하기 전에 카드 구조를 먼저 표시하기 위한 초기 객체입니다.
export const createLoadingCity = (location: WeatherLocation) => ({
  ...location,
  temp: 0,
  status: '불러오는 중',
  high: 0,
  low: 0,
  condition: 'cloud' as WeatherCondition,
  rainChance: 0,
  updatedAt: '',
  isLoaded: false,
  source: 'open-meteo' as const,
})

export const fetchLocationForecast = async (
  location: WeatherLocation,
  signal?: AbortSignal,
): Promise<LocationForecast> => {
  // Axios가 params 객체를 URL 쿼리 문자열로 직렬화합니다.
  const params: Record<string, string> = {
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: 'temperature_2m,weather_code',
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'Asia/Seoul',
    forecast_days: '10',
  }

  if (OPEN_METEO_API_KEY) {
    params.apikey = OPEN_METEO_API_KEY
  }

  let data: OpenMeteoResponse

  // 제네릭으로 response.data의 구조를 지정하고 AbortSignal도 Axios에 전달합니다.
  try {
    const response = await openMeteoApi.get<OpenMeteoResponse>('/forecast', {
      params,
      signal,
    })
    data = response.data
  } catch (error) {
    // Axios 오류만 골라 HTTP 상태를 사용자 친화적인 오류 메시지에 포함합니다.
    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      const statusMessage = status ? ` (${status})` : ''
      throw new Error(`${location.name} 날씨 요청 실패${statusMessage}`, { cause: error })
    }

    throw error
  }

  const currentWeather = describeWeatherCode(data.current.weather_code)
  const currentHourIndex = getCurrentHourIndex(data.hourly.time, data.current.time)

  // 외부 API 구조를 컴포넌트가 바로 사용할 프로젝트 내부 구조로 변환합니다.
  return {
    city: {
      ...location,
      temp: Math.round(data.current.temperature_2m),
      status: currentWeather.status,
      high: Math.round(data.daily.temperature_2m_max[0] ?? data.current.temperature_2m),
      low: Math.round(data.daily.temperature_2m_min[0] ?? data.current.temperature_2m),
      condition: currentWeather.condition,
      rainChance: data.hourly.precipitation_probability[currentHourIndex] ?? 0,
      updatedAt: data.current.time,
      isLoaded: true,
      source: 'open-meteo',
    },
    hourly: buildHourlyForecast(data),
    daily: buildDailyForecast(data),
  }
}
