import { useEffect, useState } from 'react'
import type { Review, ReviewClaim } from './types'
/* '읽음' 기록 (2026-12-04, 상태 라벨 PM 컨펌안)
   건: 확인 필요(읽기 전) → 확인 완료(읽은 다음). 카드: 확인 필요(읽기 전·재분석 후 읽기 전) → 확인 완료.
   백엔드 저장이 확정됐다(카드 읽음 API 요청 중). API가 생기기 전까지는 이 브라우저에 기록하고,
   상세 응답에 서버 값(card_work[].read_at · read_content_key)이 오면 그것을 먼저 쓴다. API 연결은 markCardRead 한 곳만 바꾸면 된다 */

const KEY = 'adchecky.read'
type Store = { reviews: Record<string, string>; cards: Record<string, string> } // review → 본 시점의 updatedAt, `${review}|${card}` → 본 시점의 내용 지문

let cache: Store | null = null
const load = (): Store => {
  if (cache) return cache
  try { cache = { reviews: {}, cards: {}, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { cache = { reviews: {}, cards: {} } }
  return cache!
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(load())) } catch { /* 저장 못 해도 이번 화면에서는 유지 */ } }
const listeners = new Set<() => void>()
export const onReadChange = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
const emit = () => listeners.forEach((fn) => fn())

/** 카드를 읽었는가. contentKey가 바뀌면(재분석으로 내용이 바뀜) 다시 읽기 전 */
export function isCardRead(reviewId: string, cardId: string, contentKey: string, server?: { read_content_key?: string | null; read_at?: string | null }): boolean {
  if (server?.read_at) return !server.read_content_key || server.read_content_key === contentKey
  return load().cards[`${reviewId}|${cardId}`] === contentKey
}
export function markCardRead(reviewId: string, cardId: string, contentKey: string) {
  const s = load(), k = `${reviewId}|${cardId}`
  if (s.cards[k] === contentKey) return
  s.cards[k] = contentKey; save(); emit()
  // TODO(백엔드 카드 읽음 API): 여기서 PATCH 호출
}

/** 건을 읽었는가: 결과가 바뀐 뒤(updatedAt) 모든 카드를 읽었으면 확인 완료 */
export const isReviewRead = (reviewId: string, updatedAt?: string) => !!updatedAt && load().reviews[reviewId] === updatedAt
export function markReviewRead(reviewId: string, updatedAt?: string) {
  if (!updatedAt) return
  const s = load()
  if (s.reviews[reviewId] === updatedAt) return
  s.reviews[reviewId] = updatedAt; save(); emit()
}

/** 읽음이 바뀌면 다시 그린다 */
export function useReadVersion() {
  const [v, setV] = useState(0)
  useEffect(() => onReadChange(() => setV((x) => x + 1)), [])
  return v
}

/** 카드 번호·내용 지문: 새 AI 흐름은 report.issues[].issue_id·content_key(문구로 찾음), 없으면 쟁점 id와 판정·요지·문구. 상세와 목록이 같이 쓴다 */
export type CardKey = { id: string; key: string }
export function cardKeysOf(r: Review, claims: ReviewClaim[]): CardKey[] {
  const issues = ((r.ai?.result?.opinion as { report?: { issues?: { issue_id: string; quote?: string; quotes?: string[]; content_key?: string }[] } } | undefined)?.report?.issues) ?? []
  return claims.map((c) => {
    const i = issues.find((x) => x.quote === c.claim_text || x.quotes?.includes(c.claim_text))
    return { id: i?.issue_id ?? c.claim_id, key: i?.content_key || `${c.verdict}|${c.gist}|${c.claim_text}` }
  })
}
export const unreadCount = (reviewId: string, keys?: CardKey[]) => (keys ?? []).filter((k) => !isCardRead(reviewId, k.id, k.key)).length
