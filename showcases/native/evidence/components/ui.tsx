import { useEffect, useId, type ReactNode } from 'react'
import { AlertCircle, ArrowUpRight, Inbox, Landmark, Link2, Newspaper, RotateCw, Scale, ShieldCheck, ShieldQuestion, X, Type } from 'lucide-react'
import type { AdFormat, AiRunStatus, ReviewStatus, RiskLevel, SourceType, Sufficiency, VerificationStatus, Verdict4 } from '../api/types'
import { VERDICT } from '../api/result'

// 진행 상태 = 담당자 처리 단계: 대기 → 검토 중 → 검토 완료. AI 분석은 몇 초라 단계로 두지 않고 검토 결과 칸에 표시한다.
// 링 + 글자로 그려 검토 결과(표지판 아이콘)와 모양을 나눈다.
export type Stage = 'ANALYZING' | 'IN_REVIEW' | 'DONE' | 'FAILED' | 'NEED_INFO'
const STAGE: Record<Stage, { label: string; cls: string }> = {
  ANALYZING: { label: '분석 중', cls: 'status-analyzing' },  // 리본 색 호가 도는 링 + 흐르는 글자
  IN_REVIEW: { label: '결과 확인', cls: 'status-review' },   // 결과가 나왔고 마케터가 아직 안 봄 (블루→민트 호 3/4)
  DONE: { label: '검토 완료', cls: 'status-done' },          // 자가검토 완료 또는 담당자 결정 (풀 링 + 체크)
  FAILED: { label: '분석 중단', cls: 'status-failed' },
  NEED_INFO: { label: '답변 필요', cls: 'status-need' },
}
/** 마케팅 담당자 기준 상태: 분석 중 → 답변 필요 → 확인 필요 → 검토 완료 / 분석 중단 (PM 컨펌안 12/4) */
export const marketerStageOf = (r: { status: ReviewStatus; aiStatus?: AiRunStatus; selfCheck?: unknown; decision?: unknown }): Stage =>
  r.status === 'FAILED' ? 'FAILED' : r.aiStatus === 'awaiting_answers' ? 'NEED_INFO' : r.status !== 'COMPLETED' ? 'ANALYZING' : r.selfCheck || r.decision ? 'DONE' : 'IN_REVIEW'
/** 결과 한 단어: 적합 / 부분적합 / 부적합 (목록·대시보드용. 카드에는 4단계 판정을 그대로 쓴다) */
export const FIT: Record<Verdict4, { label: string; cls: string }> = {
  FIX: { label: '부적합', cls: 'risk-high' }, SUBSTANTIATE: { label: '부분적합', cls: 'risk-mid' }, CHECK: { label: '부분적합', cls: 'risk-mid' }, OK: { label: '적합', cls: 'risk-low' },
}
export function FitTag({ value, size }: { value: Verdict4; size?: 'lg' }) {
  const v = FIT[value]
  return <span className={`risk ${v.cls} ${size === 'lg' ? 'risk-lg' : ''}`}>{v.label}</span>
}
// 실행 상태만 나타낸다. 배정·승인·반려는 WorkBadge(업무 상태)로 따로 표시 (POL-049)
export const stageOf = (r: { status: ReviewStatus; assignee?: string; confirmedAt?: string; aiStatus?: AiRunStatus }): Stage =>
  r.status === 'FAILED' ? 'FAILED' : r.aiStatus === 'awaiting_answers' ? 'NEED_INFO' : r.status === 'COMPLETED' ? (r.confirmedAt ? 'DONE' : 'IN_REVIEW') : 'ANALYZING'
export const isAnalyzing = (r: { status: ReviewStatus }) => r.status === 'PENDING' || r.status === 'RUNNING'
/** 클레임 판정 4단계 — 글자 + 작은 점 (색 배지 최소화, POL-040) */
export function VerdictTag({ value, size }: { value: Verdict4; size?: 'lg' }) {
  const v = VERDICT[value]
  return <span className={`risk ${v.cls} ${size === 'lg' ? 'risk-lg' : ''}`}>{v.label}</span>
}
/** 요청자 표시: 부서가 있으면 '부서 성명' */
export const requesterOf = (r: { requester: string; requesterDept?: string }) => (r.requesterDept ? `${r.requesterDept} ${r.requester}` : r.requester)

// 선 링(1.75)만 쓰고 면은 채우지 않는다. 대기(점선) → AI 분석 중(도는 호) → 검토 중(블루→민트 호 3/4) → 검토 완료(풀 링 + 민트 잉크 체크)
const C = 2 * Math.PI * 6.6
function StatusRing({ stage }: { stage: Stage }) {
  const id = useId()
  const grad = `url(#${CSS.escape(id)})`
  const ribbon = stage === 'IN_REVIEW' || stage === 'ANALYZING'
  return (
    <svg className="status-ring" viewBox="0 0 16 16" aria-hidden="true">
      {ribbon && (
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2678ff" /><stop offset="1" stopColor="#62f2db" /></linearGradient>
        </defs>
      )}
      {stage !== 'DONE' && <circle className="track" cx="8" cy="8" r="6.6" />}
      {stage === 'ANALYZING' && <circle className="arc" cx="8" cy="8" r="6.6" stroke={grad} strokeDasharray={`${C * 0.3} ${C}`} />}
      {stage === 'IN_REVIEW' && <circle className="arc3" cx="8" cy="8" r="6.6" stroke={grad} strokeDasharray={`${C * 0.75} ${C}`} transform="rotate(-90 8 8)" />}
      {stage === 'DONE' && <circle className="full" cx="8" cy="8" r="6.6" />}
      {stage === 'DONE' && <path className="ring-mark" d="M5.4 8.1l1.8 1.8 3.5-3.7" />}
      {stage === 'FAILED' && <path className="ring-mark" d="M6.1 6.1l3.8 3.8M9.9 6.1l-3.8 3.8" />}
      {stage === 'NEED_INFO' && <path className="ring-q" d="M8 4.9v3.8M8 11.1v.1" />}
    </svg>
  )
}

/** 검토 요청 하나의 담당자 처리 단계 */
export function StatusBadge({ review, stage }: { review?: { status: ReviewStatus; assignee?: string; confirmedAt?: string; aiStatus?: AiRunStatus }; stage?: Stage }) {
  const st = stage ?? stageOf(review ?? { status: 'PENDING' })
  const s = STAGE[st]
  return <span className={`status ${s.cls}`}><StatusRing stage={st} />{st === 'ANALYZING' ? <span className="analyzing-text">{s.label}</span> : s.label}</span>
}

/** 검토 결과 칸: AI 분석 중이면 그 표시, 실패면 -, 끝났으면 검토 결과 라벨 */
// AI 검토의 입증 상태 (위반 여부가 아니라 ‘제출 자료로 광고 주장이 뒷받침되는가’)
const SUFF: Record<Sufficiency, { label: string; cls: string }> = {
  insufficient: { label: '근거 부족', cls: 'risk-high' },
  needs_verification: { label: '확인 필요', cls: 'risk-mid' },
  supported_in_supplied_scope: { label: '자료 범위 내 확인', cls: 'risk-low' },
}
export function SufficiencyBadge({ value, size }: { value: Sufficiency; size?: 'lg' }) {
  const s = SUFF[value]
  return <span className={`risk ${s.cls} ${size === 'lg' ? 'risk-lg' : ''}`}>{s.label}</span>
}
/** 목록용: AI 검토면 입증 상태, 아니면 위험도 */
function ResultBadge({ r }: { r: { overallRisk?: RiskLevel; sufficiency?: Sufficiency } }) {
  return r.sufficiency ? <SufficiencyBadge value={r.sufficiency} /> : <RiskBadge risk={r.overallRisk} />
}

export function ResultCell({ review }: { review: { status: ReviewStatus; overallRisk?: RiskLevel; sufficiency?: Sufficiency; aiStatus?: AiRunStatus } }) {
  if (isAnalyzing(review)) return (
    <span className="analyzing">
      <svg className="status-ring" viewBox="0 0 16 16" aria-hidden="true">
        <defs>
          <linearGradient id="status-rib" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4b28ff" /><stop offset=".5" stopColor="#2678ff" /><stop offset="1" stopColor="#62f2db" /></linearGradient>
        </defs>
        <circle className="track" cx="8" cy="8" r="6.5" />
        <circle className="arc" cx="8" cy="8" r="6.5" />
      </svg>
      <span className="analyzing-text">AI 분석 중</span>
    </span>
  )
  if (review.status === 'FAILED' || review.aiStatus === 'awaiting_answers') return <span className="text-muted">-</span>
  return <ResultBadge r={review} />
}

const RISK: Record<RiskLevel, { label: string; cls: string }> = {
  HIGH: { label: '위반 소지', cls: 'risk-high' },
  MEDIUM: { label: '주의', cls: 'risk-mid' },
  LOW: { label: '적합', cls: 'risk-low' },
  NEEDS_FACT_CHECK: { label: '보류', cls: 'risk-hold' },
  UNKNOWN: { label: '보류', cls: 'risk-hold' },
}
export const isHold = (r?: RiskLevel) => r === 'NEEDS_FACT_CHECK' || r === 'UNKNOWN'
/** 검토 결과: 점 + 글자. 글자색은 위반 소지(위험)만 빨강, 보류는 muted. lg는 결론 블록용. */
export function RiskBadge({ risk, size }: { risk?: RiskLevel; size?: 'lg' }) {
  if (!risk) return <span className="risk-none">해당 없음</span>
  const r = RISK[risk]
  return <span className={`risk ${r.cls} ${size === 'lg' ? 'risk-lg' : ''}`}>{r.label}</span>
}

// 사례 출처: 기관 아이콘 + 글자. 보도자료는 확정 판단이 아니라 한 단계 낮춰(회색) 보여 준다
const SOURCE: Record<SourceType, { label: string; Icon: typeof Landmark }> = {
  FTC_DECISION: { label: '공정위 의결', Icon: Landmark },
  COURT_RULING: { label: '법원 판결', Icon: Scale },
  PRESS_RELEASE: { label: '보도자료', Icon: Newspaper },
}
export function SourceBadge({ type }: { type: SourceType }) {
  const { label, Icon } = SOURCE[type]
  return <span className={`src ${type === 'PRESS_RELEASE' ? 'src-weak' : ''}`}><Icon size={14} />{label}</span>
}
/** 사례 검증: 진행 상태(원)와 겹치지 않게 방패 모양. 원문과 대조됨 = 민트 체크 방패, 미검증 = 회색 물음표 방패 */
export function VerifyBadge({ status }: { status: VerificationStatus }) {
  return status === 'VERIFIED'
    ? <span className="verify verify-ok"><ShieldCheck size={15} />검증됨</span>
    : <span className="verify"><ShieldQuestion size={15} />미검증</span>
}

/** 광고 형식 표시: 이미지 = 썸네일(마우스를 올리면 크게), 문구 = 연한 면 + 글자 아이콘 */
export function AdThumb({ r }: { r: { format?: AdFormat; thumbnailUrl?: string } }) {
  if (r.format === 'IMAGE' && r.thumbnailUrl) return (
    <span className="ad-thumb ad-thumb-img" title="이미지 광고">
      <img src={r.thumbnailUrl} alt="" />
      <span className="ad-peek" aria-hidden="true"><img src={r.thumbnailUrl} alt="" /></span>
    </span>
  )
  return <span className="ad-thumb ad-thumb-text" title="문구 광고" role="img" aria-label="문구 광고"><Type size={17} strokeWidth={1.75} aria-hidden="true" /></span>
}

export function OriginalLink({ url }: { url: string | null }) {
  if (!url) return <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs text-muted"><Link2 size={13} />원문 연결 필요</span>
  return <a href={url} target="_blank" rel="noreferrer" className="link inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-xs">원문 보기<ArrowUpRight size={13} /></a>
}

export function Empty({ title, desc, action }: { title: string; desc?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <Inbox size={28} strokeWidth={1.5} className="mb-3 text-muted" />
      <p className="font-medium">{title}</p>
      {desc && <p className="mt-1 text-sm text-muted">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="banner-error">
      <AlertCircle size={16} className="mt-0.5 shrink-0" />
      <span className="flex-1">{message}</span>
      {onRetry && <button className="btn btn-secondary btn-sm" onClick={onRetry}><RotateCw size={13} />다시 시도</button>}
    </div>
  )
}

// 줄마다 길이를 달리해 실제 목록처럼 보이게 한다
const SK_W = ['72%', '54%', '86%', '63%', '45%', '78%']
/** 목록·표 로딩: 결과 라벨 · 문구 · 상태 자리를 실제 행 모양대로 */
export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="불러오는 중">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="sk-row">
          <div className="skeleton sk-tag" style={{ width: i % 3 === 1 ? 60 : 76 }} />
          <div className="skeleton sk-line" style={{ width: SK_W[i % SK_W.length] }} />
          <div className="skeleton sk-line" />
        </div>
      ))}
    </div>
  )
}

/** 검토 결과 로딩: 원고(포스터 크기 두 줄) + 여백의 검토 의견 */
export function SkeletonSheet() {
  return (
    <div className="ed-stage" aria-busy="true" aria-label="불러오는 중">
      <section className="ed-sheet">
        <div className="skeleton sk-line w-10" />
        <div className="poster poster-lg">
          <div className="skeleton sk-poster" style={{ width: '82%' }} />
          <div className="skeleton sk-poster" style={{ width: '48%' }} />
        </div>
        <div className="skeleton sk-line mt-6 w-56" />
      </section>
      <aside className="ed-margin space-y-6">
        <div className="skeleton sk-line w-16" />
        {[0, 1].map((i) => (
          <div key={i} className="sk-note space-y-3">
            <div className="skeleton sk-line" style={{ width: i ? '50%' : '64%' }} />
            <div className="skeleton sk-line" />
            <div className="skeleton sk-line" style={{ width: '80%' }} />
          </div>
        ))}
      </aside>
    </div>
  )
}

function useEsc(onClose: () => void) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])
}

export function Drawer({ title, onClose, children, footer }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  useEsc(onClose)
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className="drawer" role="dialog" aria-modal="true">
        <div className="card-head">
          <div className="card-title">{title}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="닫기"><X size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <div className="border-t border-line px-5 py-3">{footer}</div>}
      </aside>
    </>
  )
}

export function Modal({ title, onClose, children, footer, wide = false }: { title: ReactNode; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEsc(onClose)
  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className={`modal ${wide ? 'modal-wide' : ''}`} role="dialog" aria-modal="true">
        <div className="card-head">
          <div className="card-title">{title}</div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} aria-label="닫기"><X size={16} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-6 py-3">{footer}</div>}
      </div>
    </>
  )
}

export function KV({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="kv">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
}

export const fmtDate = (iso: string) => {
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
