import { useEffect, useState, type PointerEvent, type KeyboardEvent } from 'react'
import { ArrowUpRight, BookOpen, FileText, Layers, X } from 'lucide-react'
import type { ClaimPrecedent, ReviewClaim } from '../../api/types'
import LawFrames from './LawFrames'
import './evidencePanel.css'

/* 심결례 근거 패널 (2026-11-30, 스토리북 review-detail-huly 시안을 실제 데이터로 옮김)
   연결된 쟁점 → 사례 탭 → 핵심 비교 / 문서 보기. AI가 주지 않은 내용은 지어내지 않고 비워 둔다 */
/** 문서 종류 이름: 공정위 의결서 = 심결례, 법원 판결 = 판결 */
const kindName = (p: ClaimPrecedent) => p.source_kind === 'COURT' ? '판결' : '심결례'
const docName = (p: ClaimPrecedent) => p.source_kind === 'COURT' ? '판결문' : '의결서'

function Verification({ p }: { p: ClaimPrecedent }) {
  if (p.validation_status === 'UNVERIFIED' || p.citation_eligible === false) return <small className="ev-chip">인용 미검증</small>
  return null
}

export function CaseCompare({ p, onDocument, issue }: { p: ClaimPrecedent; onDocument?: () => void; issue?: boolean }) {
  const lead = p.decision_summary || (!p.why ? p.summary : '')
  return <div className="ev-case">
    <div className="ev-case-meta">{issue ? <Layers size={13} /> : <BookOpen size={13} />}<span>{issue ? '참고 기사' : kindName(p)}{p.decision_no ? ` · ${p.decision_no}` : ''}</span>{!issue && p.same_type && <small className="ev-chip">같은 유형</small>}{p.date && <span>{p.date}</span>}<Verification p={p} /></div>
    <h4>{p.title}</h4>
    {p.issue_summary && <p className="ev-case-issue">{p.issue_summary}</p>}
    {lead && <p>{lead}</p>}
    {(p.why || p.difference) && <dl>
      {p.why && <div><dt>비슷한 점</dt><dd>{p.why}</dd></div>}
      {p.difference && <div><dt>다른 점</dt><dd>{p.difference}</dd></div>}
    </dl>}
    {onDocument && <button type="button" className="ev-text-button" onClick={onDocument}>판단 요지와 원문 보기</button>}
  </div>
}

/* 문서 보기 (2026-11-30): 인용 상자 대신 의결서 문단처럼. 출처(사건번호·쪽수)는 문단 아래 한 줄로 */
function Excerpt({ p, field }: { p: ClaimPrecedent; field: 'ad' | 'reason' }) {
  const src = field === 'ad' ? p.ad_source : p.quote_source
  const text = src?.text ?? (field === 'ad' ? p.case_ad_excerpt : p.reasoning_excerpt)
  if (!text) return null
  return <figure className="ev-excerpt"><blockquote>{text}</blockquote><figcaption>{p.decision_no}{src?.page != null ? ` · ${src.page}쪽` : ''}</figcaption></figure>
}

export function CaseDocument({ p }: { p: ClaimPrecedent }) {
  const reason = p.quote_source || p.reasoning_excerpt, ad = p.ad_source || p.case_ad_excerpt
  return <div className="ev-doc">
    <div className="ev-doc-bar"><FileText size={13} /><span>{docName(p)} · {p.decision_no}</span>{p.section && <b>{p.section}</b>}</div>
    <div className="ev-paper">
      <h3>{p.title}</h3>
      <p className="ev-paper-meta">{[p.decision_no, p.date].filter(Boolean).join(' · ')}</p>
      {ad && <><h5>사례의 광고 표현</h5><Excerpt p={p} field="ad" /></>}
      <h5>판단 요지</h5>
      {reason ? <Excerpt p={p} field="reason" /> : <p className="ev-muted">원문 발췌가 아직 연결되지 않았어요. {docName(p)} 원문에서 판단 이유를 확인해 주세요.</p>}
      {p.decision_summary && <><h5>AI 요약</h5><p>{p.decision_summary}</p></>}
    </div>
  </div>
}

type Props = {
  claim: ReviewClaim; number: number; title: string
  width: number; min: number; max: number
  onResize: (event: PointerEvent<HTMLDivElement>) => void; onNudge: (delta: number) => void
  onClose: () => void; onCase?: (caseId: string, similarityReason: string, difference: string) => void
  /** cases = 심결례·판결, issues = 참고 기사 */
  variant?: 'cases' | 'issues'
}

export default function EvidencePanel({ claim, number, title, width, min, max, onResize, onNudge, onClose, onCase, variant = 'cases' }: Props) {
  const issues = variant === 'issues', list = issues ? claim.related_issues : claim.precedents
  const name = issues ? '참고 기사' : '심결례 근거', Icon = issues ? Layers : BookOpen
  const [index, setIndex] = useState(0), [tab, setTab] = useState<'compare' | 'document'>('compare')
  useEffect(() => { setIndex(0); setTab('compare') }, [claim.claim_id, variant])
  const p = list[Math.min(index, list.length - 1)]
  const check = claim.keep_if || claim.required_evidence[0]
  const key = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); onNudge(e.key === 'ArrowLeft' ? 20 : -20) } }
  return <aside className="rw-evidence ev" data-variant={variant} aria-label={name}>
    <div className="rw-evidence-resize" role="separator" tabIndex={0} aria-label={`${name} 너비 조절`} aria-orientation="vertical" aria-valuenow={width} aria-valuemin={min} aria-valuemax={max} onPointerDown={onResize} onKeyDown={key} />
    <div className="ev-head"><span><Icon size={15} />{name}</span><b>{String(number).padStart(2, '0')}</b><button type="button" aria-label="근거 패널 닫기" onClick={onClose}><X size={14} /></button></div>
    <div className="ev-intro"><small>연결된 쟁점</small><h3>{title}</h3><span>“{claim.claim_text}”</span></div>
    {p ? <>
      <div className="ev-case-tabs" role="group" aria-label={issues ? '참고 기사' : '연결 심결례'}>{list.map((c, i) => <button type="button" key={`${c.case_id}-${i}`} title={c.decision_no} aria-pressed={i === index} onClick={() => { setIndex(i); setTab('compare') }}>{i + 1}</button>)}</div>
      <div className="ev-tabs" role="tablist" aria-label={`${name} 보기 방식`}><button role="tab" aria-selected={tab === 'compare'} onClick={() => setTab('compare')}>핵심 비교</button><button role="tab" aria-selected={tab === 'document'} onClick={() => setTab('document')}>문서 보기</button></div>
      <div className="ev-body rw-evidence-scroll">
        {tab === 'compare' ? <>
          <CaseCompare p={p} issue={issues} onDocument={() => setTab('document')} />
          {!issues && check && <div className="ev-takeaway"><span>이 쟁점에서 확인할 것</span><p>{check}</p></div>}
          {!issues && claim.law_frames?.length ? <LawFrames frames={claim.law_frames} /> : null}
          {!issues && claim.guidelines.map((g, i) => <p className="rw-evidence-guideline" key={i}>{g}</p>)}
          {!issues && claim.legal_quotes?.map((q, i) => <div className="rw-evidence-quote" key={i}><strong>{q.label}</strong><p>{q.quote}</p></div>)}
        </> : <CaseDocument p={p} />}
      </div>
      {p.source_url ? <a className="ev-expand" href={p.source_url} target="_blank" rel="noreferrer">{docName(p)} 원문 크게 보기<ArrowUpRight size={14} /></a>
        : p.pm_case_id && onCase ? <button type="button" className="ev-expand" onClick={() => onCase(p.pm_case_id!, p.why ?? p.summary ?? '', p.difference ?? '')}>사건 상세 보기<ArrowUpRight size={14} /></button>
        : <p className="ev-expand is-off">원문 링크 없음</p>}
    </> : <div className="ev-empty"><Icon size={22} /><h4>{issues ? '참고 기사가 없어요' : '연결된 심결례가 없어요'}</h4><p>사례가 없어도 문제없다는 뜻은 아니에요.</p></div>}
  </aside>
}
