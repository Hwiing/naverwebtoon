import { applicationAttributionUrl } from './applicationAttribution.js'
import { EXPERIENCE_SECTIONS } from './catalog.js'
import { experienceCostLabel } from './costFilters.js'
import { getScheduleStatus } from './search.js'
export function markerPresentation(row,place,now=Date.now()){
 const schedules=row.schedules.filter(s=>!s.locationId||s.locationId===place.id),states=schedules.map(s=>getScheduleStatus(row,s,now))
 if(!states.some(s=>['open','closing_soon','needs_verification'].includes(s)))return null
 if(!states.some(s=>['open','closing_soon'].includes(s)))return {tone:'unverified',label:'확인 필요'}
 const activeSchedules=schedules.filter((_,i)=>['open','closing_soon'].includes(states[i]))
 const deadlines=activeSchedules.map(s=>Date.parse(s.applicationPeriod.endsAt)).filter(t=>Number.isFinite(t)&&t>now),end=deadlines.length?Math.min(...deadlines):null
 const sameDay=end&&new Date(end+9*3600000).toISOString().slice(0,10)===new Date(now+9*3600000).toISOString().slice(0,10)
 const cost=row.cost.price===0?(row.trialDays?`${row.trialDays}일 무료`:'무료'):row.cost.price===null?'가격 미확인':`체험 ${row.cost.price.toLocaleString('ko-KR')}원`
 const suffix=sameDay?'오늘 마감':end&&end-now<=3*86400000?`D-${Math.ceil((end-now)/86400000)}`:activeSchedules.some(s=>s.selection==='first_come')?'선착순':activeSchedules.every(s=>s.type==='always')?'상시 체험':''
 return {tone:states.includes('closing_soon')?'closing':row.cost.type==='free'?'free':row.cost.type==='trial_price'?'trial':'conditional',label:`${cost}${suffix?` · ${suffix}`:''}`}
}
export function applicationTarget(row){
 if(row.application.url)return {url:applicationAttributionUrl(row.application.url),label:row.application.method==='naver'?'예약하기':'공식 페이지에서 신청',external:true}
 const info=row.application.instructions||''
 if(row.application.method==='phone'){const phone=info.match(/(?:\+82[- ]?)?0?\d{1,3}[- )]?\d{3,4}[- ]?\d{4}/)?.[0];return {url:phone?`tel:${phone.replace(/[^\d+]/g,'')}`:null,label:'전화로 신청',external:false}}
 if(row.application.method==='email'){const email=info.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0];return {url:email?`mailto:${email}`:null,label:'이메일로 신청',external:false}}
 return {url:null,label:row.application.method==='onsite'?'현장 방문':'신청 안내 확인',external:false}
}

export function markerAccessibleName(row) {
 const category=EXPERIENCE_SECTIONS.find(section=>section.id===row.section)?.categories[row.category]||'체험'
 const extra=['additional','materials','reservation','deposit','shipping','returnShipping'].some(key=>row.cost[key]>0)
 const cost=row.cost.price==null?'가격 미확인':row.cost.price>0?`${row.cost.price.toLocaleString('ko-KR')}원`:extra?'체험비 무료 (부대비용 있음)':experienceCostLabel(row)||'무료 조건 확인 필요'
 return `${row.title?.trim()||'제목 미확인 체험'} · ${category} · ${cost}`
}
