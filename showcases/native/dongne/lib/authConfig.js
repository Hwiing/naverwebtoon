// Share the runtime request between Supabase initialization and the Google button.
let configuration
export function loadAuthConfig() {
  configuration ||= fetch('/api/auth/config', { signal: AbortSignal.timeout(5000), cache: 'no-store' })
    .then(async response => {
      if (!response.ok) throw new Error('서비스 인증 설정을 불러오지 못했습니다.')
      const config = await response.json()
      if (!config.url || !config.publishableKey) throw new Error('서비스 인증 설정이 필요합니다.')
      return config
    }).catch(error => {
      configuration = undefined
      throw error
    })
  return configuration
}
