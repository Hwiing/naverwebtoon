import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal, PencilLine } from 'lucide-react'
import { be } from '../../api/backend'
import type { Review } from '../../api/types'
import { useRole } from '../../role'
import OcrEditModal, { canEditOcr, ocrImages } from './OcrEditModal'

/* variant='menu' (2026-12-04, B3·C1): 원고 머리 오른쪽 '…' 안에 '문구 수정'. 확인이 필요하면 '…'에 작은 점. onUnsure로 흐린 글자를 넘겨 원고에 점선 */
export default function OcrReviewFooter({ r, onChange, variant = 'row', onUnsure }: { r: Review; onChange: () => void; variant?: 'row' | 'menu'; onUnsure?: (texts: string[]) => void }) {
  const { role } = useRole()
  const [open,setOpen] = useState(false)
  const [menu,setMenu] = useState(false)
  const menuRef = useRef<HTMLSpanElement>(null)
  useEffect(()=>{ if(!menu) return; const off=(e:MouseEvent)=>{ if(!menuRef.current?.contains(e.target as Node)) setMenu(false) }; document.addEventListener('mousedown',off); return()=>document.removeEventListener('mousedown',off) },[menu])
  const [state,setState] = useState<'loading'|'review'|'available'|'error'>('loading')
  const ids = ocrImages(r).map(i=>i.imageId!).join(',')
  const snapshotNeedsReview = (r.ai?.company?.unreviewed_scope ?? []).some(s=>['ocr_partial_or_unreadable','independent_ocr_candidates_need_review','independent_ocr_coverage_partial'].includes(s))
  useEffect(()=>{
    let active=true
    setState('loading')
    if(ids) Promise.all(ids.split(',').map(async id=>{
      const [ocr,geometry] = await Promise.allSettled([be.imageOcr(r.reviewId,id),be.imageGeometry(r.reviewId,id)])
      const missing=ocr.status==='rejected' || ocr.value.status==='NOT_AVAILABLE'
      const partial=ocr.status==='fulfilled' && (ocr.value.status==='PARTIAL' || (ocr.value.unreadable?.length ?? 0)>0)
      const review=geometry.status==='fulfilled' ? geometry.value.small_text_review : null
      const unsure=ocr.status==='fulfilled' ? [...ocr.value.unreadable, ...ocr.value.regions.filter(g=>/UNREAD|LOW|PARTIAL|UNCERTAIN|REVIEW/i.test(g.status) || (g.confidence!=null && g.confidence<0.6)).map(g=>g.text ?? '')].map(t=>t.trim()).filter(Boolean) : []
      return {missing,unsure,needsReview:partial || (review?.candidates.length ?? 0)>0 || (review?.suspected_region_ids.length ?? 0)>0 || review?.coverage==='PARTIAL'}
    })).then(values=>{
      if(active) { setState(values.some(v=>v.needsReview) || snapshotNeedsReview ? 'review' : values.some(v=>v.missing) ? 'error' : 'available'); onUnsure?.(values.flatMap(v=>v.unsure)) }
    }).catch(()=>{if(active)setState('error')})
    return()=>{active=false}
  },[r.reviewId,ids,r.ocrCorrectionPending,snapshotNeedsReview])
  if(!ids) return null
  const needsReview = state==='review' || snapshotNeedsReview
  const note = r.ocrCorrectionPending ? '문구 수정본이 저장되었습니다. 현재 검토 의견은 수정 전 문구 기준입니다.'
    : needsReview ? '일부 문구는 원본 확인이 필요합니다.'
    : state==='error' ? '인식 상태를 확인하지 못했습니다. 원본 이미지와 문구를 대조해 주세요.'
    : state==='loading' ? '이미지에서 읽은 문구의 확인 상태를 불러오고 있습니다.'
    : '이미지에서 읽은 문구입니다. 원본과 대조해 주세요.'
  const label = canEditOcr(r,role) ? '추출 문구 확인·수정' : '추출 문구 확인'
  if (variant==='menu') return <>
    <span className="ocr-more-wrap" ref={menuRef}>
      <button type="button" className="ocr-more" aria-label={needsReview ? '원고 더보기 · 문구 확인 필요' : '원고 더보기'} aria-expanded={menu} aria-haspopup="menu" onClick={()=>setMenu(!menu)}><MoreHorizontal size={16}/>{needsReview && <i/>}</button>
      {menu && <span className="ocr-menu" role="menu"><button type="button" role="menuitem" onClick={()=>{setMenu(false);setOpen(true)}}><PencilLine size={13}/>{canEditOcr(r,role) ? '문구 수정' : '읽은 문구 보기'}</button></span>}
    </span>
    {open && <OcrEditModal r={r} onClose={()=>setOpen(false)} onSaved={onChange}/>}
  </>
  return <>
    <div className="crx-read-row" aria-label="추출 문구 안내">
      <p className="crx-read-note" title={note}>{note}</p>
      <button type="button" className={`crx-ocr-edit ${needsReview ? 'crx-ocr-edit-review' : ''}`} data-review-needed={needsReview}
        aria-label={label} title={needsReview ? `문구 확인 필요 · ${label}` : label} onClick={()=>setOpen(true)}><PencilLine size={17}/></button>
    </div>
    {open && <OcrEditModal r={r} onClose={()=>setOpen(false)} onSaved={onChange}/>}
  </>
}
