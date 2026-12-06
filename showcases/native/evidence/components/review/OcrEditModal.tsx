import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Copy, Maximize, Minus, Plus, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { resubmitReview } from '../../api'
import { be, type OcrEvidence } from '../../api/backend'
import type { AdImage, Review } from '../../api/types'
import { useRole } from '../../role'
import ReadabilityPanel from './ReadabilityPanel'
import './ocrEditModal.css'

/* 이미지에서 읽은 문구 수정 모달.
   위: 수정 문구 · 아래: 원본 이미지(확대·이동)를 같이 보며 고친다.
   저장은 OCR 수정 리비전으로 남고 기존 AI 의견은 바뀌지 않는다 → 수정본으로 새 검토가 필요하다. */

const ZOOMS = [0.5, 0.75, 1, 1.5, 2, 3, 4]

/** 이 검토에서 문구를 고칠 수 있는가: 담당자 아님 · 자가검토 전 · 분석이 끝났거나 실패 */
export const canEditOcr = (r: Review, role: string) => role !== 'COMPLIANCE' && !r.selfCheck && (r.status === 'COMPLETED' || r.status === 'FAILED')
export const ocrImages = (r: Review): AdImage[] => (r.images?.length ? r.images : r.image ? [r.image] : []).filter((i) => i.imageId)

export default function OcrEditModal({ r, onClose, onSaved }: { r: Review; onClose: () => void; onSaved: () => void }) {
  const { role } = useRole()
  const images = ocrImages(r)
  const [idx, setIdx] = useState(0)
  const image = images[idx]
  const editable = canEditOcr(r, role)
  const dialog = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement|null
    dialog.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab') {
        const items=Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),textarea:not(:disabled),input:not(:disabled),select:not(:disabled),summary')??[]).filter(el=>el.getClientRects().length>0)
        const first=items[0],last=items[items.length-1]
        if(e.shiftKey && (document.activeElement===first || document.activeElement===dialog.current)){e.preventDefault();last?.focus()}
        else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus()}
      }
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev;previous?.focus() }
  }, [onClose])

  return createPortal(
    <div className="oem-backdrop" onClick={onClose}>
      <div className="oem" ref={dialog} tabIndex={-1} role="dialog" aria-modal="true" aria-label="이미지에서 읽은 문구 수정" onClick={(e) => e.stopPropagation()}>
        <header className="oem-head">
          <h2>이미지에서 읽은 문구 {editable ? '수정' : '보기'}</h2>
          {images.length > 1 && (
            <div className="fmt-seg fmt-seg-sm" role="tablist" aria-label="이미지 선택">
              {images.map((im, i) => <button key={im.imageId} type="button" role="tab" aria-selected={i === idx} className={i === idx ? 'on' : ''} onClick={() => setIdx(i)}>{i + 1}장</button>)}
            </div>
          )}
          <button type="button" className="oem-x" onClick={onClose} aria-label="닫기"><X size={18} /></button>
        </header>
        {image && <Editor key={image.imageId} r={r} image={image} editable={editable} onSaved={onSaved} onClose={onClose} />}
      </div>
    </div>,
    document.body,
  )
}

function Editor({ r, image, editable, onSaved, onClose }: { r: Review; image: AdImage; editable: boolean; onSaved: () => void; onClose: () => void }) {
  const [data, setData] = useState<OcrEvidence | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    be.imageOcr(r.reviewId, image.imageId!).then((v) => { if (active) { setData(v); setDraft(v.corrected_text ?? v.text ?? '') } })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : '문구를 불러오지 못했습니다.') })
    return () => { active = false }
  }, [r.reviewId, image.imageId])

  const current = data ? data.corrected_text ?? data.text : ''
  const dirty = !!data && draft !== current

  async function save() {
    if (!data) return
    setBusy(true); setError(''); setNotice('')
    try {
      const v = await be.correctOcr(r.reviewId, image.imageId!, { runId: data.run_id, expectedRevision: data.revision, text: draft })
      setData(v); onSaved()
      setNotice('수정본을 저장했어요. 지금 검토 의견은 수정 전 문구 기준이라, 수정본으로 새 검토가 필요해요.')
    } catch (e) { setError(e instanceof Error ? e.message : '수정본을 저장하지 못했습니다.') }
    finally { setBusy(false) }
  }
  const copy = () => navigator.clipboard.writeText(draft).then(() => setNotice('문구를 복사했어요. 새 검토의 문구 칸에 붙여 넣으면 돼요.')).catch(() => setError('문구를 직접 선택해서 복사해 주세요.'))

  /* A3 (2026-12-04): '문구' / '글자 크기 점검' 탭. 흐린 줄은 노란 밑줄, 위치를 알면 원본에도 표시.
     버튼은 '확인' → 문구를 고치면 같은 너비로 '고친 문구로 재검토' */
  const [tab, setTab] = useState<'text' | 'size'>('text')
  const mirror = useRef<HTMLDivElement>(null)
  const unsure = unsureOf(data)
  const marks = (data?.regions ?? []).filter(isUnsureRegion)
  const nav = useNavigate()
  const { user } = useRole()
  /* 확인: 고친 게 없으면 닫기. 고쳤으면 수정본을 저장하고, 고친 문구로 새 검토를 만들어(이전 검토와 연결) 그 화면으로 */
  async function confirm() {
    if (!dirty) return onClose()
    await save()
    setBusy(true)
    try {
      const { reviewId } = await resubmitReview(r.reviewId, { title: r.title, adText: draft.trim(), format: 'TEXT' }, user.name)
      onClose(); nav(`/reviews/${encodeURIComponent(reviewId)}`)
    } catch (e) { setError(e instanceof Error ? e.message : '재검토를 요청하지 못했어요. 수정본은 저장돼 있어요.') }
    finally { setBusy(false) }
  }

  return (
    <>
      <nav className="oem-tabs" role="tablist" aria-label="문구 수정">
        <button type="button" role="tab" aria-selected={tab === 'text'} onClick={() => setTab('text')}>문구</button>
        <button type="button" role="tab" aria-selected={tab === 'size'} onClick={() => setTab('size')}>글자 크기 점검</button>
      </nav>
      <section className="oem-text">
        {!data && !error && <p className="oem-muted">문구를 불러오는 중이에요.</p>}
        {data?.status === 'NOT_AVAILABLE' && <p className="oem-muted">아직 저장된 OCR 결과가 없어요.</p>}
        {data && data.status !== 'NOT_AVAILABLE' && (tab === 'text' ? (
          <>
            <div className="oem-edit">
              <div className="oem-mirror" aria-hidden="true" ref={mirror}>{draft.split('\n').map((l, i) => <p key={i}>{unsure.some((u) => l.trim() && (l.includes(u) || u.includes(l.trim()))) ? <mark>{l}</mark> : l || ' '}</p>)}</div>
              <textarea className="oem-area" aria-label="이미지에서 읽은 문구" value={draft} maxLength={16000} disabled={!editable || busy} spellCheck={false} onChange={(e) => setDraft(e.target.value)} onScroll={(e) => { if (mirror.current) mirror.current.scrollTop = e.currentTarget.scrollTop }} />
            </div>
            {unsure.length > 0 && <p className="oem-legend"><mark>노란 밑줄</mark>흐려서 확인이 필요한 곳{marks.length > 0 && ' · 원본에도 같은 자리를 표시했어요'}</p>}
            <div className="oem-sub">
              <details><summary>처음 읽은 문구{data.corrections.length ? ` · 수정 이력 ${data.corrections.length}` : ''}</summary><pre>{data.text || '읽힌 문구 없음'}</pre>
                {data.corrections.map((c) => <div key={c.revision} className="oem-rev"><b>{c.revision}차</b> · {c.created_at.slice(0, 16).replace('T', ' ')}<pre>{c.text}</pre></div>)}
              </details>
              {dirty && <button type="button" className="oem-link" onClick={() => setDraft(current)}>되돌리기</button>}
            </div>
          </>
        ) : (
          <>
            <p className="oem-size-note">매체와 게재 크기를 알고 있다면 작성해 주세요. 입력하지 않아도 검토는 가능합니다.</p>
            <ReadabilityPanel reviewId={r.reviewId} image={image} ocr={data} readOnly={!editable}/>
          </>
        ))}
        {error && <p role="alert" className="oem-error">{error}</p>}
        {notice && <p role="status" className="oem-notice">{notice}</p>}
      </section>

      <Viewer image={image} marks={marks} />

      <footer className="oem-foot">
        <button type="button" className="btn btn-ghost" onClick={copy} disabled={!draft}><Copy size={14} />문구 복사</button>
        <span className="oem-foot-note">{!editable ? '이 검토는 문구를 고칠 수 없어요' : dirty ? '고친 문구로 새 검토를 요청해요. 지금 결과는 그대로 남아요.' : '읽은 문구가 맞으면 확인을 눌러 주세요.'}</span>
        <button type="button" className="btn btn-secondary" onClick={onClose}>닫기</button>
        {editable && <button type="button" className="btn btn-primary oem-confirm" disabled={busy || (dirty && !draft.trim())} onClick={() => void confirm()}>{busy ? '요청 중' : dirty ? '고친 문구로 재검토' : '확인'}</button>}
      </footer>
    </>
  )
}

/** 흐려서 확인이 필요한 글자: OCR이 못 읽었다고 한 것 + 확인이 필요한 영역의 글자 */
const isUnsureRegion = (g: OcrEvidence['regions'][number]) => /UNREAD|LOW|PARTIAL|UNCERTAIN|REVIEW/i.test(g.status) || (g.confidence != null && g.confidence < 0.6)
const unsureOf = (d: OcrEvidence | null) => d ? [...d.unreadable, ...d.regions.filter(isUnsureRegion).map((g) => g.text ?? '')].map((t) => t.trim()).filter(Boolean) : []

/** 원본 이미지: 화면 맞춤에서 시작, −/+·Ctrl+휠로 확대, 끌어서 이동 */
function Viewer({ image, marks = [] }: { image: AdImage; marks?: OcrEvidence['regions'] }) {
  const box = useRef<HTMLDivElement>(null)
  const [fit, setFit] = useState(0)        // 화면 맞춤 배율
  const [z, setZ] = useState<number | null>(null) // null = 화면 맞춤
  const drag = useRef<{ x: number; y: number; l: number; t: number } | null>(null)
  const [grabbing, setGrabbing] = useState(false)

  useEffect(() => {
    const el = box.current
    if (!el || !image.width) return
    const calc = () => setFit(Math.max(.01,Math.min((el.clientWidth - 24) / image.width, (el.clientHeight - 24) / image.height, 1)))
    calc()
    const ro = new ResizeObserver(calc); ro.observe(el)
    return () => ro.disconnect()
  }, [image.width, image.height])

  const scale = z ?? fit
  const zoomTo = (next: number) => {
    const el = box.current
    if (!el) return setZ(next)
    // 보던 곳(가운데)을 유지하며 확대
    const cx = (el.scrollLeft + el.clientWidth / 2) / scale, cy = (el.scrollTop + el.clientHeight / 2) / scale
    setZ(next)
    requestAnimationFrame(() => { el.scrollLeft = cx * next - el.clientWidth / 2; el.scrollTop = cy * next - el.clientHeight / 2 })
  }
  const step = (d: 1 | -1) => {
    const list = [...ZOOMS, fit].sort((a, b) => a - b)
    const next = d > 0 ? list.find((v) => v > scale + 0.001) : [...list].reverse().find((v) => v < scale - 0.001)
    if (next) zoomTo(next)
  }
  const onWheel = (e: React.WheelEvent) => { if (e.ctrlKey || e.metaKey) { e.preventDefault(); step(e.deltaY < 0 ? 1 : -1) } }
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    const el = box.current!; drag.current = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop }
    el.setPointerCapture(e.pointerId); setGrabbing(true)
  }
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current, el = box.current
    if (!d || !el) return
    el.scrollLeft = d.l - (e.clientX - d.x); el.scrollTop = d.t - (e.clientY - d.y)
  }
  const up = () => { drag.current = null; setGrabbing(false) }

  return (
    <section className="oem-view" aria-label="원본 이미지">
      <div className="oem-view-bar">
        <span className="oem-view-name">{image.name?.normalize('NFC') ?? '광고 원본'}</span>
        <button type="button" onClick={() => step(-1)} aria-label="축소" disabled={scale <= ZOOMS[0]}><Minus size={14} /></button>
        <output aria-live="polite">{Math.round(scale * 100)}%</output>
        <button type="button" onClick={() => step(1)} aria-label="확대" disabled={scale >= ZOOMS[ZOOMS.length - 1]}><Plus size={14} /></button>
        <button type="button" className="oem-fit" onClick={() => setZ(null)} disabled={z === null}><Maximize size={13} />화면 맞춤</button>
      </div>
      <div ref={box} className={`oem-canvas ${grabbing ? 'is-grab' : ''}`} onWheel={onWheel} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        <div className="oem-stage" style={{ width: image.width * scale, height: image.height * scale }}>
          <img src={image.url} alt="광고 원본 이미지" draggable={false} style={{ width: image.width * scale, height: image.height * scale }} />
          {marks.filter((g) => g.polygon.length).map((g) => { const xs = g.polygon.map((q) => q[0]), ys = g.polygon.map((q) => q[1]); const x = Math.min(...xs), y = Math.min(...ys)
            return <i key={g.region_id} className="oem-mark" title="흐려서 확인이 필요한 곳" style={{ left: x * scale, top: y * scale, width: (Math.max(...xs) - x) * scale, height: (Math.max(...ys) - y) * scale }} /> })}
        </div>
      </div>
      <p className="oem-hint">끌어서 이동 · Ctrl(⌘)+휠로 확대</p>
    </section>
  )
}
