import type { ReactNode } from 'react'
import type { AiCondition } from '../../api/types'

/* AI 결과의 근거 연결을 화면에서 보이게 하는 도우미.
   AI가 준 값(주장의 조건 키, 조건의 자료 원문, 사례 발췌)만 쓰고 새 판단을 만들지 않는다. */

// AI 내부 조건 키 → 화면 이름. 실행마다 조건표의 label이 있으면 그것을 먼저 쓴다
const KEY_LABEL: Record<string, string> = {
  eligibility: '혜택 대상', frequency: '제공 주기', period_scope: '기간', product_scope: '적용 상품', scope: '적용 상품',
  comparison_scope: '비교 범위', comparison_metric: '순위 지표', disclosure: '표시 방식', price: '요금',
}
// 키 별칭: AI 의견의 'scope'는 조건표의 'product_scope'와 같은 조건
const ALIAS: Record<string, string> = { scope: 'product_scope' }
export const condKey = (k: string) => ALIAS[k] ?? k

export function labelsOf(conds: AiCondition[]): Record<string, string> {
  const out = { ...KEY_LABEL }
  for (const c of conds) out[c.key] = c.label
  for (const [a, k] of Object.entries(ALIAS)) if (out[k]) out[a] = out[k]
  return out
}

/** 'eligibility 차원의' → '‘혜택 대상’ 측면의'. 영문 내부 키가 화면에 그대로 나오지 않게 한다 */
export function humanize(text: string, labels: Record<string, string>) {
  const keys = Object.keys(labels).sort((a, b) => b.length - a.length).join('|')
  return text
    .replace(new RegExp(`\\b(${keys})\\s*차원`, 'g'), (_, k: string) => `‘${labels[k]}’ 측면`)
    .replace(new RegExp(`\\b(${keys})\\b`, 'g'), (_, k: string) => `‘${labels[k]}’`)
}

/** 확인할 일 'eligibility: …' → { key, text } */
export function splitAction(a: string): { key?: string; text: string } {
  const m = a.match(/^([a-z_]+)\s*:\s*(.*)$/s)
  return m ? { key: condKey(m[1]), text: m[2] } : { text: a }
}

/* ---------- 광고와 사례 원문에 함께 나오는 표현 ---------- */
const JOSA = /(이면|이라면|에게|으로|에서|부터|까지|이다|하는|한다|이며|이고|은|는|이|가|을|를|에|의|로|도|만|과|와)$/
const STOP = new Set(['있다', '있는', '다시', '사용', '사용할', '제공', '받을', '하나', '아직', '모름', '실제', '광고', '경우', '이상', '이하', '전날', '다음', '계정당', '같은', '대한', '위해'])

// '5천 원' · '5,000원' · '5000원'을 같은 금액으로 본다
function moneyVariants(src: string): string[] {
  const out: string[] = []
  for (const m of src.matchAll(/(\d+)\s*천\s*원/g)) { const n = Number(m[1]) * 1000; out.push(m[0], `${n.toLocaleString('ko-KR')}원`, `${n}원`, `${m[1]}천원`, `${m[1]}천 원`) }
  for (const m of src.matchAll(/(\d{1,3}(?:,\d{3})+|\d{4,})\s*원/g)) { const n = Number(m[1].replace(/,/g, '')); out.push(m[0], `${n.toLocaleString('ko-KR')}원`); if (n % 1000 === 0 && n < 10000) out.push(`${n / 1000}천 원`, `${n / 1000}천원`) }
  return out
}

/** 광고 문구·상품 자료에서 비교에 쓸 낱말 */
export function sourceTerms(...texts: string[]): string[] {
  const words = texts.join(' ').split(/[\s,.!?·()“”"'‘’]+/).map((w) => w.replace(JOSA, '')).filter((w) => w.length >= 2 && !STOP.has(w) && !/^\d+$/.test(w))
  return [...new Set([...moneyVariants(texts.join(' ')), ...words])]
}

/** 사례 원문에 실제로 나오는 낱말만 (긴 것 먼저) */
export function sharedTerms(terms: string[], quote: string) {
  const hit = [...new Set(terms.filter((t) => quote.includes(t)))].sort((a, b) => b.length - a.length)
  return hit.filter((t, i) => !hit.slice(0, i).some((longer) => longer.includes(t))) // '5천 원'이 있으면 '5천'은 뺀다
}

/** 낱말을 <mark>로 감싼다 */
export function highlight(text: string, terms: string[], cls = 'ev-term'): ReactNode {
  if (!terms.length) return text
  const re = new RegExp(`(${terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')
  return text.split(re).map((p, i) => (terms.includes(p) ? <mark key={i} className={cls}>{p}</mark> : p))
}
