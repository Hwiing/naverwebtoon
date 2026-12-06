import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Maximize2, Minus, Plus, X } from 'lucide-react'
import type { AdImage, Region } from '../../api/types'
import './imageLightbox.css'

/**
 * 이미지 원고 위의 검토 표시.
 * 표현이 있는 위치(region, 0~1 비율)에 테두리 상자와 번호 점을 올린다.
 * 선택한 표시는 민트 테두리로 바뀌고, setRef로 넘긴 번호 점은 리본 연결선의 시작점이 된다.
 */
export function AdCanvas({ image, marks, active, onSelect, setRef, onZoom, onLoad }: {
  image: AdImage; marks: { n: number; region?: Region }[]; active: number
  onSelect: (n: number) => void; setRef?: (n: number, el: HTMLElement | null) => void; onZoom?: () => void; onLoad?: () => void
}) {
  return (
    <div className="ad-canvas">
      <img src={image.url} alt="광고 이미지 원고" onLoad={onLoad} onClick={onZoom} style={onZoom ? {cursor:'zoom-in'} : undefined} />
      {marks.map(({ n, region: g }) => g && (
        <button key={n} type="button" className={`ad-mark ${active === n ? 'ad-mark-on' : ''}`} onClick={() => onSelect(n)}
          style={{ left: `${g.x * 100}%`, top: `${g.y * 100}%`, width: `${g.w * 100}%`, height: `${g.h * 100}%` }} aria-label={`검토 표시 ${n}`}>
          <span className="mark-dot" ref={(el) => setRef?.(n, el)}>{n}</span>
        </button>
      ))}
      {onZoom && <button type="button" className="ad-zoom" onClick={onZoom}><Maximize2 size={13} />크게 보기</button>}
    </div>
  )
}

/** 이미지를 화면 가득 크게. 작은 글씨(제한 조건)까지 확인하는 용도 */
export function ImageLightbox({ image, onClose }: { image: AdImage; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null)
  const [zoom,setZoom] = useState(1)
  const [viewport,setViewport] = useState(()=>({width:window.innerWidth,height:window.innerHeight}))
  const ratio = image.width > 0 && image.height > 0 ? image.width/image.height : 1
  const fitWidth = Math.max(1,Math.min(viewport.width-48,(viewport.height-150)*ratio))
  useEffect(() => {
    const previous = document.activeElement as HTMLElement|null
    const overflow = document.body.style.overflow
    document.body.style.overflow='hidden'
    dialog.current?.focus()
    const h = (e: KeyboardEvent) => {
      if(e.key === 'Escape') onClose()
      if(e.key === 'Tab') {
        const buttons=Array.from(dialog.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')??[])
        const first=buttons[0],last=buttons[buttons.length-1]
        if(e.shiftKey && (document.activeElement===first || document.activeElement===dialog.current)){e.preventDefault();last?.focus()}
        else if(!e.shiftKey && document.activeElement===last){e.preventDefault();first?.focus()}
      }
    }
    window.addEventListener('keydown', h)
    return () => {window.removeEventListener('keydown', h);document.body.style.overflow=overflow;previous?.focus()}
  }, [onClose])
  useEffect(()=>{const resize=()=>setViewport({width:window.innerWidth,height:window.innerHeight});window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize)},[])
  return createPortal(
    <div className="lightbox lightbox-viewer" ref={dialog} tabIndex={-1} role="dialog" aria-label="광고 원본 크게 보기" aria-modal="true" onClick={onClose}>
      <div className="lightbox-viewport" onClick={e=>e.stopPropagation()}><img src={image.url} alt="광고 이미지 원고 크게 보기" style={{width:fitWidth*zoom,height:'auto'}} /></div>
      <div className="lightbox-bar" onClick={e=>e.stopPropagation()}><span>{image.name?.normalize('NFC') ?? '광고 원본'}</span>
        <button type="button" aria-label="이미지 축소" disabled={zoom<=1} onClick={()=>setZoom(v=>Math.max(1,v-.5))}><Minus size={16}/></button>
        <output aria-live="polite">{Math.round(zoom*100)}%</output>
        <button type="button" aria-label="이미지 확대" disabled={zoom>=4} onClick={()=>setZoom(v=>Math.min(4,v+.5))}><Plus size={16}/></button>
        <button type="button" className="lightbox-fit" onClick={()=>setZoom(1)}>화면 맞춤</button>
        <button type="button" onClick={onClose} aria-label="닫기"><X size={18} /></button>
      </div>
    </div>,document.body)
}
