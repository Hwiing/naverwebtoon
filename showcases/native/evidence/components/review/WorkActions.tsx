import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, Printer, RefreshCw } from 'lucide-react'
import { completeSelfCheck } from '../../api'
import { needsReviewAnswers } from '../../api/reviewPresentation'
import { toReviewResult } from '../../api/result'
import type { Review } from '../../api/types'
import { useRole } from '../../role'
import { fmtDate } from '../ui'

/* 하단 처리 막대 — 마케팅 담당자 흐름의 끝은 '자가검토 완료'. 수정 필요가 있으면 [수정 후 재검토](새 검토 ID, POL-042)가 앞에 온다.
   MVP에서 검토 담당자는 기록만 본다: 인수·승인·반려·판정 수정 없음 (후속 범위). */
export default function WorkActions({ r, onChange }: { r: Review; onChange: () => void }) {
  const nav = useNavigate()
  const { role, user } = useRole()
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const ready = r.status === 'COMPLETED' && !needsReviewAnswers(r.ai?.status, r.ai?.result?.questions?.length)
  const canComplete = ready && !r.awaitingAction && !r.ocrCorrectionPending && !!r.ai?.result?.opinion?.statements.length && (!r.ai.company || r.ai.company.status === 'self_review_complete')
  const officer = role === 'COMPLIANCE'
  const needsFix = ready && toReviewResult(r).overall_status === 'FIX'

  const complete = async () => {
    setBusy(true); setErr(null)
    try { await completeSelfCheck(r.reviewId, user.name); onChange() } catch (e) { setErr(e instanceof Error ? e.message : '완료하지 못했습니다.') } finally { setBusy(false) }
  }

  return (
    <div className="action-bar">
      <div className="action-bar-inner">
        <span className="flex items-center gap-2 text-xs text-muted">
          {r.selfCheck
            ? <span className="inline-flex items-center gap-1 text-ink"><Check size={13} className="text-blue-ink" />자가검토 완료 · {r.selfCheck.by} · {fmtDate(r.selfCheck.at)}</span>
            : officer ? <span>요청자가 아직 자가검토를 끝내지 않았습니다.</span> : r.awaitingAction ? <span>처리할 쟁점이 남아 있어 아직 자가검토를 완료할 수 없어요.</span> : <span>AI 의견은 참고 자료입니다. 결과를 확인했으면 완료로 표시해 두세요.</span>}
          {err && <span className="text-danger-ink">{err}</span>}
          {r.ocrCorrectionPending && <span className="text-danger-ink">OCR 수정본으로 새 검토가 필요합니다.</span>}
        </span>
        <div className="flex gap-2">
          {ready && <button className="btn btn-secondary" onClick={() => nav(`/reviews/${r.reviewId}/report`)}><Printer size={14} />인쇄</button>}
          {!officer && ready && (
            <button className={`btn ${needsFix ? 'btn-primary' : 'btn-secondary'}`} onClick={() => nav(`/reviews/new?from=${r.reviewId}`)}><RefreshCw size={14} />수정 후 재검토</button>
          )}
          {!officer && canComplete && !r.selfCheck && (
            <button className={`btn ${needsFix ? 'btn-secondary' : 'btn-primary'}`} onClick={complete} disabled={busy}><Check size={15} />{busy ? '처리 중' : '자가검토 완료'}</button>
          )}
        </div>
      </div>
    </div>
  )
}
