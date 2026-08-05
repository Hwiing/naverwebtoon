import type { WeatherCondition } from '../types/weather'

// 상세 페이지 한 곳에서 표시할 도시 기상 정보의 구조입니다.
export interface CityDetailMock {
  id: string
  name: string
  baseCity: string
  coordinates: string
  temp: number
  status: string
  high: number
  low: number
  feelsLike: number
  humidity: number
  windSpeed: number
  pressure: number
  visibility: number
  rainChance: number
  condition: WeatherCondition
  icon: string
  summary: string
}

// route의 cityId와 id를 비교해 선택하는 학습용 상세 데이터입니다.
export const cityDetailMocks: CityDetailMock[] = [
  {
    id: 'gyeonggi',
    name: '경기도',
    baseCity: '수원시 기준',
    coordinates: '37.27°N, 127.00°E',
    temp: 31,
    status: '맑음',
    high: 34,
    low: 24,
    feelsLike: 33,
    humidity: 62,
    windSpeed: 2.8,
    pressure: 1007,
    visibility: 18,
    rainChance: 10,
    condition: 'sun',
    icon: '☀️',
    summary: '대체로 맑고 무더운 날씨가 이어집니다. 한낮 야외 활동 시 충분한 수분 섭취가 필요합니다.',
  },
  {
    id: 'chungbuk',
    name: '충청북도',
    baseCity: '청주시 기준',
    coordinates: '36.63°N, 127.49°E',
    temp: 30,
    status: '구름 조금',
    high: 33,
    low: 23,
    feelsLike: 32,
    humidity: 66,
    windSpeed: 2.2,
    pressure: 1006,
    visibility: 16,
    rainChance: 20,
    condition: 'cloud',
    icon: '⛅',
    summary: '가끔 구름이 지나지만 비 소식은 적습니다. 오후에는 체감온도가 높아질 수 있습니다.',
  },
  {
    id: 'gyeongnam',
    name: '경상남도',
    baseCity: '창원시 기준',
    coordinates: '35.23°N, 128.68°E',
    temp: 29,
    status: '흐림',
    high: 31,
    low: 25,
    feelsLike: 32,
    humidity: 76,
    windSpeed: 3.4,
    pressure: 1005,
    visibility: 12,
    rainChance: 45,
    condition: 'cloud',
    icon: '☁️',
    summary: '습도가 높고 흐린 날씨입니다. 늦은 오후에는 약한 소나기가 내릴 가능성이 있습니다.',
  },
  {
    id: 'mock-new-york',
    name: '뉴욕',
    baseCity: '비 오는 날 · 목업',
    coordinates: '40.71°N, 74.01°W',
    temp: 18,
    status: '비',
    high: 20,
    low: 16,
    feelsLike: 17,
    humidity: 88,
    windSpeed: 5.6,
    pressure: 1003,
    visibility: 7,
    rainChance: 90,
    condition: 'rain',
    icon: '🌧️',
    summary: '도시 전역에 비가 내리고 있습니다. 이동 시 우산을 준비하고 미끄러운 도로에 주의하세요.',
  },
  {
    id: 'mock-china',
    name: '중국',
    baseCity: '베이징 · 목업',
    coordinates: '39.90°N, 116.40°E',
    temp: 21,
    status: '흐림',
    high: 24,
    low: 17,
    feelsLike: 21,
    humidity: 70,
    windSpeed: 2.5,
    pressure: 1011,
    visibility: 10,
    rainChance: 35,
    condition: 'cloud',
    icon: '☁️',
    summary: '하늘에 구름이 많고 차분한 날씨가 이어집니다. 밤에는 기온이 다소 낮아질 전망입니다.',
  },
]
