import type {
  DailyForecast,
  HourlyForecast,
  LocationForecast,
  WeatherCondition,
  WeatherLocation,
} from '../types/weather'

const OPEN_METEO_ENDPOINT = 'https://api.open-meteo.com/v1/forecast'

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

const formatHour = (isoTime: string) => {
  const hour = Number(isoTime.slice(11, 13))
  if (hour === 0) return '오전 12시'
  if (hour < 12) return `오전 ${hour}시`
  if (hour === 12) return '오후 12시'
  return `오후 ${hour - 12}시`
}

const formatDay = (isoDate: string, index: number) => {
  if (index === 0) return '오늘'

  return new Intl.DateTimeFormat('ko-KR', {
    weekday: 'short',
    timeZone: 'Asia/Seoul',
  }).format(new Date(`${isoDate}T00:00:00+09:00`))
}

const getCurrentHourIndex = (times: string[], currentTime: string) => {
  const currentHour = `${currentTime.slice(0, 13)}:00`
  const exactIndex = times.indexOf(currentHour)
  if (exactIndex >= 0) return exactIndex

  return Math.max(0, times.findIndex((time) => time > currentTime) - 1)
}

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
  const params = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: 'temperature_2m,weather_code',
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'Asia/Seoul',
    forecast_days: '10',
  })
  const response = await fetch(`${OPEN_METEO_ENDPOINT}?${params}`, { signal })

  if (!response.ok) {
    throw new Error(`${location.name} 날씨 요청 실패 (${response.status})`)
  }

  const data = (await response.json()) as OpenMeteoResponse
  const currentWeather = describeWeatherCode(data.current.weather_code)
  const currentHourIndex = getCurrentHourIndex(data.hourly.time, data.current.time)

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
