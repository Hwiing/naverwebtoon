// 로그인 세션 (백엔드 POST /api/v1/auth/login → 1시간짜리 Bearer 토큰, 새로 받기·로그아웃 API는 없음).
// 토큰은 이 브라우저에 보관하고, 만료되거나 서버가 401을 주면 지우고 로그인 화면으로 보낸다.
import { useSyncExternalStore } from 'react'

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api/v1'
const KEY = 'adchecky.session'
export interface Session { token: string; username: string; expiresAt: number }

const listeners = new Set<() => void>()
let cached: Session | null | undefined
function read(): Session | null {
  if (cached !== undefined) return cached
  try { cached = JSON.parse(localStorage.getItem(KEY) ?? 'null') } catch { cached = null }
  if (cached && cached.expiresAt <= Date.now()) cached = null
  return cached ?? null
}
function write(next: Session | null) {
  cached = next
  try { if (next) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY) } catch { /* 저장 못 해도 이번 탭에서는 쓴다 */ }
  imageCache.forEach((p) => p.then((u) => u.startsWith('blob:') && URL.revokeObjectURL(u)))
  imageCache.clear()
  version += 1
  listeners.forEach((l) => l())
}

export const getSession = () => { const s = read(); if (s && s.expiresAt <= Date.now()) { write(null); return null } return s }
export const getToken = () => getSession()?.token ?? null
// 세션이 없는 채로 '로그인 필요'만 바뀌어도 화면이 다시 그려지도록 둘을 묶은 값으로 구독한다
let version = 0
const snapshot = () => `${version}:${getToken() ?? ''}`
export function useSession() {
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, snapshot, snapshot)
  return getSession()
}

/** 아이디·비밀번호로 로그인. 실패 이유는 화면 문장으로 던진다 */
export async function login(username: string, password: string): Promise<Session> {
  let res: Response
  try {
    res = await fetch(`${BASE}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ username, password }) })
  } catch { throw new Error('서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.') }
  if (res.status === 401) throw new Error('아이디 또는 비밀번호가 맞지 않아요.')
  if (res.status === 429) throw new Error('로그인 시도가 많아 잠시 막혔어요. 15분 뒤 다시 시도해 주세요.')
  if (!res.ok) throw new Error('로그인하지 못했어요. 잠시 후 다시 시도해 주세요.')
  const body = await res.json() as { access_token: string; expires_in: number }
  // 만료 30초 전부터는 만료로 보고 다시 로그인하게 한다
  const session = { token: body.access_token, username, expiresAt: Date.now() + (body.expires_in - 30) * 1000 }
  write(session)
  return session
}

export function logout() { write(null) }

/* 로그인이 필요한 서버인지: 한 번이라도 401을 받으면 기억한다.
   로그인 API가 없는 로컬 목업 서버에서는 401이 오지 않아 로그인 없이 그대로 쓴다 */
const REQUIRED_KEY = 'adchecky.authRequired'
let required = (() => { try { return localStorage.getItem(REQUIRED_KEY) === '1' } catch { return false } })()
export const loginRequired = () => required

/** 서버가 401을 주면: 세션을 지우고 앱이 로그인 화면으로 보낸다 */
export function expireSession() {
  if (!required) { required = true; try { localStorage.setItem(REQUIRED_KEY, '1') } catch { /* 무시 */ } }
  write(null)
}

/* 이미지 원본(/reviews/{id}/images/{img}/original)도 토큰이 있어야 받을 수 있다 → <img src>에 그대로 못 쓰므로
   토큰을 붙여 받아 브라우저 안 주소(blob:)로 바꾼다. 같은 주소는 한 번만 받는다 */
const imageCache = new Map<string, Promise<string>>()
export function authedImageUrl(url: string): Promise<string> {
  const token = getToken()
  if (!token || !url.startsWith(BASE)) return Promise.resolve(url)
  let p = imageCache.get(url)
  if (!p) {
    p = fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => (r.ok ? URL.createObjectURL(await r.blob()) : url))
      .catch(() => url)
    imageCache.set(url, p)
  }
  return p
}
