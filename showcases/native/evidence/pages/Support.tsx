import { useEffect, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, Info, Mail, Search, Send } from 'lucide-react'
import { listReviews } from '../api'
import type { ReviewSummary } from '../api/types'
import './support.css'

/* 고객센터 (2026-12-04, 시안/공통/고객센터 S1 + A안). 화면 가이드를 대신한다. 사이드바에서 모달로 연다.
   자주 묻는 질문 · 1:1 문의 · 약관·정책. 1:1 문의는 접수 API가 없어 메일 앱을 열어 실제로 보낸다(접수된 척하지 않음) */

const SUPPORT_MAIL = 'support@adchecky.example' // 프로젝트용 예시 주소. 실제 주소가 정해지면 바꾼다
export type SupportTab = 'faq' | 'ask' | 'terms'
type Tab = SupportTab
const TABS: [Tab, string][] = [['faq', '자주 묻는 질문'], ['ask', '1:1 문의'], ['terms', '약관·정책']]

type Faq = { cat: string; q: string; a: ReactNode; text: string }
const FAQ: Faq[] = [
  { cat: '검토', q: '‘확인 필요’와 ‘확인 완료’는 무슨 뜻인가요?', text: '확인 필요 확인 완료 읽음', a: <>AI가 새로 정리한 결과를 아직 열어 보지 않았으면 <b>확인 필요</b>, 쟁점 카드를 열어 읽으면 <b>확인 완료</b>예요. 답변이나 문구 수정으로 다시 분석해 내용이 바뀌면 다시 확인 필요가 돼요.</> },
  { cat: '검토', q: '‘답변 필요’가 뜨면 무엇을 하나요?', text: '답변 필요 질문 답하기', a: 'AI가 광고만으로 알 수 없는 사실을 물어본 거예요. 오른쪽 대화창의 질문에 답하면 검토를 이어가요. 답은 모아서 한 번에 반영돼요.' },
  { cat: '검토', q: '‘판단 보류’는 왜 나오나요?', text: '판단 보류', a: '광고만으로는 판단할 수 없는 사실(시험 조건, 기간, 기준 등)이 있을 때예요. 질문에 답하거나 근거 자료를 올리면 다시 판단해요.' },
  { cat: '검토', q: '‘분석 중단’이 뜨면 어떻게 하나요?', text: '분석 중단 실패 다시 분석', a: '같은 원고로 [다시 분석]을 누르면 대부분 이어져요. 이미지 글씨가 작거나 흐리면 [원본 다시 올리기]로 선명한 파일을 올려 주세요.' },
  { cat: '파일', q: '파일은 몇 개, 몇 MB까지 올릴 수 있나요?', text: '파일 용량 이미지 문서 첨부 MB', a: <ul><li>광고 이미지: PNG·JPG 10장, 장당 10MB</li><li>참고 자료: PDF·워드·PPT·엑셀·TXT·CSV 10개, 개당 10MB (검토 하나에 20개까지)</li><li>대화 첨부: 메시지당 3개, 개당 10MB</li></ul> },
  { cat: '파일', q: '광고 배경은 어떻게 알려 주나요?', text: '배경 매체 타깃 기간', a: '입력창에 ‘배경:’으로 시작하는 줄을 쓰면 참고 자료로 함께 보내요. 예) 배경: 지하철 광고 · 수험생 대상 · 2025.10~12 게재. 매체·대상·기간을 알려 주면 AI 질문이 줄어요.' },
  /* 한도는 백엔드 #111·#113 기본값(사용자별 · 계열사별, KST 자정 초기화). 서버 설정으로 바뀔 수 있다 */
  { cat: '이용', q: '하루에 몇 번까지 쓸 수 있나요?', text: '하루 사용량 제한 횟수 한도 자정', a: <><p style={{ margin: 0 }}>서비스 안정을 위해 한 사람이 하루에 쓸 수 있는 양이 정해져 있어요.</p><ul><li>AI 검토 요청: 100건</li><li>AI와 대화(메시지): 500회</li><li>이미지 문구 읽기: 1,000장 (처음 올릴 때와 다시 읽기를 합쳐 셈)</li></ul><p style={{ margin: '6px 0 0' }}>매일 <b>자정(한국 시간)</b>에 다시 채워져요. 회사 전체에도 하루 한도가 있어 드물게 먼저 막힐 수 있어요. 다 쓰면 “오늘 쓸 수 있는 횟수를 다 썼어요”가 떠요.</p></> },
  { cat: 'AI', q: 'AI 검토 결과를 그대로 써도 되나요?', text: 'AI 결과 법률 자문 참고', a: 'AI 결과는 참고용이며 법률 자문이 아니에요. 최종 게재 판단은 회사의 검토 담당자 또는 법률 전문가와 함께 해 주세요.' },
]
const CATS = ['전체', '검토', '파일', '이용', 'AI']

function FaqTab({ onAsk }: { onAsk: () => void }) {
  const [cat, setCat] = useState('전체'), [query, setQuery] = useState(''), [open, setOpen] = useState<string | null>(FAQ[0].q)
  const q = query.trim()
  const rows = FAQ.filter(f => (cat === '전체' || f.cat === cat) && (!q || `${f.q} ${f.text}`.includes(q)))
  return <>
    <label className="sp-search"><Search size={15} aria-hidden="true" /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="궁금한 내용을 검색해 보세요" aria-label="자주 묻는 질문 검색" /></label>
    <div className="sp-chips" role="group" aria-label="분류">{CATS.map(c => <button type="button" key={c} className="sp-chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
    <div className="sp-acc">{rows.length ? rows.map(f => { const on = open === f.q
      return <div key={f.q}><button type="button" className="sp-q" aria-expanded={on} onClick={() => setOpen(on ? null : f.q)}><b>Q</b><span>{f.q}</span><em>{f.cat}</em>{on ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronRight size={16} aria-hidden="true" />}</button>{on && <div className="sp-a">{f.a}</div>}</div> })
      : <p className="sp-none">찾는 질문이 없어요. 1:1로 문의해 주세요.</p>}</div>
    <p className="sp-more">원하는 답이 없나요? <button type="button" onClick={onAsk}>1:1 문의하기 ›</button></p>
  </>
}

const KINDS = ['검토 결과', '파일 업로드', '계정·로그인', '기타']
function AskTab() {
  const [kind, setKind] = useState(KINDS[0]), [review, setReview] = useState(''), [title, setTitle] = useState(''), [body, setBody] = useState('')
  const [reviews, setReviews] = useState<ReviewSummary[]>([])
  useEffect(() => { listReviews(undefined, { extras: false }).then(setReviews).catch(() => setReviews([])) }, [])
  const ready = title.trim() && body.trim()
  const send = () => {
    const picked = reviews.find(r => r.reviewId === review)
    const text = [`문의 유형: ${kind}`, picked ? `관련 검토: ${picked.title} (${picked.reviewId})` : '', '', body.trim()].filter((l, i) => l || i === 2).join('\n')
    window.location.href = `mailto:${SUPPORT_MAIL}?subject=${encodeURIComponent(`[Adchecky 문의] ${title.trim()}`)}&body=${encodeURIComponent(text)}`
  }
  return <div className="sp-two">
    <form className="sp-form" onSubmit={e => { e.preventDefault(); if (ready) send() }}>
      <div className="sp-field"><span className="sp-label">문의 유형</span><div className="sp-chips" role="group" aria-label="문의 유형">{KINDS.map(k => <button type="button" key={k} className="sp-chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{k}</button>)}</div></div>
      <label className="sp-field"><span className="sp-label">관련 검토 (선택)</span><select value={review} onChange={e => setReview(e.target.value)}><option value="">선택하지 않음</option>{reviews.slice(0, 30).map(r => <option key={r.reviewId} value={r.reviewId}>{r.title}</option>)}</select></label>
      <label className="sp-field"><span className="sp-label">제목</span><input value={title} onChange={e => setTitle(e.target.value)} maxLength={80} placeholder="문의 제목을 입력해 주세요" /></label>
      <label className="sp-field"><span className="sp-label">내용</span><textarea value={body} onChange={e => setBody(e.target.value)} maxLength={3000} rows={6} placeholder="어떤 점이 궁금하신지 자세히 적어 주세요" /></label>
      <p className="sp-note"><Mail size={14} aria-hidden="true" />[문의 보내기]를 누르면 메일 앱이 열리고, 적은 내용이 담긴 메일이 준비돼요. 메일을 보내면 접수돼요.</p>
      <button type="submit" className="sp-btn" disabled={!ready}><Send size={15} aria-hidden="true" />문의 보내기</button>
    </form>
    <aside className="sp-side-card"><h4>답변 받는 곳</h4><p>답변은 메일로 드려요.<br />{SUPPORT_MAIL} <small>(프로젝트용 예시 주소)</small></p></aside>
  </div>
}

type Doc = { id: string; name: string; body: ReactNode }
const DOCS: Doc[] = [
  { id: 'ai', name: 'AI 결과 이용 안내', body: <>
    <h5>1. AI 결과의 성격</h5><p>Adchecky가 보여 주는 쟁점, 근거, 수정 방향은 AI가 법령·심사지침·심결례를 참고해 만든 <b>참고 의견</b>이며 법률 자문이 아니에요.</p>
    <h5>2. 이용자가 확인할 것</h5><ol><li>답변과 첨부 자료는 이용자가 사실이라고 알려 준 내용을 바탕으로 해요.</li><li>최종 게재 여부는 회사의 검토 담당자 또는 법률 전문가와 함께 판단해 주세요.</li><li>심결례는 비슷한 사례일 뿐, 같은 결론을 보장하지 않아요.</li></ol>
    <h5>3. 올린 자료의 처리</h5><p>올린 광고와 자료는 검토에만 쓰이며, 자세한 내용은 개인정보처리방침을 따라요.</p></> },
  { id: 'terms', name: '이용약관', body: <>
    <h5>제1조 (목적)</h5><p>이 약관은 Adchecky(이하 ‘서비스’)가 제공하는 광고 사전 검토 서비스의 이용 조건과 절차를 정합니다.</p>
    <h5>제2조 (서비스의 내용)</h5><p>서비스는 이용자가 올린 광고 원고와 자료를 바탕으로 표시·광고 관련 쟁점과 참고 근거를 제공합니다. 서비스의 결과는 참고 의견이며 법률 자문이 아닙니다.</p>
    <h5>제3조 (이용 제한)</h5><p>서비스 안정을 위해 하루 사용량을 정할 수 있으며, 다른 사람의 권리를 침해하는 자료를 올려서는 안 됩니다.</p>
    <h5>제4조 (책임)</h5><p>광고의 최종 게재 여부와 그 결과에 대한 판단은 이용자에게 있습니다.</p></> },
  { id: 'privacy', name: '개인정보처리방침', body: <>
    <h5>1. 처리하는 정보</h5><p>계정 정보(이름, 소속), 이용자가 올린 광고 원고·이미지·참고 자료, 질문 답변과 대화 기록.</p>
    <h5>2. 처리 목적</h5><p>광고 검토 결과 제공, 재검토와 대화 응답, 서비스 품질 개선.</p>
    <h5>3. 보관 기간</h5><p>계정을 해지하거나 검토 기록 삭제를 요청하면 지체 없이 파기합니다. 법령에 따라 보관해야 하는 정보는 그 기간 동안 보관합니다.</p>
    <h5>4. 문의</h5><p>개인정보 관련 문의는 고객센터 1:1 문의로 접수해 주세요.</p></> },
]
function TermsTab() {
  const [doc, setDoc] = useState(DOCS[0].id)
  const d = DOCS.find(x => x.id === doc) ?? DOCS[0]
  return <div className="sp-terms">
    <nav className="sp-tnav" aria-label="약관·정책">{DOCS.map(x => <button type="button" key={x.id} aria-current={doc === x.id ? 'page' : undefined} onClick={() => setDoc(x.id)}>{x.name}</button>)}<small>시행일 2026.12.01</small></nav>
    <article className="sp-doc"><p className="sp-flag"><Info size={14} aria-hidden="true" />프로젝트용 예시 문서예요. 실제 서비스 약관이 아니에요.</p><h4>{d.name}</h4><p className="sp-meta">시행일 2026년 12월 1일</p>{d.body}</article>
  </div>
}

/** 고객센터 내용 (모달 안). 탭은 화면 안에서만 바꾼다 */
export default function Support({ initialTab = 'faq' }: { initialTab?: Tab }) {
  const [tab, go] = useState<Tab>(initialTab)
  return <div className="support-page">
    <nav className="sp-tabs" role="tablist" aria-label="고객센터">{TABS.map(([t, name]) => <button type="button" role="tab" key={t} aria-selected={tab === t} onClick={() => go(t)}>{name}</button>)}</nav>
    <section role="tabpanel">{tab === 'faq' ? <FaqTab onAsk={() => go('ask')} /> : tab === 'ask' ? <AskTab /> : <TermsTab />}</section>
  </div>
}
