export type WeatherCondition = 'sun' | 'cloud' | 'rain'

export interface WeatherLocation {
  id: string
  name: string
  baseCity: string
  latitude: number
  longitude: number
}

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

export interface HourlyForecast {
  time: string
  icon: string
  temp: number
  rainChance: number
}

export interface DailyForecast {
  day: string
  icon: string
  rainChance: number
  low: number
  high: number
  rangeStart: number
  rangeEnd: number
}

export interface LocationForecast {
  city: CityWeather
  hourly: HourlyForecast[]
  daily: DailyForecast[]
}
