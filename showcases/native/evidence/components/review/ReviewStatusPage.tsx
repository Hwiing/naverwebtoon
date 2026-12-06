import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, Copy, ImageUp, Loader2, RotateCw, Trash2 } from 'lucide-react'
import { deleteReview, failureText, resubmitReview } from '../../api'
import { authedImageUrl } from '../../api/auth'
import { reviewNo } from '../../api/backend'
import type { Review, ReviewInput } from '../../api/types'
import { useRole } from '../../role'
import { ACCEPT, MAX_MB, readImage } from '../useImageSelection'
import DetailHeader from './DetailHeader'
import './reviewStatusPage.css'

/* AI 결과가 아직 없거나(대기·문구 읽기) AI까지 가지 못하고 실패한 검토 (2026-11-30)
   실패 안내 = 에러 안내 · 브랜드 E2 (2026-12-02): Adchecky가 말하는 방식. 버튼은 다시 분석 · 원본 다시 올리기 · 삭제
   (담당자에게 맡기기는 뺌). 영어 내부 메시지는 '오류 정보' 안에만 */
const SYMBOL = '/naverwebtoon/service-assets/evidence/brand/blue-mint/adchecky-symbol.svg'

export default function ReviewStatusPage({ r, onChange }: { r: Review; onChange: () => void }) {
  const nav = useNavigate()
  const { user } = useRole()
  const [busy, setBusy] = useState<'' | 'retry' | 'upload' | 'delete'>(''), [error, setError] = useState('')
  const [info, setInfo] = useState(false), [confirmDelete, setConfirmDelete] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const failed = r.status === 'FAILED' || r.ai?.status === 'failed'
  const images = r.images?.length ? r.images : r.image ? [r.image] : []
  const base = (): ReviewInput => ({ title: r.title, adText: images.length ? '' : r.adText, format: r.format, industry: r.industry, productTerms: r.productTerms, exposure: r.exposure })
  // 새 검토를 만들고(이전 검토와 연결) 그 검토로 이동한다. 이 검토의 기록은 그대로 남는다
  const resubmit = async (kind: 'retry' | 'upload', input: ReviewInput) => {
    setBusy(kind); setError('')
    try { const { reviewId } = await resubmitReview(r.reviewId, input, user.name); nav(`/reviews/${encodeURIComponent(reviewId)}`) }
    catch (e) { setError(e instanceof Error ? e.message : '요청하지 못했어요.') } finally { setBusy('') }
  }
  /* 다시 분석: 같은 원고로. 원본 이미지는 인증된 주소라 먼저 받아 둔다 */
  const retry = async () => resubmit('retry', { ...base(), images: await Promise.all(images.map(async (i) => ({ ...i, url: await authedImageUrl(i.url) }))) })
  /* 원본 다시 올리기: 고른 파일로 */
  const pick = (files: File[]) => {
    if (!files.length) return
    if (files.length > 10) return setError('이미지는 최대 10장까지 올릴 수 있어요.')
    if (files.some((f) => !ACCEPT.includes(f.type))) return setError('PNG·JPG 이미지만 올릴 수 있어요.')
    if (files.some((f) => f.size > MAX_MB * 1024 * 1024)) return setError(`${MAX_MB}MB 이하 이미지만 올릴 수 있어요.`)
    setBusy('upload'); setError('')
    Promise.all(files.map(readImage)).then((images) => resubmit('upload', { ...base(), adText: '', images }), () => { setBusy(''); setError('이미지를 읽지 못했어요. 다른 파일로 다시 시도해 주세요.') })
  }
  const remove = async () => {
    setBusy('delete'); setError('')
    try { await deleteReview(r.reviewId); nav('/reviews') } catch (e) { setError(e instanceof Error ? e.message : '삭제하지 못했어요.'); setConfirmDelete(false) } finally { setBusy('') }
  }
  const raw = r.failureReason || r.ai?.error || ''
  return <main className="page page-paper rw-page rs-page">
    <DetailHeader r={r} onChange={onChange} />
    <div className="rs-layout">
      <section className="rs-source" aria-label="광고 원고">
        <header><h2>광고 원고</h2>{images.length > 1 && <small>이미지 {images.length}장</small>}</header>
        {images.length ? <ul className="rs-images">{images.map((image, i) => <li key={image.url}><img src={image.url} alt={image.name ?? `광고 이미지 ${i + 1}`} /><span>{image.name?.normalize('NFC') ?? `광고 이미지 ${i + 1}`}</span></li>)}</ul>
          : <p className="rs-text">{r.adText}</p>}
      </section>
      <section className={`rs-card ${failed ? 'is-failed' : ''}`} role={failed ? 'alert' : 'status'}>
        {failed ? <>
          <span className="rs-dot">분석 중단</span>
          <div className="rs-msg"><span className="rs-avatar"><img src={SYMBOL} alt="" /></span><div>
            <p className="rs-bubble">이번 검토는 끝내지 못했어요. {failureText(raw)}</p>
            <p className="rs-help">{images.length ? '같은 원고로 다시 분석하면 대부분 이어져요. 글씨가 작거나 흐리면 원본 파일을 다시 올려 주세요.' : '같은 원고로 다시 분석하면 대부분 이어져요.'}</p>
            <div className="rs-actions">
              <button type="button" className="rs-primary" disabled={!!busy} onClick={() => void retry()}>{busy === 'retry' ? <Loader2 size={14} className="animate-spin" /> : <RotateCw size={14} />}{busy === 'retry' ? '요청 중' : '다시 분석'}</button>
              {images.length > 0
                ? <button type="button" className="rs-secondary" disabled={!!busy} onClick={() => fileRef.current?.click()}>{busy === 'upload' ? <Loader2 size={14} className="animate-spin" /> : <ImageUp size={14} />}{busy === 'upload' ? '올리는 중' : '원본 다시 올리기'}</button>
                : <button type="button" className="rs-secondary" disabled={!!busy} onClick={() => nav(`/reviews/new?from=${encodeURIComponent(r.reviewId)}`)}>문구 고쳐서 다시 올리기</button>}
              <input ref={fileRef} type="file" multiple hidden accept={ACCEPT.join(',')} onChange={(e) => { pick([...(e.target.files ?? [])]); e.target.value = '' }} />
              {confirmDelete
                ? <span className="rs-confirm">이 검토를 삭제할까요?<button type="button" className="rs-danger" disabled={!!busy} onClick={() => void remove()}>{busy === 'delete' ? '삭제 중' : '삭제'}</button><button type="button" className="rs-text" onClick={() => setConfirmDelete(false)}>취소</button></span>
                : <button type="button" className="rs-text rs-delete" disabled={!!busy} onClick={() => setConfirmDelete(true)}><Trash2 size={14} />삭제</button>}
            </div>
            {error && <p className="rs-error" role="alert">{error}</p>}
            {raw && <div className="rs-info"><button type="button" aria-expanded={info} onClick={() => setInfo(!info)}>오류 정보<ChevronDown size={13} /></button>
              {info && <div className="rs-info-box"><code>{raw}</code><span>검토 {reviewNo(r.reviewId)}</span><button type="button" onClick={() => void navigator.clipboard?.writeText(`${reviewNo(r.reviewId)} ${raw}`)}><Copy size={12} />복사</button></div>}</div>}
          </div></div>
        </> : <>
          <span className="rs-chip is-run"><Loader2 size={13} className="animate-spin" />{r.awaitingOcr ? '문구 읽는 중' : '대기 중'}</span>
          <h1>{r.awaitingOcr ? '이미지 속 문구를 읽고 있어요' : '검토를 준비하고 있어요'}</h1>
          <p className="rs-help">AI 분석이 시작되면 이 화면에서 쟁점과 근거를 바로 볼 수 있어요. 화면을 나가도 분석은 계속됩니다.</p>
        </>}
        <p className="rs-note">AI 참고용 · 법률 자문 아님</p>
      </section>
    </div>
  </main>
}
