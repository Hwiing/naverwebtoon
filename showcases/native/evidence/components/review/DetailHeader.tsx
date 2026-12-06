import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Ellipsis, PencilLine, RotateCcw } from 'lucide-react'
import { renameReview } from '../../api'
import { TITLE_MAX } from '../../api/reviewPresentation'
import type { Review, Sufficiency } from '../../api/types'
import { STATE_LABEL, When, stateKind } from '../workspace/StateLabel'
import { useReadVersion } from '../../api/readState'
import { formatWhen, workspaceRecord } from '../workspace/workspaceData'
import '../workspace/workspace.css'
import './detailHeader.css'

/* 검토 상세 머리 H5 (2026-11-30): ← 내 검토 · 광고 제목 · (오른쪽) 상태 점 + 글자 · 날짜.
   질문 대기 안내는 쟁점 목록 위 띠(A4)로 옮김 */
const weakest = (r: Review): Sufficiency | undefined => {
  const st = r.ai?.result?.opinion?.statements ?? []
  if (!st.length) return r.sufficiency
  if (st.some((s) => 'evidence_sufficiency' in s && s.evidence_sufficiency === 'insufficient')) return 'insufficient'
  if (st.some((s) => 'evidence_sufficiency' in s && s.evidence_sufficiency === 'needs_verification')) return 'needs_verification'
  return 'supported_in_supplied_scope'
}

export default function DetailHeader({ r, onChange }: { r: Review; onChange?: () => void }) {
  useReadVersion() // 읽음이 바뀌면 상단 라벨(확인 필요 → 확인 완료)도 바뀐다
  const record = workspaceRecord({ ...r, aiStatus: r.ai?.status, questionCount: r.ai?.result?.questions?.length, sufficiency: weakest(r) })
  const kind = stateKind(record) // 상태 라벨 PM 컨펌안: 확인 필요/확인 완료는 읽음 기준
  /* 수정은 '…' 더보기 메뉴 (2026-11-30): 제목 바꾸기(그 자리에서, 40자) · 원고 고쳐서 다시 검토(새 검토, 이전 검토는 그대로) */
  const nav = useNavigate()
  const [menu, setMenu] = useState(false), [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(record.title), [shown, setShown] = useState(record.title)
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const menuRef = useRef<HTMLSpanElement>(null), input = useRef<HTMLInputElement>(null)
  useEffect(() => { setShown(record.title) }, [record.title])
  useEffect(() => { if (!menu) return; const h = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenu(false) }; document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h) }, [menu])
  useEffect(() => { if (editing) input.current?.select() }, [editing])
  const save = async () => {
    if (busy) return
    if (title.trim() === shown) { setEditing(false); return }
    setBusy(true); setError('')
    try { await renameReview(r.reviewId, title); setShown(title.trim()); setEditing(false); onChange?.() }
    catch (e) { setError(e instanceof Error ? e.message : '제목을 저장하지 못했어요.'); requestAnimationFrame(() => input.current?.focus()) }
    finally { setBusy(false) }
  }
  return <header className="dh">
    <div className="dh-row">
      <Link to="/reviews" className="dh-back"><ArrowLeft size={16} />내 검토</Link>
      {editing ? <span className="dh-title-edit"><input ref={input} value={title} maxLength={TITLE_MAX} disabled={busy} aria-label="검토 제목" onChange={e => { setTitle(e.target.value); setError('') }} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); void save() } if (e.key === 'Escape') { setEditing(false); setTitle(shown); setError('') } }} onBlur={() => { if (!busy && !error) { setEditing(false); setTitle(shown) } }} /><small>{title.length}/{TITLE_MAX}</small>{error && <em role="alert">{error}</em>}<button type="button" className="dh-cancel" onMouseDown={e => e.preventDefault()} onClick={() => { setEditing(false); setTitle(shown); setError('') }}>취소</button></span>
        : <h1 title={shown}>{shown}</h1>}
      {!editing && <span className="dh-more" ref={menuRef}><button type="button" aria-label="더보기" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(v => !v)}><Ellipsis size={16} /></button>
        {menu && <span className="dh-menu" role="menu"><button type="button" role="menuitem" onClick={() => { setMenu(false); setTitle(shown); setEditing(true) }}><PencilLine size={14} />제목 바꾸기</button><button type="button" role="menuitem" onClick={() => nav(`/reviews/new?from=${encodeURIComponent(r.reviewId)}`)}><RotateCcw size={14} />원고 고쳐서 다시 검토</button></span>}</span>}
      {/* 상태 표시 T4 (2026-11-30): 제목 옆 칩 대신 오른쪽 날짜 옆에 '● 답변 필요 · 오늘 14:45'. 점 색은 목록과 같음 */}
      <span className="dh-meta"><span className="dh-state" data-k={kind}><i aria-hidden="true" />{STATE_LABEL[kind]}</span><em aria-hidden="true">·</em><When v={formatWhen(r.updatedAt ?? r.createdAt)} /></span>
    </div>
  </header>
}
