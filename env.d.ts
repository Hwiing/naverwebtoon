/// <reference types="vite/client" />

// import.meta.env에서 사용할 프로젝트 전용 환경 변수의 타입을 선언합니다.
interface ImportMetaEnv {
  readonly VITE_OPEN_METEO_BASE_URL?: string
  readonly VITE_OPEN_METEO_API_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
