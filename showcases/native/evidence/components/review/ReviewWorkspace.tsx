import { cardKeysOf, isCardRead, markCardRead, markReviewRead, useReadVersion } from '../../api/readState'
import type { StateKind } from '../workspace/StateLabel'
import { CircleSlash, LoaderCircle, Mail, MailOpen, MessageCircleReply, MessageSquareReply, RefreshCw } from 'lucide-react'
import { needsReviewAnswers } from '../../api/reviewPresentation'
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from 'react'
import { BookOpen, ChevronDown, CircleHelp, FileText, MessageSquareText, PencilLine, Scale, X, FileSearch, ShieldCheck, ArrowRight, Layers } from 'lucide-react'
import { toReviewResult } from '../../api/result'
import type { Review, ReviewClaim } from '../../api/types'
import AdCopy from './AdCopy'
import { type Mode } from './ChatResult'
import ReviewAgent, { type ReviewAgentActions } from './ReviewAgent'
import OcrReviewFooter from './OcrReviewFooter'
import WorkActions from './WorkActions'
import OriginalReadButton from './OriginalReadButton'
import ReviewContext from './ReviewContext'
import EvidencePanel from './EvidencePanel'
import { ImageLightbox } from './AdCanvas'
import './reviewWorkspace.css'

type Filter = 'all' | 'legal' | 'context'
type Props = { r: Review; onChange: () => void; onCase?: (id: string, similarity: string, difference: string) => void; agentActions?: ReviewAgentActions; showActions?: boolean }

// Verdicts and lifecycle are distinct. OK is never converted into server card_state=clear.
/* 관련 심결례 진입 버튼 P2 · 블루 (2026-11-30): 평소 옅은 파랑, 근거 패널이 열리면 네이비 */
/** 참고 기사 버튼: 심결례와 다른 창(참고 기사 패널)을 연다 */
export function IssueCta({ count, open, onClick }: { count: number; open: boolean; onClick?: () => void }) {
  return <button className="rw-issue-cta" aria-expanded={open} aria-label={`참고 기사 ${count}건 ${open ? '패널 닫기' : '보기'}`} onClick={onClick}><Layers size={14} /><span>참고 기사 <b>{count}건</b></span><ArrowRight size={13} /></button>
}

export function CaseCta({ count, open, onClick }: { count: number; open: boolean; onClick?: () => void }) {
  return <button className="rw-case-toggle rw-case-cta" aria-expanded={open} aria-label={`관련 심결례 ${count}건 ${open ? '근거 패널 닫기' : '근거 패널에서 비교해 보기'}`} onClick={onClick}><BookOpen size={16} /><span>관련 심결례 <b>{count}건</b> 비교해 보기</span><i aria-hidden="true"><ArrowRight size={15} /></i></button>
}

/* 카드 상태 라벨 (2026-12-04): 모양은 K2(흰 캡슐 + 상태색 아이콘, 끝난 상태는 옅은 회색), 상태는 PM 컨펌안.
   아이콘 J1(봉투 → 연 봉투, 2026-12-04 확정): 답변 필요 · 확인 필요 · 확인 완료 · 분석 중단 */
const CARD_STATUS: Partial<Record<StateKind, { text: string; Icon: typeof Mail }>> = {
  ask: { text: '답변 필요', Icon: MessageCircleReply }, check: { text: '확인 필요', Icon: Mail }, ok: { text: '확인 완료', Icon: MailOpen },
  run: { text: '분석 중', Icon: LoaderCircle }, rerun: { text: '재분석 중', Icon: RefreshCw }, stop: { text: '분석 중단', Icon: CircleSlash },
}
/* 분석 중 · 재분석 중 (2026-12-04, 그라데이션 4안): 흰 캡슐 그대로, 아이콘과 글자만 브랜드 블루→민트.
   분석 중 = 그라데이션 고리 회전, 재분석 중 = 화살표 선에 그라데이션 */
export function CardStatus({ kind }: { kind: StateKind }) {
  const s = CARD_STATUS[kind] ?? CARD_STATUS.check!
  const gid = `rw-grad-${useId().replace(/:/g, '')}`
  if (kind === 'run') return <span className="rw-card-status" data-kind={kind}><i className="rw-grad-ring" aria-hidden="true" /><span className="rw-grad-text">{s.text}</span></span>
  if (kind === 'rerun') return <span className="rw-card-status" data-kind={kind}><svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true"><defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1f45e0" /><stop offset="1" stopColor="#2fcfb8" /></linearGradient></defs></svg><s.Icon size={13} stroke={`url(#${gid})`} aria-hidden="true" /><span className="rw-grad-text">{s.text}</span></span>
  return <span className="rw-card-status" data-kind={kind}><s.Icon size={13} aria-hidden="true" />{s.text}</span>
}

export function VerdictStatus({ claim }: { claim: Pick<ReviewClaim, 'verdict'> }) {
  /* 쟁점 상태 라벨 N5 (2026-11-30): 할 일은 네이비 캡슐, 수정 불필요(·해결됨·넘김)는 회색, 상태 확인 필요는 흰 캡슐 */
  const text = { FIX: '수정 필요', SUBSTANTIATE: '근거 부족', CHECK: '추가 확인 필요', OK: '수정 불필요' }[claim.verdict]
  const Icon = { FIX: PencilLine, SUBSTANTIATE: FileSearch, CHECK: CircleHelp, OK: ShieldCheck }[claim.verdict]
  return <span className="rw-verdict" data-verdict={claim.verdict}><Icon size={13} aria-hidden="true" />{text}</span>
}

function OriginalReader({ text, onClose }: { text: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const drag = (event: PointerEvent<HTMLElement>) => {
    if ((event.target as Element).closest('button')) return
    event.preventDefault()
    const box = ref.current!, rect = box.getBoundingClientRect(), startX = event.clientX, startY = event.clientY
    event.currentTarget.setPointerCapture(event.pointerId)
    const move = (e: globalThis.PointerEvent) => {
      box.style.left = `${Math.max(8, Math.min(innerWidth - rect.width - 8, rect.left + e.clientX - startX))}px`
      box.style.top = `${Math.max(8, Math.min(innerHeight - 70, rect.top + e.clientY - startY))}px`
      box.style.margin = '0'
    }
    const el = event.currentTarget, end = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
  }
  return <dialog className="rw-reader" ref={ref} onClose={onClose} aria-label="광고 원고 전체" onClick={e => { if (e.target === e.currentTarget) ref.current?.close() }}><header onPointerDown={drag}><span>광고 원고 전체 <small>{text.length.toLocaleString()}자</small></span><button aria-label="전체 원고 닫기" onClick={() => ref.current?.close()}><X size={17} /></button></header><div>{text}</div></dialog>
}

const SOURCE_KEY = 'adchecky.sourceWidth', SOURCE_MIN = 220, SOURCE_MAX = 520, REVIEW_MIN = 360, EVIDENCE_MIN = 220, EVIDENCE_MAX = 480
export default function ReviewWorkspace({ r, onChange, onCase, agentActions, showActions = true }: Props) {
  const result = useMemo(() => toReviewResult(r), [r])
  const mode: Mode = r.ai!.status === 'queued' || r.ai!.status === 'running' ? 'running' : needsReviewAnswers(r.ai!.status, r.ai!.result?.questions?.length) ? 'ask' : 'result'
  const claims = result.claims
  const [active, setActive] = useState<string | null>(null), [filter, setFilter] = useState<Filter>('all')
  const [evidence, setEvidence] = useState<ReviewClaim | null>(null)
  const [unsure, setUnsure] = useState<string[]>([]) // 이미지에서 흐리게 읽힌 글자 → 원고에 점선
  const [panel, setPanel] = useState<'cases' | 'issues'>('cases') // 오른쪽 패널: 심결례 근거 / 참고 이슈
  const [evidenceWidth, setEvidenceWidth] = useState(360) // 처음 열 때 360px (좁으면 화면에 맞춰 줄임)
  /* 광고 원고 칸 너비 (2026-11-30): 220~520px, 브라우저에 저장. 검토 칸은 항상 360px 이상 남긴다 */
  const workspace = useRef<HTMLDivElement>(null)
  const [sourceWidth, setSourceWidth] = useState(() => { try { return Number(localStorage.getItem(SOURCE_KEY)) || 300 } catch { return 300 } })
  const room = () => workspace.current?.clientWidth ?? 1200
  const gaps = (withEvidence: boolean) => withEvidence ? 19 * 2 : 25
  const clampSource = (w: number, ev = evidence ? evidenceWidth : 0) => Math.round(Math.max(SOURCE_MIN, Math.min(SOURCE_MAX, w, room() - REVIEW_MIN - gaps(!!ev) - ev)))
  const clampEvidence = (w: number) => Math.round(Math.max(EVIDENCE_MIN, Math.min(EVIDENCE_MAX, w, room() - REVIEW_MIN - gaps(true) - (sourceHidden() ? 0 : sourceWidth))))
  const sourceHidden = () => window.matchMedia('(max-width: 1450px)').matches && !!evidence
  useEffect(() => { const fit = () => { if (evidence) setEvidenceWidth(w => clampEvidence(w)); setSourceWidth(w => clampSource(w)) }; fit(); window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit) }, [evidence, evidenceWidth]) // eslint-disable-line react-hooks/exhaustive-deps
  const resizeSource = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault(); const el = event.currentTarget, x = event.clientX, width = sourceWidth
    el.setPointerCapture(event.pointerId); document.body.classList.add('crx-resizing')
    let last = width
    const move = (e: globalThis.PointerEvent) => { last = clampSource(width + e.clientX - x); setSourceWidth(last) }
    const end = () => { try { localStorage.setItem(SOURCE_KEY, String(last)) } catch { /* 저장 실패는 무시 */ } document.body.classList.remove('crx-resizing'); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
  }
  const nudgeSource = (d: number) => setSourceWidth(w => { const v = clampSource(w + d); try { localStorage.setItem(SOURCE_KEY, String(v)) } catch { /* 무시 */ } return v })
  const [imageIndex, setImageIndex] = useState(0), [reader, setReader] = useState(false)
  const [zoom, setZoom] = useState(false)
  const picker = useRef<HTMLDetailsElement>(null), stream = useRef<HTMLDivElement>(null)
  const images = r.images?.length ? r.images : r.image ? [r.image] : []
  const image = images[Math.min(imageIndex, Math.max(0, images.length - 1))]
  const text = r.ai!.input.ad || r.adText
  /* 쟁점은 고른 것만 펼친다 (2026-11-30). 처음에는 첫 쟁점을 펼쳐 둔다 */
  useEffect(() => { if (!active && claims[0]) setActive(claims[0].claim_id) }, [claims.length]) // eslint-disable-line react-hooks/exhaustive-deps
  const legal = (c: ReviewClaim) => !!(c.reason || c.reason_detail || c.law_frames?.length || c.guidelines.length)
  const visible = claims.filter(c => filter === 'all' || filter === 'legal' && legal(c) || filter === 'context' && !!c.consumer_impression_summary)
  /* 카드 상태 (2026-12-04, 상태 라벨 PM 컨펌안): 분석 중단 > 재분석 중 > 답변 필요 > 확인 필요(읽기 전) / 확인 완료.
     카드 번호는 새 AI 흐름의 report.issues[].issue_id(문구로 찾음), 없으면 쟁점 id. AI 판정은 라벨로 쓰지 않는다 */
  useReadVersion()
  const keys = cardKeysOf(r, claims)
  const cardIdOf = (c: ReviewClaim) => keys[claims.indexOf(c)]?.id ?? c.claim_id
  const contentKeyOf = (c: ReviewClaim) => keys[claims.indexOf(c)]?.key ?? c.claim_text
  const [askAnswered, setAskAnswered] = useState(0)
  const askLeft = Math.max(0, (r.ai!.result?.questions?.length ?? 1) - askAnswered)
  /* 카드에 건 답 수 (2026-12-04, 검토에 쓴 정보 D안): card_work에서 이 카드 번호로 들어온 답만. 예전 흐름은 답변이 반영된 쟁점이면 1 */
  const answeredOn = (c: ReviewClaim) => { const n = (r.answerLog ?? []).filter(a => a.card === cardIdOf(c) && a.state !== 'rejected' && a.state !== 'unknown').length; return n || (r.ai!.company && c.requester_answer ? 1 : 0) }
  const cardKind = (c: ReviewClaim): StateKind => {
    const id = cardIdOf(c), answers = (r.answerLog ?? []).filter(a => a.card === id)
    if (r.status === 'FAILED' || answers.some(a => a.state === 'rejected' || a.state === 'unknown')) return 'stop'
    if (mode === 'running' || answers.some(a => ['queued', 'dispatching', 'accepted'].includes(a.state ?? ''))) return 'rerun'
    const open = r.ai!.result?.questions ?? []
    if (mode === 'ask' && open.some(q => q.card ? q.card === id : q.question.includes(c.claim_text))) return 'ask'
    return isCardRead(r.reviewId, id, contentKeyOf(c)) ? 'ok' : 'check'
  }
  // 모든 카드를 읽으면 건도 확인 완료 (재분석으로 updatedAt이 바뀌면 다시 확인 필요)
  const allRead = mode === 'result' && claims.every(c => isCardRead(r.reviewId, cardIdOf(c), contentKeyOf(c)))
  useEffect(() => { if (allRead) markReviewRead(r.reviewId, r.updatedAt) }, [allRead, r.reviewId, r.updatedAt])
  const select = (claim: ReviewClaim, toggle = false, kind: 'cases' | 'issues' = 'cases') => {
    if (mode !== 'running') markCardRead(r.reviewId, cardIdOf(claim), contentKeyOf(claim))
    setActive(claim.claim_id)
    // 심결례·참고 기사가 하나도 없는 카드는 오른쪽 창을 열지 않고, 이미 열려 있으면 닫는다 (2026-12-04)
    if (!claim.precedents.length && !claim.related_issues.length) { setEvidence(null); return }
    if (!toggle) return
    // 카드 클릭은 심결례가 없으면 참고 기사를 연다. 같은 카드·같은 창이면 닫는다
    const next = kind === 'cases' && !claim.precedents.length && claim.related_issues.length ? 'issues' : kind
    const same = evidence?.claim_id === claim.claim_id && panel === next
    setPanel(next); setEvidence(same ? null : claim)
  }
  const jump = (n: number) => {
    const claim = claims[n - 1]; if (!claim) return
    setFilter('all'); setActive(claim.claim_id)
    requestAnimationFrame(() => { const el = Array.from(stream.current?.querySelectorAll<HTMLElement>('[data-claim]') ?? []).find(item => item.dataset.claim === claim.claim_id); el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) })
  }
  const resize = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault(); const el = event.currentTarget, x = event.clientX, width = evidenceWidth
    el.setPointerCapture(event.pointerId)
    const move = (e: globalThis.PointerEvent) => setEvidenceWidth(clampEvidence(width + x - e.clientX))
    const end = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end) }
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
  }

  return <>
    <div className="rw-workspace" ref={workspace} data-evidence={!!evidence} style={{ '--evidence-w': `${evidenceWidth}px`, '--source-w': `${sourceWidth}px` } as React.CSSProperties}>
      <div className="rw-source-resize" role="separator" tabIndex={0} aria-label="광고 원고 너비 조절" aria-orientation="vertical" aria-valuenow={sourceWidth} aria-valuemin={SOURCE_MIN} aria-valuemax={SOURCE_MAX} onPointerDown={resizeSource} onKeyDown={e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); nudgeSource(e.key === 'ArrowRight' ? 20 : -20) } }} />
      <section className="rw-source" aria-label="광고 원고">
        <header><h2>광고 원고</h2><small>{text.length.toLocaleString()}자</small>{image && <OcrReviewFooter r={r} onChange={onChange} variant="menu" onUnsure={setUnsure} />}</header>
        {images.length > 1 && <details className="rw-file-picker" ref={picker} onKeyDown={e => { if (e.key === 'Escape' && picker.current) { picker.current.open = false; picker.current.querySelector('summary')?.focus() } }}><summary><FileText size={14} /><span>{image?.name ?? `광고 이미지 ${imageIndex + 1}`}</span><small>{imageIndex + 1}/{images.length}</small><ChevronDown size={13} /></summary><div role="group" aria-label="광고 이미지 선택">{images.map((file, index) => <button key={file.url} aria-pressed={index === imageIndex} onClick={() => { setImageIndex(index); if (picker.current) picker.current.open = false }}><img src={file.url} alt="" loading="lazy" /><span>{file.name ?? `광고 이미지 ${index + 1}`}</span><small>{index + 1}</small></button>)}</div></details>}
        {image && <><button className="rw-image" aria-label="광고 이미지 크게 보기" onClick={() => setZoom(true)}><img src={image.url} alt={image.name ?? '제출한 광고'} /></button><p className="rw-filename">{image.name}</p></>}
        {text ? <><div className="rw-source-text"><AdCopy text={text} label={image ? '이미지에서 읽은 문구' : '입력 문구'} marks={[...claims.map((c, i) => ({ term: c.claim_text, n: i + 1, kind: c.review_kind })), ...unsure.map(t => ({ term: t, n: 0, kind: 'unsure' }))]} active={claims.findIndex(c => c.claim_id === active) + 1} onSelect={jump} /></div><OriginalReadButton count={text.length} onClick={() => setReader(true)} />{claims.length > 0 && <nav className="rw-linked" aria-label="원고에 연결된 쟁점"><div>연결된 표현 <span>{claims.length}</span></div>{claims.map((c, i) => <button key={c.claim_id} aria-pressed={active === c.claim_id} onClick={() => jump(i + 1)}><span>{String(i + 1).padStart(2, '0')}</span><span>{c.claim_text}</span></button>)}</nav>}</> : <p className="rw-muted">문구를 읽는 중이거나 추출된 문구가 없습니다.</p>}
      </section>

      <section className="rw-review" aria-label="검토 쟁점">
        <nav className="rw-tabs" aria-label="검토 유형">{([{ id: 'all', label: '전체', Icon: null }, { id: 'legal', label: '법적검토', Icon: Scale }, { id: 'context', label: '맥락검토', Icon: MessageSquareText }] as const).map(({ id, label, Icon }) => <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{Icon && <Icon size={14} />}{label}</button>)}</nav>
        <div className="rw-review-scroll" ref={stream} data-running={mode === 'running' && claims.length > 0}>
          <p className="rw-section-title">검토 쟁점 {mode === 'running' && !claims.length ? <em className="rw-run-dot" data-queued={r.ai!.status === 'queued'}>{r.ai!.status === 'queued' ? '대기 중' : '분석 중'}</em> : <span>{visible.length}</span>}</p>
          {/* 답변 안내 A4 (2026-11-30): 질문을 기다릴 때는 쟁점 목록 위에 붙는 얇은 주황 띠 하나만 (머리의 띠는 뺌) */}
          {/* 질문 띠 E3 (2026-12-04): 주황 테두리가 천천히 숨쉼. 답을 적을 때마다 남은 질문 수가 줄어든다 */}
          {mode === 'ask' && <div className="rw-ask-sticky"><p className="rw-ask-band" role="status" data-done={askLeft === 0}><CircleHelp size={14} />{askLeft > 0 ? <>AI 질문 <b>{askLeft}개</b>에 답하면 검토를 이어가요</> : <>답을 모두 적었어요 · <b>완료</b>를 누르면 검토를 이어가요</>}<button type="button" onClick={() => { const box = document.querySelector<HTMLTextAreaElement>('.rw-agent textarea'); box?.focus() }}>{askLeft > 0 ? '답하기' : '완료하러 가기'}</button></p></div>}
          {/* 분석 중 화면 (2026-12-02, 시안/검토 상세/분석 중 화면): R1 처음 분석 = 단계 + 카드 뼈대, R2 답변 반영 = 지난 카드 흐리게 + 띠, R3 대기 = 앞선 검토 안내.
              AI가 단계(current_step)를 주지 않으면 특정 단계를 짚지 않고 막대만 흐른다 */}
          {mode === 'running' && (r.ai!.status === 'queued'
            ? <div className="rw-run-queue" role="status"><span className="rw-run-avatar"><img src="/naverwebtoon/service-assets/evidence/brand/blue-mint/adchecky-symbol.svg" alt="" /></span><div><b>다른 검토가 먼저 분석 중이에요</b><p>Adchecky는 검토를 한 번에 하나씩 해요. 차례가 오면 바로 시작해요.</p></div></div>
            : claims.length
              ? <p className="rw-run-band" role="status"><span className="rw-run-spin" aria-hidden="true" />답변을 반영해 다시 보고 있어요 · 끝나면 결과가 바뀌어요</p>
              : <div role="status" aria-label="광고와 근거를 살펴보고 있어요"><ol className="rw-run-steps">{['광고 문구 확인', '법령·심결례 찾기', '판단 정리'].map(s => <li key={s}>{s}</li>)}</ol><div className="rw-run-bar" aria-hidden="true" />{[0, 1].map(i => <div className="rw-skel" key={i} aria-hidden="true"><b /><i /><i /></div>)}</div>)}
          {mode !== 'running' && <ReviewContext r={r} quiet={mode === 'ask'} />}
          {r.ai!.company?.unreviewed_scope.length ? <p className="rw-notice">{r.ai!.company.status_label} · 확인하지 못한 범위가 있습니다.</p> : null}
          {visible.map((claim, index) => <article className="rw-card" data-claim={claim.claim_id} data-active={active === claim.claim_id} data-open={active === claim.claim_id} key={claim.claim_id} onClick={e => { if (!(e.target as Element).closest('button,a,details,summary') && window.getSelection()?.isCollapsed !== false) select(claim, true) }}>
            {/* 카드 머리 K3 (2026-12-02): 광고 문구가 제목 + 한 줄 요지. 하이라이트 L1: 법적 검토 블루 / 맥락 연그레이 */}
            <header><button className="rw-card-title" aria-pressed={active === claim.claim_id} aria-label={`쟁점 ${index + 1}: ${claim.claim_text}`} onClick={() => select(claim, true)}><small>{String(claims.indexOf(claim) + 1).padStart(2, '0')}</small><h3><mark className="rw-hl" data-kind={claim.review_kind}>{claim.claim_text}</mark></h3></button><CardStatus kind={cardKind(claim)} /></header>
            {(claim.claim_group || claim.gist) && <p className="rw-card-lede">{claim.claim_group && <em>{claim.claim_group}</em>}{claim.gist}</p>}
            {answeredOn(claim) > 0 && <p className="rw-card-answered"><MessageSquareReply size={12} aria-hidden="true" />내 답변 {answeredOn(claim)}개 반영</p>}
            {active === claim.claim_id && <div className="rw-card-body">
            {filter !== 'context' && legal(claim) && (claim.legal_more.length ? <section><h4>법적 검토</h4>{claim.legal_more.map((t, i) => <p key={i}>{t}</p>)}</section>
              : (claim.reason_detail || claim.reason) !== claim.gist && <section><h4>법적 검토</h4><p>{claim.reason_detail || claim.reason}</p></section>)}
            {filter !== 'legal' && claim.consumer_impression_summary && <section><h4>가능한 소비자 해석</h4><p>{claim.consumer_impression_summary}</p></section>}
            {(claim.keep_if || claim.suggested_copy) && <section className="rw-direction"><h4>{claim.verdict === 'FIX' ? '수정 방향' : '확인할 내용'}</h4>{claim.keep_if && <p>{claim.keep_if}</p>}
              {claim.suggested_copy && claim.suggested_copy !== claim.keep_if && <p className="rw-example"><span>예시 문구</span>{claim.suggested_copy}</p>}</section>}
            {!!claim.required_evidence.length && <details><summary>확인할 자료</summary><ul>{claim.required_evidence.map((item, n) => <li key={n}>{item}</li>)}</ul></details>}
            {claim.precedents.length > 0 && <CaseCta count={claim.precedents.length} open={evidence?.claim_id === claim.claim_id && panel === 'cases'} onClick={() => select(claim, true, 'cases')} />}
            {claim.related_issues.length > 0 && <IssueCta count={claim.related_issues.length} open={evidence?.claim_id === claim.claim_id && panel === 'issues'} onClick={() => select(claim, true, 'issues')} />}
            {!claim.precedents.length && mode === 'result' && <p className="rw-muted">{claim.precedent_search_status === 'unavailable' ? '심결례 검색에 연결하지 못했습니다.' : '연결된 심결례가 없습니다.'}</p>}
            </div>}
          </article>)}
          {mode === 'result' && !visible.length && <p className="rw-notice">표시할 검토 쟁점이 없습니다.</p>}
          <p className="rw-disclaimer">{result.disclaimer}</p>
        </div>
      </section>

      {evidence && <EvidencePanel claim={evidence} number={claims.indexOf(evidence) + 1} title={evidence.claim_group || evidence.claim_tags[0] || `쟁점 ${claims.indexOf(evidence) + 1}`} width={evidenceWidth} min={EVIDENCE_MIN} max={EVIDENCE_MAX} onResize={resize} onNudge={d => setEvidenceWidth(w => clampEvidence(w + d))} onClose={() => setEvidence(null)} onCase={onCase} variant={panel} />}
    </div>
    <ReviewAgent key={`${r.reviewId}:${mode}`} r={r} mode={mode} claims={claims} onJump={jump} onChange={onChange} actions={agentActions} onProgress={setAskAnswered} />
    {mode === 'result' && showActions && <WorkActions r={r} onChange={onChange} />}
    {reader && <OriginalReader text={text} onClose={() => setReader(false)} />}
    {zoom && image && <ImageLightbox image={image} onClose={() => setZoom(false)} />}
  </>
}
