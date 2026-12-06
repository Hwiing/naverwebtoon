import { apiFetch } from './apiClient'
import { getRememberedAccessToken, rememberAuthSession, supabase } from './supabaseClient'

export async function getAccessToken() {
  const remembered = getRememberedAccessToken()
  if (remembered) return remembered
  if (!supabase) return ''

  const { data } = await supabase.auth.getSession()
  rememberAuthSession(data?.session)
  return String(data?.session?.access_token || '').trim()
}

export async function authenticatedApiFetch(path, options = {}) {
  let accessToken = await getAccessToken()
  if (!accessToken) throw Object.assign(new Error('로그인 세션이 필요합니다.'), { status: 401 })

  const send = (token) => apiFetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  })

  const finish = response => {
    if (response.ok && options.method && options.method !== 'GET' && /^\/api\/(experiences|experience-provider|experience-operations)(\/|\?|$)/.test(path)) {
      window.dispatchEvent(new Event('experiences-changed'))
    }
    return response
  }
  let response = await send(accessToken)
  if (response.status !== 401 || !supabase) return finish(response)

  const refreshed = await supabase.auth.refreshSession().catch(() => null)
  rememberAuthSession(refreshed?.data?.session)
  accessToken = String(refreshed?.data?.session?.access_token || '').trim()
  return finish(accessToken ? await send(accessToken) : response)
}

export async function readApiJson(response, fallbackMessage) {
  const json = await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(String(json?.error || fallbackMessage))
    error.issues = Array.isArray(json?.issues) ? json.issues : []
    error.status = response.status
    error.requestId = response.requestId
    throw error
  }
  return json
}
