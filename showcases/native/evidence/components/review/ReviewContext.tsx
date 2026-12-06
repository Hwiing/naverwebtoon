import { useState } from 'react'
import { ChevronDown, ChevronUp, FileText, Layers, MessageCircleReply, Paperclip, ScrollText } from 'lucide-react'
import type { Review } from '../../api/types'

/* 검토에 쓴 정보 P3-a (2026-12-04): 쟁점 목록 맨 위 블루→민트 요약 카드. 배경 · 첨부 자료 · 내 답변을 한 곳에 한 번만 보여 주고,
   카드에는 그 카드에 건 답 수만 표시한다. 카드별로 실제 쓴 자료는 AI 응답에 없어서 '이 검토 전체에 쓴 정보'로 보여 준다 */

type Input = Review['ai'] extends infer A ? A extends { input: infer I } ? I & { answer_basis?: Record<string, string>; material_files?: { name?: string }[] } : never : never

/** 배경: 요청 때 쓴 자료 글. AI가 뒤에 붙이는 이미지 관찰 정보(호스트 제공)와 머리표 [자료]는 뺀다 */
export function backgroundOf(materials?: string | null) {
  return (materials ?? '').split(/\n\s*광고 이미지 관찰 정보/)[0].replace(/^\s*\[자료\]\s*/, '').trim()
}
/** 답한 질문 글: 응답에는 없어서 이 브라우저가 기억한 것(대화창과 같은 기록)에서 찾는다 */
function askedText(reviewId: string, answer: string) {
  try {
    const rounds = JSON.parse(localStorage.getItem(`adchecky.asked.${reviewId}`) ?? '[]') as { pairs?: { q: string; a: string }[] }[]
    return rounds.flatMap(r => r.pairs ?? []).find(p => p.a.trim() === answer.trim())?.q
  } catch { return undefined }
}

/** quiet: AI 질문을 기다릴 때(Q5) — 질문 띠가 주인공이라 맥락은 회색 한 줄로만 */
export default function ReviewContext({ r, quiet = false }: { r: Review; quiet?: boolean }) {
  const [open, setOpen] = useState(false)
  const input = r.ai?.input as Input | undefined
  if (!input) return null
  const bg = backgroundOf(input.materials)
  const files = (input.material_files ?? []).map(f => f.name).filter((n): n is string => !!n)
  const answers = Object.entries(input.answers ?? {}).filter(([, a]) => typeof a === 'string' && a.trim())
  if (!bg && !files.length && !answers.length) return null
  const parts = [bg && '배경', files.length && `자료 ${files.length}`, answers.length && `답변 ${answers.length}`].filter(Boolean).join(' · ')
  const body = <dl className="rw-context-body">
      {bg && <div><dt>배경</dt><dd>{bg}</dd></div>}
      {!!files.length && <div><dt>자료</dt><dd>{files.map(f => <span className="rw-context-file" key={f}><Paperclip size={11} aria-hidden="true" />{f}</span>)}</dd></div>}
      {!!answers.length && <div><dt>내 답변</dt><dd>{answers.map(([key, a]) => { const q = askedText(r.reviewId, a); const basis = input.answer_basis?.[key]
        return <p className="rw-context-qa" key={key}>{q && <span className="q">{q}</span>}<span>{a}{basis === 'confirmed' ? <em>확인한 사실</em> : basis === 'assumed' ? <em data-k="assumed">가정</em> : null}</span></p> })}</dd></div>}
    </dl>
  if (quiet) return <section className="rw-context-quiet" data-open={open}>
    <p><Layers size={12} aria-hidden="true" />{parts}로 검토 중<button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? '접기' : '보기'}</button></p>
    {open && body}
  </section>
  return <section className="rw-context" data-open={open}>
    <button type="button" className="rw-context-head" aria-expanded={open} onClick={() => setOpen(v => !v)}>
      <span className="rw-context-ic" aria-hidden="true"><Layers size={13} /></span><b>이 정보로 검토했어요</b>
      <span className="rw-context-meta">{bg && <span><ScrollText size={12} aria-hidden="true" />배경</span>}{!!files.length && <span><FileText size={12} aria-hidden="true" />자료 {files.length}</span>}{!!answers.length && <span><MessageCircleReply size={12} aria-hidden="true" />답변 {answers.length}</span>}</span>
      <span className="rw-context-go">{open ? <>접기<ChevronUp size={13} /></> : <>자세히<ChevronDown size={13} /></>}</span>
    </button>
    {open && body}
  </section>
}
