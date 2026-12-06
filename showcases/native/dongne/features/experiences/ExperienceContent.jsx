import { experienceImageProps } from './imageVariants.js'
import ExperienceActionIcon from '../experienceUsers/ExperienceActionIcon.jsx'
import ExperienceDetailSections from './ExperienceDetailSections.jsx'
import { formatPeriod, scheduleDescription, detailScheduleSummary, scheduleStatusLabels as statusLabels } from './detailSummary.js'
import { useEffect,useRef,useState } from 'react'
import { applicationTarget } from './presentation.js'
import { trackExperienceEvent } from '../experienceAudit/client.js'
import { Link } from 'react-router-dom'
import { EXPERIENCE_SECTIONS } from './catalog.js'
import { experienceCostLabel } from './costFilters.js'
import { CONDITION_FIELDS, resolveConditionFact } from './conditionFacts.js'
import { getScheduleStatus, hasExpiredRecruitment } from './search.js'

const formatExperienceDate = value => value ? new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' }) : '미확인'
const money = value => value === null ? '미확인' : value === 0 ? '없음 (0원)' : `${value.toLocaleString('ko-KR')}원`

const extraCostSummary=cost=>Object.entries({additional:'추가',materials:'재료',reservation:'예약금',deposit:'보증금',shipping:'배송',returnShipping:'반품 배송'}).filter(([key])=>cost[key]===null||cost[key]>0).map(([key,label])=>`${label} ${cost[key]===null?'미확인':cost[key].toLocaleString('ko-KR')+'원'}`).join(' · ')||'없음 (0원)'

const conditionSummary = row => {
  const facts=Object.entries(CONDITION_FIELDS).map(([field,label])=>({label,...resolveConditionFact(row,field)}))
  return facts.filter(fact=>fact.value===true&&fact.freshness==='fresh').map(fact=>fact.label).concat(facts.some(fact=>fact.status==='conflict')?['정보 상충 · 확인 필요']:[]).join(' · ') || (facts.some(fact=>fact.status==='unknown'||fact.freshness!=='fresh')?'조건 확인 필요':'별도 의무 조건 없음')
}
const conditionText = (row,field) => {
  const fact=resolveConditionFact(row,field)
  return fact.status==='conflict'?'정보 상충':fact.status!=='known'||fact.freshness!=='fresh'?'미확인':fact.value?'있음':'없음'
}
const categoryLabel = row => EXPERIENCE_SECTIONS.find(s => s.id === row.section)?.categories[row.category] || row.category
const place = row => row.locationMode === 'online' ? '온라인' : row.locationMode === 'delivery' ? '배송 체험' : row.locations.map(l => l.region).join(' · ')
const compactFactLabels = { ...Object.fromEntries(Object.entries(CONDITION_FIELDS).map(([field, label]) => [field, label.replace(/ 필요$/, '')])), cardRequired: '카드 등록', autoRenewal: '자동결제', reviewRequired: '리뷰 의무' }
function compactFactText(fact) {
  const label = compactFactLabels[fact.field]
  if (!label) return fact.text
  if (fact.resolution === 'conflict') return `${label} 정보 상충`
  if (fact.status !== 'answered' || typeof fact.value !== 'boolean') return `${label} 확인 필요`
  return `${label} ${fact.value ? '있음' : '없음'}`
}
function CompactCardSummary({ row, facts, expired }) {
  const extraCosts = ['additional', 'materials', 'reservation', 'deposit', 'shipping', 'returnShipping']
  const price = row.cost.price === null ? '가격 미확인' : row.cost.price === 0 ? '체험비 무료' : `${row.cost.price.toLocaleString('ko-KR')}원`
  const costNote = extraCosts.some(key => row.cost[key] > 0) ? '부대비용 있음' : extraCosts.some(key => row.cost[key] == null) ? '부대비용 미확인' : ''
  const highlights = facts.slice(0, 2).map(compactFactText).join(' · ')
  const location = row.locationMode === 'offline' ? `${row.locations[0]?.region || '장소 미확인'}${row.locations.length > 1 ? ` 외 ${row.locations.length - 1}곳` : ''}` : place(row)
  return <div className="assistant-card-copy">
    <strong>{row.title}</strong>
    <p className="assistant-card-meta" title={[place(row), price, costNote].filter(Boolean).join(' · ')}>{[location, price, costNote].filter(Boolean).join(' · ')}</p>
    {expired ? <p className="assistant-card-status">모집 종료 · 신청 불가</p> : highlights && <p className="assistant-card-fact" title={facts.map(fact => fact.text).join('\n')}>{highlights}</p>}
  </div>
}
export function ExperienceCards({ rows,promotionLabel,preview=false,detailLinkState,answerCards=[],onSelect,compact=false }) {
  const root=useRef(null),seen=useRef(new Set())
  useEffect(()=>{if(preview||!root.current||!window.IntersectionObserver)return;const observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting&&!seen.current.has(entry.target.dataset.experienceId)){seen.current.add(entry.target.dataset.experienceId);trackExperienceEvent('impression',{experienceId:entry.target.dataset.experienceId})}},{threshold:0.5});root.current.querySelectorAll('[data-experience-id]').forEach(node=>observer.observe(node));return()=>observer.disconnect()},[rows,preview])
  return <div ref={root} className="experience-card-list">{rows.map(row => {
    const image = row.images.find(item => item.primary) || row.images[0]
    const facts = answerCards.find(card => card.experienceId === row.id)?.facts || []
    const expired = answerCards.length > 0 && hasExpiredRecruitment(row)
    const Card = expired ? 'article' : Link
    return <Card className={`favorite-card experience-card${compact ? ' assistant-card-compact' : ''}`} key={row.id} data-experience-id={row.isExample ? undefined : row.id} aria-label={promotionLabel?`${promotionLabel} · ${row.title}`:undefined} state={expired ? undefined : detailLinkState} onClick={expired ? undefined : () => onSelect?.(row.id)} to={expired ? undefined : `/experiences/${row.id}`}>
      {image ? <img className="favorite-thumb" {...experienceImageProps(image)} alt="" loading="lazy" /> : <div className="favorite-thumb experience-image-placeholder" aria-label="대표 이미지 미등록">체험</div>}
      {compact ? <CompactCardSummary row={row} facts={facts} expired={expired} /> : <div><strong>{promotionLabel&&`${promotionLabel} · `}{row.title}</strong><p>{EXPERIENCE_SECTIONS.find(s=>s.id===row.section)?.label} · {categoryLabel(row)} · <span className="experience-badge" data-cost={row.cost.type}>{experienceCostLabel(row)}</span></p><p>{place(row)}</p><p>체험 {row.cost.price===null?'가격 미확인':`${row.cost.price.toLocaleString('ko-KR')}원`} · 부대비용 {extraCostSummary(row.cost)} · 리뷰 의무 {conditionText(row,'reviewRequired')}</p>
        {facts.map(fact => <p className="assistant-card-fact" key={fact.field} data-status={fact.status}>{fact.text}</p>)}
        <p>{Object.entries(CONDITION_FIELDS).filter(([key]) => {const fact=resolveConditionFact(row,key);return fact.value === true && fact.freshness==='fresh' && !facts.some(f => f.field === key)}).slice(0, 3).map(([, label]) => label).join(' · ') || (answerCards.length ? '' : '주요 조건은 상세에서 확인')}</p>
        {row.schedules.map(s => <p key={s.id}><span className="experience-badge" data-status={getScheduleStatus(row, s)}>{statusLabels[getScheduleStatus(row, s)]}</span> · {s.applicationPeriod.endsAt ? `신청 마감 ${formatExperienceDate(s.applicationPeriod.endsAt)}` : s.type === 'always' ? '상시 모집' : '신청 마감 미확인'}<br />체험 {formatPeriod(s.experiencePeriod, { always: s.type === 'always' })}</p>)}
        <span>{row.sources.some(s => s.official) ? '공식 출처' : '출처 확인'} · 마지막 확인 {formatExperienceDate(row.verification.lastVerifiedAt)}</span>
      </div>}
    </Card>
  })}</div>
}
function DetailGallery({ images, title }) {
  const [selected, setSelected] = useState(0)
  const ordered = [...images].sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)))
  const image = ordered[selected] || ordered[0]
  return <div className="detail-gallery">
    {image ? <img className="detail-cover" {...experienceImageProps(image, 'original')} alt={image.alt?.trim() || title} /> : <div className="detail-cover detail-cover-empty"><span>동네클라우드</span><strong>새로운 경험을 만나요</strong></div>}
    {ordered.length > 1 && <div className="detail-thumbnails" aria-label="체험 사진">{ordered.map((item, index) => <button key={`${item.url}-${index}`} type="button" aria-label={`체험 사진 ${index + 1}`} aria-pressed={selected === index} onClick={() => setSelected(index)}><img {...experienceImageProps(item)} alt="" loading="lazy" /></button>)}</div>}
  </div>
}

export function ExperienceDetails({ experience: row,actions,onApplicationClick,promotion,preview=false,returnTo,recommendations }) {
  const [selection, setSelection] = useState(null)
  const schedule = detailScheduleSummary(row, selection?.experienceId === row.id ? selection.scheduleId : '')
  const selectedLocation = row.locations.find(location => location.id === schedule.selected?.locationId)
  const target=applicationTarget(row)
  const available = schedule.canApply
  const overallStatus = schedule.status
  const applicationClick=()=>{if(preview||row.isExample)return;if(row.application.method==='phone')trackExperienceEvent('phone_click',{experienceId:row.id});onApplicationClick?.()}
  const applicationButton = available && target.url ? <a className="primary-modal-button" aria-label={target.external?'신청하기':target.label} onClick={applicationClick} onAuxClick={event=>{if(event.button===1)applicationClick()}} href={target.url} target={target.external?'_blank':undefined} rel="noopener noreferrer">신청하기</a> : <button type="button" className="primary-modal-button" disabled title={schedule.needsSelection ? '회차를 먼저 선택해 주세요.' : available ? '등록된 신청 페이지가 없습니다.' : '현재 신청할 수 없는 체험입니다.'}>신청하기</button>
  const share = async () => {
    const url = `${window.location.origin}/experiences/${row.id}`
    try {
      if (navigator.share) await navigator.share({ title: row.title, url })
      else await navigator.clipboard.writeText(url)
      if (!preview) trackExperienceEvent('share', { experienceId: row.id })
    } catch {
      // Sharing can be cancelled; keep the detail page free of share feedback.
    }
  }
  return <section className="form-card experience-guide experience-detail">
    {(!preview || !row.isExample) && <div className="detail-top-actions">
      {!preview && <Link className="detail-back-link" to={returnTo || EXPERIENCE_SECTIONS.find(s => s.id === row.section)?.path || '/experiences'}><span aria-hidden="true">← </span>체험 목록으로</Link>}
      {!row.isExample && <button className="detail-share-button" type="button" onClick={share}>공유하기</button>}
    </div>}
    <DetailGallery key={row.id} images={row.images} title={row.title} />
    <div className="detail-heading">
      <div className="detail-badges"><span className="experience-badge" data-cost={row.cost.type}>{experienceCostLabel(row)}</span>{promotion && <span className="experience-badge" data-promotion={promotion.kind === 'sponsored' ? 'sponsored' : 'recommended'}>{promotion.kind === 'sponsored' ? '광고' : '추천'}</span>}<span className="experience-badge" data-status={overallStatus}>{statusLabels[overallStatus]}</span></div>
      <h1>{row.title}</h1>
    </div>
    {row.schedules.length > 1 && <label className="detail-schedule-picker">회차 선택
      <select aria-label="회차 선택" value={schedule.selected?.id || ''} onChange={event => setSelection({ experienceId: row.id, scheduleId: event.target.value })}>
        <option value="">회차를 선택해 주세요 (전체 {row.schedules.length}회차)</option>
        {row.schedules.map((item, index) => <option value={item.id} key={item.id}>{index + 1}회차 · {scheduleDescription(item)} · {statusLabels[getScheduleStatus(row, item)]}{item.remaining != null ? ` · 잔여 ${item.remaining}명` : ' · 잔여 인원 확인 필요'}</option>)}
      </select>
    </label>}
    <dl className="detail-highlights detail-primary-facts">
      <div><dt>체험 가격</dt><dd>{row.cost.price === 0 ? '무료' : money(row.cost.price)}</dd></div>
      <div><dt>추가 비용</dt><dd>{['additional','materials','reservation','deposit','shipping','returnShipping'].some(key=>row.cost[key]>0)?'있음':['additional','materials','reservation','deposit','shipping','returnShipping'].some(key=>row.cost[key]==null)?'확인 필요':'없음'}</dd></div>
      <div className="detail-remaining"><dt>잔여 인원{schedule.needsSelection ? ' · 전체 회차 합계' : ''}</dt><dd aria-live="polite">{schedule.remaining != null ? `${schedule.remaining}명${schedule.partialRemaining ? ' 이상 · 일부 미확인' : ''}` : '확인 필요'}</dd></div>
    </dl>
    <div className="detail-application">
      {row.isExample && <details className="experience-application-guide"><summary>신청 안내 확인</summary><p>{row.locationMode === 'online' ? `이용 기간: ${row.trialDays}일 · 카드 등록과 자동결제 없음` : `현장 접수 · ${row.durationMinutes}분 · 회차별 선착순`}</p><p>준비물: {row.preparations.join(', ')}</p><p>{row.conditions.notes}</p></details>}
      {actions ? actions(applicationButton) : <div className="detail-application-row">{applicationButton}{row.isExample && !preview && <><button className="detail-icon-action" type="button" aria-label="저장하기" disabled><ExperienceActionIcon/></button><button className="detail-icon-action" type="button" aria-label="신고하기" disabled><ExperienceActionIcon report/></button></>}</div>}
    </div>
    <dl className="detail-highlights detail-secondary-facts">
      <div><dt>일정</dt><dd aria-live="polite">{schedule.selected ? scheduleDescription(schedule.selected) : schedule.needsSelection ? `전체 ${row.schedules.length}회차 · 회차를 선택해 주세요` : '일정 확인 필요'}</dd></div>
      <div><dt>위치</dt><dd>{selectedLocation ? [selectedLocation.branchName, selectedLocation.region].filter(Boolean).join(' · ') : place(row) || '장소 확인 필요'}</dd></div>
      <div><dt>신청 조건</dt><dd>{conditionSummary(row)}</dd></div>
    </dl>
    <section className="detail-introduction"><h2>상세 설명</h2><p className="detail-summary">{row.summary}</p>{row.description.split(/\n\s*\n/).filter(text=>text.trim()).map((text,index)=><p key={index}>{text.trim()}</p>)}</section>
    <ExperienceDetailSections experience={row} />
    {!row.isExample && <>
      <p><Link rel="nofollow" to={`/provider/verification?provider=${row.provider.id}`}>이 업체의 담당자 인증 신청</Link></p>
      {!preview && recommendations}
      <details key={row.id} className="detail-source-info">
        <summary><h2>정보 출처와 확인일</h2></summary>
        <p>최초 발견: {formatExperienceDate(row.sources.map(s=>s.discoveredAt).sort()[0])}</p>
        <p>확인 방법: {({official_page:'공식 페이지',provider:'업체 확인',phone:'전화 확인',manual:'운영자 직접 확인',link_check:'링크 응답'})[row.verification.method]||'미확인'}</p>
        <p>최근 조건 변경: {formatExperienceDate(row.verification.conditionsChangedAt)} · 최근 신고: {formatExperienceDate(row.verification.lastReportedAt)}</p>
        <p>등록 일정 기준: {schedule.needsSelection?'회차 선택 필요':available?'모집 중':'마감 또는 일정 확인 필요'}</p>
        <p>정보 항목: 비용·추가 비용, 리뷰·구매 의무, 대상 조건, 일정, 신청 방법. 각 항목의 확인 결과를 위에 표시하며 미확인은 확인 완료를 의미하지 않습니다.</p>
        <p>마지막 확인: {formatExperienceDate(row.verification.lastVerifiedAt)}</p>
        {row.sources.map(source => <p key={source.id}><a href={source.url} target="_blank" rel="noopener noreferrer">{source.official ? '공식 출처 보기' : '출처 원문 보기'}</a></p>)}
      </details>
    </>}
  </section>
}
