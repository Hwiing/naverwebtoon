import { useEffect, useId, useState, type PointerEvent } from 'react'
import { be, type OcrEvidence } from '../../api/backend'
import type { AdImage } from '../../api/types'
import type { GeometryEvidence, MeasuredRegion, PlacementAssessment, PlacementConditions, Point } from '../../api/readabilityTypes'
import './readability.css'

const BASIS: Record<string, string> = { UNKNOWN: '입력 부족', DECLARED: '사용자가 입력한 실제값', ESTIMATED: '가정 시나리오' }
const REASON: Record<string, string> = {
  EXPOSURE_SIZE_UNKNOWN: '실제 게재 크기가 입력되지 않았습니다.',
  CURVED_OR_UNVERIFIED_PLANE: '곡면 또는 평면 여부 미확인으로 인쇄 길이를 계산하지 않았습니다.',
  CAPTURE_TRANSFORM_UNVERIFIED: '스크린샷의 원본 범위·리사이즈 여부가 확인되지 않았습니다.',
  NO_MEASURED_REGIONS: '문구 위치를 점검하거나 측정할 영역을 직접 지정해 주세요.',
}
const fmt = (v: number | null | undefined) => v == null ? '미상' : Number(v.toFixed(3)).toString()
type Manual = { polygon: Point[]; text: string | null }

export default function ReadabilityPanel({ reviewId, image, ocr, readOnly = false }: {
  reviewId: string; image: AdImage; ocr: OcrEvidence; readOnly?: boolean
}) {
  const [geometry, setGeometry] = useState<GeometryEvidence | null>(null)
  const [saved, setSaved] = useState<PlacementAssessment[]>([])
  const [editing, setEditing] = useState<PlacementAssessment | null>(null)
  const [result, setResult] = useState<PlacementAssessment | null>(null)
  const [name, setName] = useState('사용처 1')
  const [medium, setMedium] = useState<'SCREEN' | 'PRINT'>('SCREEN')
  const [basis, setBasis] = useState<'UNKNOWN' | 'DECLARED' | 'ESTIMATED'>('UNKNOWN')
  const [width, setWidth] = useState(''), [height, setHeight] = useState('')
  const [widthMax, setWidthMax] = useState(''), [heightMax, setHeightMax] = useState('')
  const [fit, setFit] = useState<PlacementConditions['fit']>('contain')
  const [position, setPosition] = useState<Point>([.5, .5])
  const [capture, setCapture] = useState<PlacementConditions['capture_kind']>('UNKNOWN')
  const [plane, setPlane] = useState<PlacementConditions['plane']>('UNKNOWN')
  const [verified, setVerified] = useState(false)
  const [captureWidth, setCaptureWidth] = useState(''), [distance, setDistance] = useState('')
  const [roi, setRoi] = useState<PlacementConditions['roi']>(null)
  const [manual, setManual] = useState<Manual[]>([])
  const [drawMode, setDrawMode] = useState<'inspect' | 'roi' | 'region'>('inspect')
  const [start, setStart] = useState<Point | null>(null), [end, setEnd] = useState<Point | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [busy, setBusy] = useState(false), [detecting, setDetecting] = useState(false)
  const [error, setError] = useState(''), [notice, setNotice] = useState('')
  const [actualSize, setActualSize] = useState(false)
  const id = useId().replace(/:/g, '')
  const regions: MeasuredRegion[] = geometry?.regions ?? ocr.regions.map(r => ({ ...r, relative_height: r.box_height_px / ocr.height }))
  const unit = medium === 'SCREEN' ? 'CSS px' : 'mm'
  useEffect(() => {
    let active = true
    Promise.allSettled([be.imageGeometry(reviewId, image.imageId!), be.placements(reviewId, image.imageId!)]).then(values => {
      if (!active) return
      if (values[0].status === 'fulfilled') setGeometry(values[0].value)
      if (values[1].status === 'fulfilled' && Array.isArray(values[1].value)) setSaved(values[1].value)
    })
    return () => { active = false }
  }, [reviewId, image.imageId, ocr.run_id])

  async function detect() {
    setDetecting(true); setError(''); setNotice('')
    try {
      const value = await be.detectGeometry(reviewId, image.imageId!)
      setGeometry(value); setNotice('문구 위치와 독립 판독 후보를 저장했습니다. 기존 전사문은 유지됩니다.')
    } catch (e) { setError(e instanceof Error ? e.message : '위치 점검에 실패했습니다.') }
    finally { setDetecting(false) }
  }
  function point(e: PointerEvent<SVGSVGElement>): Point {
    const box = e.currentTarget.getBoundingClientRect()
    return [Math.max(0, Math.min(ocr.width, (e.clientX - box.left) * ocr.width / box.width)),
      Math.max(0, Math.min(ocr.height, (e.clientY - box.top) * ocr.height / box.height))]
  }
  function finish(e: PointerEvent<SVGSVGElement>) {
    if (!start) return
    const last = point(e), x0 = Math.min(start[0], last[0]), y0 = Math.min(start[1], last[1]), x1 = Math.max(start[0], last[0]), y1 = Math.max(start[1], last[1])
    if (x1 - x0 >= 1 && y1 - y0 >= 1) {
      if (drawMode === 'roi') setRoi([x0, y0, x1, y1])
      else if (drawMode === 'region' && manual.length < 50) setManual(v => [...v, { polygon: [[x0,y0],[x1,y0],[x1,y1],[x0,y1]], text: null }])
    }
    setStart(null); setEnd(null)
  }
  function load(value: PlacementAssessment) {
    const p = value.request.placement
    setEditing(value); setResult(value); setName(p.name); setMedium(p.medium); setBasis(p.basis)
    setWidth(p.width?.toString() ?? ''); setHeight(p.height?.toString() ?? ''); setWidthMax(p.width_max?.toString() ?? ''); setHeightMax(p.height_max?.toString() ?? '')
    setFit(p.fit); setPosition(p.object_position); setCapture(p.capture_kind); setPlane(p.plane); setVerified(p.capture_verified)
    setCaptureWidth(p.capture_css_width?.toString() ?? ''); setDistance(p.viewing_distance_mm?.toString() ?? '')
    setRoi(p.roi); setManual(value.request.manual_regions ?? []); setError(''); setNotice('')
  }
  function newPlacement() {
    setEditing(null); setResult(null); setName(`사용처 ${saved.length + 1}`); setBasis('UNKNOWN')
    setWidth(''); setHeight(''); setWidthMax(''); setHeightMax(''); setRoi(null); setManual([]); setNotice(''); setError('')
  }
  async function save() {
    const number = (value: string) => value.trim() ? Number(value) : null
    const p: PlacementConditions = { name: name.trim(), medium, size_state: basis === 'UNKNOWN' ? 'UNKNOWN' : 'KNOWN', basis,
      width: basis === 'UNKNOWN' ? null : number(width), height: basis === 'UNKNOWN' || fit === 'width' ? null : number(height),
      width_max: basis === 'UNKNOWN' ? null : number(widthMax), height_max: basis === 'UNKNOWN' || fit === 'width' ? null : number(heightMax),
      fit, object_position: position, roi, capture_kind: capture, plane, capture_verified: verified,
      capture_css_width: number(captureWidth), viewing_distance_mm: number(distance) }
    const numbers = [p.width, p.height, p.width_max, p.height_max, p.capture_css_width, p.viewing_distance_mm]
    if (!p.name || numbers.some(v => v != null && (!Number.isFinite(v) || v <= 0)) || basis !== 'UNKNOWN' && (p.width == null || fit !== 'width' && p.height == null)) {
      setError('사용처 이름과 0보다 큰 표시 크기를 입력해 주세요.'); return
    }
    setBusy(true); setError(''); setNotice('')
    try {
      const value = await be.savePlacement(reviewId, image.imageId!, { ocr_run_id: ocr.run_id, placement_id: editing?.placement_id ?? null,
        expected_revision: editing?.revision ?? 0, placement: p, manual_regions: manual })
      setResult(value); setEditing(value)
      setSaved(v => [...v.filter(x => x.placement_id !== value.placement_id), value])
      setNotice('사용처별 계산 결과를 저장했습니다. 문구를 다시 인식하지 않고 저장된 영역으로 계산했습니다.')
    } catch (e) { setError(e instanceof Error ? e.message : '계산 결과를 저장하지 못했습니다.') }
    finally { setBusy(false) }
  }
  const omitted = geometry?.small_text_review
  const projected = result?.result
  const t = projected?.transform
  const roiPolygon = projected ? [[projected.roi[0], projected.roi[1]], [projected.roi[2], projected.roi[1]], [projected.roi[2], projected.roi[3]], [projected.roi[0], projected.roi[3]]].map(([x,y]) => `${x * (t?.sx ?? 1) + (t?.tx ?? 0)},${y * (t?.sy ?? 1) + (t?.ty ?? 0)}`).join(' ') : ''
  return <details className="readability-panel">
    <summary>작은 글씨·사용처별 크기와 잘림</summary>
    <p className="readability-note">글자 영역을 측정해 웹 표시 크기·인쇄 길이로 환산합니다. 폰트 크기나 적법성 판정이 아닙니다.</p>
    {error && <p role="alert" className="readability-error">{error}</p>}
    <div className="readability-actions">
      {!readOnly && <button type="button" className="btn btn-secondary" disabled={detecting || busy} onClick={detect}>{detecting ? '위치·누락 점검 중…' : geometry?.geometry_run_id ? '저장된 위치 점검 확인' : '문구 위치·누락 점검'}</button>}
      <span className="readability-note">{regions.length}개 영역 · 원문 전사와 별도로 보존</span>
    </div>
    {omitted && <section className="readability-coverage" aria-label="작은 글씨 점검 범위">
      <p>{omitted.coverage === 'PARTIAL' ? '일부 영역만 점검했습니다.' : '계획한 영역 점검을 마쳤습니다.'} 모든 작은 글씨의 발견을 보증하지 않습니다.</p>
      <p>원문과 다른 판독 후보 {omitted.candidates.length}개 · 확인할 텍스트 영역 {omitted.suspected_region_ids.length}개</p>
      {!!omitted.candidates.length && <details><summary>누락·다른 판독 의심 문구 확인</summary><ul>{omitted.candidates.map(c => <li key={c.region_id}><button type="button" onClick={() => setSelected(c.region_id)}>{c.text}{c.small_region ? ' · 작은 영역' : ''}</button></li>)}</ul><p>보조 판독의 오인식일 수도 있습니다. 원본과 대조한 뒤 전사문을 수정해 주세요.</p></details>}
      <details><summary>점검 범위·방법</summary><p>타일 {omitted.tiles_processed}/{omitted.tiles_planned} · 확대 점검 {omitted.detail_passes ?? 0}회</p><p>작은 영역은 원본 이미지 높이의 2% 미만인 경우의 내부 분류입니다.</p></details>
    </section>}
    <div className="readability-actions">
      <button type="button" className={`btn btn-secondary ${drawMode === 'inspect' ? 'readability-on' : ''}`} onClick={() => setDrawMode('inspect')}>영역 보기</button>
      {!readOnly && <>
        <button type="button" className={`btn btn-secondary ${drawMode === 'region' ? 'readability-on' : ''}`} onClick={() => setDrawMode('region')}>측정 영역 직접 지정</button>
        <button type="button" className={`btn btn-secondary ${drawMode === 'roi' ? 'readability-on' : ''}`} onClick={() => setDrawMode('roi')}>광고 부분 지정</button>
        {roi && <button type="button" className="btn btn-ghost" onClick={() => setRoi(null)}>이미지 전체 사용</button>}
      </>}
    </div>
    {drawMode !== 'inspect' && <p className="readability-note">원본에서 드래그해 {drawMode === 'roi' ? '실제 광고가 차지하는 부분' : '측정할 한 줄의 글자 영역'}을 지정하세요. 직접 지정한 영역은 사용자 지정 근거로 표시됩니다.</p>}
    <div className="readability-source">
      <img src={image.url} alt="게재 크기를 측정할 광고 원본" />
      <svg viewBox={`0 0 ${ocr.width} ${ocr.height}`} aria-label="측정할 광고와 글자 영역" style={{ touchAction: drawMode === 'inspect' ? 'auto' : 'none', cursor: drawMode === 'inspect' ? 'default' : 'crosshair' }}
        onPointerDown={e => { if (drawMode !== 'inspect' && !readOnly) { e.currentTarget.setPointerCapture(e.pointerId); setStart(point(e)); setEnd(point(e)) } }}
        onPointerMove={e => { if (start) setEnd(point(e)) }} onPointerUp={finish} onPointerCancel={() => { setStart(null); setEnd(null) }}>
        {regions.map(r => <polygon key={r.region_id} points={r.polygon.map(p => p.join(',')).join(' ')} onClick={() => { if (drawMode === 'inspect') setSelected(r.region_id) }}
          fill={selected === r.region_id ? '#18a99933' : 'transparent'} stroke={r.status === 'SUSPECTED_TEXT' ? '#be6d19' : '#178a80'} strokeWidth={Math.max(ocr.width / 500, 1)} />)}
        {manual.map((r,n) => <polygon key={n} points={r.polygon.map(p => p.join(',')).join(' ')} fill="#497ce522" stroke="#497ce5" strokeWidth={Math.max(ocr.width / 400, 1)} />)}
        {roi && <rect x={roi[0]} y={roi[1]} width={roi[2]-roi[0]} height={roi[3]-roi[1]} fill="transparent" stroke="#ab468a" strokeDasharray="8 5" strokeWidth={Math.max(ocr.width / 300, 2)} />}
        {start && end && <rect x={Math.min(start[0],end[0])} y={Math.min(start[1],end[1])} width={Math.abs(end[0]-start[0])} height={Math.abs(end[1]-start[1])} fill="#497ce533" stroke="#497ce5" />}
      </svg>
    </div>
    {manual.map((m,n) => <div key={n} className="readability-manual"><label>직접 지정 {n+1}<input aria-label={`직접 지정 ${n+1} 문구`} value={m.text ?? ''} placeholder="문구 메모 (선택)" disabled={readOnly} onChange={e => setManual(v => v.map((r,i) => i === n ? { ...r, text: e.target.value || null } : r))} /></label>{!readOnly && <button type="button" className="btn btn-ghost" onClick={() => setManual(v => v.filter((_,i) => i !== n))}>영역 삭제</button>}</div>)}
    <div className="readability-fields">
      <label>사용처 이름<input value={name} maxLength={100} onChange={e => setName(e.target.value)} disabled={readOnly} /></label>
      <label>매체<select aria-label="측정 매체" value={medium} onChange={e => setMedium(e.target.value as typeof medium)} disabled={readOnly}><option value="SCREEN">웹·SNS 화면</option><option value="PRINT">인쇄물·포장·전단</option></select></label>
      <label>크기 근거<select aria-label="게재 크기 근거" value={basis} onChange={e => setBasis(e.target.value as typeof basis)} disabled={readOnly}><option value="UNKNOWN">실제 크기를 모름</option><option value="DECLARED">실제값 직접 입력</option><option value="ESTIMATED">가정값으로 시뮬레이션</option></select></label>
      <label>표시 방식<select aria-label="표시 방식" value={fit} onChange={e => setFit(e.target.value as typeof fit)} disabled={readOnly}><option value="contain">전체가 보이도록 맞춤 (contain)</option><option value="cover">지면을 채움·일부 잘림 (cover)</option><option value="fill">가로·세로에 맞춰 늘림 (fill)</option><option value="width">폭 기준·비율 유지</option></select></label>
      <label>광고 표시 폭 ({unit})<input aria-label={`광고 표시 폭 (${unit})`} type="number" min="0.001" step="any" value={width} disabled={basis === 'UNKNOWN' || readOnly} onChange={e => setWidth(e.target.value)} placeholder="알고 있는 실제값" /></label>
      <label>광고 표시 높이 ({unit})<input aria-label={`광고 표시 높이 (${unit})`} type="number" min="0.001" step="any" value={height} disabled={basis === 'UNKNOWN' || fit === 'width' || readOnly} onChange={e => setHeight(e.target.value)} placeholder={fit === 'width' ? '비율로 계산' : '알고 있는 실제값'} /></label>
      <label>자료 성격<select value={capture} onChange={e => setCapture(e.target.value as typeof capture)} disabled={readOnly}><option value="UNKNOWN">모름</option><option value="DESIGN_EXPORT">시안·원본 이미지</option><option value="SCREENSHOT">실제 화면 캡처</option><option value="SCAN">스캔</option><option value="PHOTO">촬영 사진</option></select></label>
      {medium === 'PRINT' && <label>인쇄·촬영 면<select aria-label="인쇄 면 상태" value={plane} onChange={e => setPlane(e.target.value as typeof plane)} disabled={readOnly}><option value="UNKNOWN">평면 여부 미확인</option><option value="FLAT_CONFIRMED">평면·광고 영역 대응 확인</option><option value="CURVED">곡면·접힌 포장</option></select></label>}
    </div>
    {capture === 'SCREENSHOT' && <div className="readability-capture"><label><input type="checkbox" checked={verified} disabled={readOnly} onChange={e => setVerified(e.target.checked)} />캡처 범위와 표시 영역이 대응하고 캡처 후 리사이즈하지 않았음을 확인했습니다.</label><label>대응하는 화면 폭 (CSS px, 선택)<input type="number" min="0.001" value={captureWidth} disabled={readOnly} onChange={e => setCaptureWidth(e.target.value)} /></label><p>DPR만으로 실제 글자 크기를 확정하지 않습니다.</p></div>}
    <details className="readability-extra"><summary>정렬·크기 범위·관찰 거리</summary><div className="readability-fields">
      <label>가로 정렬 (0~1)<input type="number" min="0" max="1" step=".1" value={position[0]} disabled={readOnly} onChange={e => setPosition([Number(e.target.value),position[1]])} /></label>
      <label>세로 정렬 (0~1)<input type="number" min="0" max="1" step=".1" value={position[1]} disabled={readOnly} onChange={e => setPosition([position[0],Number(e.target.value)])} /></label>
      <label>최대 폭 ({unit}, 선택)<input type="number" min="0.001" value={widthMax} disabled={basis === 'UNKNOWN' || readOnly} onChange={e => setWidthMax(e.target.value)} /></label>
      <label>최대 높이 ({unit}, 선택)<input type="number" min="0.001" value={heightMax} disabled={basis === 'UNKNOWN' || fit === 'width' || readOnly} onChange={e => setHeightMax(e.target.value)} /></label>
      {medium === 'PRINT' && <label>관찰 거리 (mm, 선택)<input type="number" min="1" value={distance} disabled={readOnly} onChange={e => setDistance(e.target.value)} /></label>}
    </div></details>
    {!readOnly && <div className="readability-actions"><button type="button" className="btn btn-primary" onClick={save} disabled={busy || detecting}>{busy ? '계산 중…' : editing ? '조건 변경·재계산 저장' : '크기·잘림 계산하고 저장'}</button><button type="button" className="btn btn-secondary" onClick={newPlacement}>다른 사용처 추가</button></div>}
    {notice && <p role="status" className="readability-note">{notice}</p>}
    {!!saved.length && <div className="readability-saved" aria-label="저장된 사용처">{saved.map(s => <button type="button" key={s.placement_id} className={result?.placement_id === s.placement_id ? 'readability-on' : ''} onClick={() => load(s)}>{s.result.placement.name} · {s.result.placement.medium === 'SCREEN' ? '웹' : '인쇄'} · {BASIS[s.result.basis]} · {s.revision}차{s.stale ? ' · 이전 OCR 기준' : ''}</button>)}</div>}
    {projected && <section className="readability-result" aria-label="사용처별 측정 결과">
      <h4>{projected.placement.name} · {BASIS[projected.basis]}</h4>
      <p>{projected.assessment_status === 'REVIEW_NEEDED' ? '잘린 영역을 확인해 주세요.' : projected.assessment_status === 'INSUFFICIENT_EVIDENCE' ? '측정에 필요한 정보가 부족합니다.' : '계산 범위에서 잘림 신호가 없습니다.'}</p>
      {projected.missing_evidence.map(r => <p key={r} className="readability-note">{REASON[r] ?? r}</p>)}
      {projected.capture_scale != null && <p className="readability-note">캡처 픽셀/CSS px 비율: {fmt(projected.capture_scale)} (사용자 확인 기반)</p>}
      {t && <>
        {projected.unit === 'CSS_PX' && <label className="readability-note"><input type="checkbox" checked={actualSize} onChange={e => setActualSize(e.target.checked)} />입력한 CSS 크기로 보기 (큰 경우 스크롤)</label>}
        <p className="readability-note">{projected.unit === 'MM' ? '인쇄 미리보기는 비율 확인용이며 화면상의 물리 mm를 재현하지 않습니다.' : '브라우저 CSS 크기의 시뮬레이션입니다.'}</p>
        <div className="readability-preview"><svg viewBox={`0 0 ${t.container_width} ${t.container_height}`} width={actualSize && projected.unit === 'CSS_PX' ? t.container_width : '100%'}
          style={{ maxWidth: actualSize && projected.unit === 'CSS_PX' ? 'none' : 700, display: 'block' }} aria-label="게재 조건 미리보기">
          <defs><clipPath id={`${id}-roi`}><polygon points={roiPolygon} /></clipPath></defs>
          <g clipPath={`url(#${id}-roi)`}><image href={image.url} width={ocr.width} height={ocr.height} transform={`matrix(${t.sx} 0 0 ${t.sy} ${t.tx} ${t.ty})`} /></g>
          {projected.regions.map(r => r.display_polygon && <polygon key={r.region_id} points={r.display_polygon.map(p => p.join(',')).join(' ')} fill="transparent" stroke={r.clipped ? '#bc421b' : '#188b80'} strokeWidth={Math.max(t.container_width / 500, .3)} />)}
        </svg></div>
      </>}
      <p className="readability-note">텍스트 영역 높이와 추정 대비를 표시합니다. 법적 최소 글자 크기·접근성 준수 기준으로 판정하지 않습니다.</p>
      <div className="readability-table"><table><thead><tr><th>문구·영역</th><th>원본 영역 높이</th><th>상대 높이</th><th>표시 영역 높이</th><th>보이는 면적</th><th>명도 대비 추정</th>{projected.regions.some(r => r.visual_angle_degrees != null) && <th>시각도</th>}</tr></thead><tbody>
        {projected.regions.map(r => <tr key={r.region_id} className={selected === r.region_id ? 'readability-selected' : ''} onClick={() => setSelected(r.region_id)}>
          <td>{r.text ?? '미확인 텍스트 영역'}{r.source === 'USER_REGION' && <small>사용자 직접 지정</small>}</td><td>{fmt(r.box_height_px)} image px</td><td>{fmt(r.relative_height * 100)}%</td>
          <td>{r.displayed_height_range ? `${fmt(r.displayed_height_range[0])}${r.displayed_height_range[1] !== r.displayed_height_range[0] ? `~${fmt(r.displayed_height_range[1])}` : ''} ${projected.unit === 'CSS_PX' ? 'CSS px' : 'mm'}` : '미상'}</td>
          <td>{fmt(r.visible_area_ratio * 100)}%{r.clipped && <small>일부 잘림</small>}</td><td>{r.contrast?.ratio != null ? `${r.contrast.range && r.contrast.range[0] !== r.contrast.range[1] ? `${fmt(r.contrast.range[0])}~${fmt(r.contrast.range[1])}` : fmt(r.contrast.ratio)}:1 (추정)` : '추정 불가'}</td>
          {projected.regions.some(v => v.visual_angle_degrees != null) && <td>{r.visual_angle_degrees == null ? '미상' : `${fmt(r.visual_angle_degrees)}°`}</td>}
        </tr>)}
      </tbody></table></div>
    </section>}
  </details>
}
