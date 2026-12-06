import { CONDITION_FIELDS, resolveConditionFact } from './conditionFacts.js'
import { ageDescription, formatPeriod } from './detailSummary.js'

const money = value => value == null ? '확인 필요' : `${value.toLocaleString('ko-KR')}원`
const count = value => value == null ? '확인 필요' : `${value}명`
const audienceLabels = { everyone: '누구나', adult: '성인', child: '어린이', family: '가족', youth: '청년', student: '학생', resident: '지역 주민', pets: '반려동물 동반' }
function Facts({ label, rows }) {
  if (!rows.length) return null
  return <table className="detail-facts-table" aria-label={label}><tbody>{rows.map(([name, value]) => <tr key={name}><th scope="row">{name}</th><td>{value}</td></tr>)}</tbody></table>
}
function Items({ values }) {
  return values.length ? <ul className="detail-item-list">{values.map((value, index) => <li key={index}>{value}</li>)}</ul> : '별도 안내 없음'
}
function Period({ period, always }) {
  if (!period.startsAt || !period.endsAt) return formatPeriod(period, { always })
  const date = value => new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' })
  return <span className="detail-period"><span>시작 <time dateTime={period.startsAt}>{date(period.startsAt)}</time></span><span>종료 <time dateTime={period.endsAt}>{date(period.endsAt)}</time></span></span>
}
function Conditions({ entries }) {
  return <ul className="detail-condition-list">{entries.map(([key, label]) => <li key={key} data-condition="required">
    <span className="condition-icon" aria-hidden="true">✓</span><span>{label}</span><strong>해당</strong>
  </li>)}</ul>
}
export default function ExperienceDetailSections({ experience: row }) {
  const conditionFacts = Object.fromEntries(Object.keys(CONDITION_FIELDS).map(field => [field, resolveConditionFact(row, field)]))
  const relevant = Object.entries(CONDITION_FIELDS).filter(([key]) => conditionFacts[key].status === 'known' && conditionFacts[key].freshness === 'fresh' && conditionFacts[key].value === true)
  const allConditionsAbsent = Object.values(conditionFacts).every(fact => fact.status === 'known' && fact.freshness === 'fresh' && fact.value === false)
  const costs = [
    ...(row.cost.regularPrice != null ? [['정상 가격', row.cost.regularPrice]] : []), ['체험 가격', row.cost.price],
    ...Object.entries({ additional: '추가 비용', materials: '재료비', reservation: '예약금', deposit: '보증금', shipping: '배송비', returnShipping: '반품 배송비' }).map(([key, label]) => [label, row.cost[key]]),
  ]
  const applicableCosts = costs.filter(([label, value]) => label === '체험 가격' || value > 0 || value == null)
  const costRows = entries => entries.map(([label, value]) => [label, money(value)])
  return <>
    <section className="detail-facts-section"><h2>비용</h2>
      <Facts label="비용 안내" rows={costRows(applicableCosts)} />
      {row.cost.notes && <p className="detail-notes">{row.cost.notes}</p>}
      <Facts label="체험 구성" rows={[
        ...(row.durationMinutes ? [['체험 시간', `${row.durationMinutes}분`]] : []), ...(row.trialDays ? [['체험 기간', `${row.trialDays}일`]] : []), ...(row.sessions != null ? [['제공 횟수', `${row.sessions}회`]] : []),
        ...(row.included.length ? [['포함', <Items values={row.included} />]] : []), ...(row.excluded.length ? [['불포함', <Items values={row.excluded} />]] : []), ...(row.preparations.length ? [['준비물', <Items values={row.preparations} />]] : []),
      ]} />
    </section>
    <section className="detail-facts-section"><h2>이용 조건</h2>
      <Facts label="참여 대상" rows={[
        ...(row.conditions.audience.length ? [['대상', row.conditions.audience.map(value => audienceLabels[value] || value).join(', ')]] : []), ...(row.conditions.minAge != null || row.conditions.maxAge != null ? [['연령', ageDescription(row.conditions)]] : []), ...(row.conditions.eligibleRegions.length ? [['대상 지역', row.conditions.eligibleRegions.join(', ')]] : []),
      ]} />
      {relevant.length > 0 && <Conditions entries={relevant} />}
      {allConditionsAbsent && <p>별도 의무 조건이 없습니다.</p>}
      {row.conditions.notes && <p className="detail-notes">{row.conditions.notes}</p>}
    </section>
    <section className="detail-facts-section">
      {row.schedules.map((schedule, index) => <article className="detail-schedule" key={schedule.id}><h3>{row.schedules.length > 1 ? `${index + 1}회차` : '일정'}</h3>
        <Facts label={`일정 ${index + 1} 안내`} rows={[
          ['신청 기간', <Period period={schedule.applicationPeriod} always={schedule.type === 'always'} />], ['체험 일정', <Period period={schedule.experiencePeriod} always={schedule.type === 'always'} />],
          ['선정 방식', ({ instant: '누구나 바로 신청', first_come: '선착순', lottery: '추첨', approval: '업체 승인', screening: '대상자 심사', unknown: '확인 필요' })[schedule.selection]],
          ...(schedule.capacity != null ? [['모집 인원', count(schedule.capacity)]] : []), ...(schedule.remaining != null ? [['잔여 인원', count(schedule.remaining)]] : []),
          ...(schedule.type === 'recurring' ? [['반복 요일', schedule.weekdays.map(day => '월화수목금토일'[day - 1]).join(' · ') || '확인 필요']] : []),
          ...(schedule.timeDescription ? [['이용 시간', schedule.timeDescription]] : []), ...(schedule.mayCloseEarly != null ? [['조기 마감', schedule.mayCloseEarly ? '가능' : '없음']] : []),
        ]} />
      </article>)}
      {row.locations.map((place, index) => <article className="detail-location" key={place.id}><h3>{place.branchName || `장소 ${index + 1}`}</h3><Facts label={`장소 ${index + 1} 안내`} rows={[
        ['주소', [place.address, place.addressDetail].filter(Boolean).join(' ') || '확인 필요'], ...(place.parking != null ? [['주차', place.parking ? '가능' : '불가']] : []), ...(place.directions ? [['찾아오는 길', place.directions]] : []),
      ]} /></article>)}
      {row.online && <Facts label="온라인 이용 안내" rows={[
        ['플랫폼', row.online.platform], ['지원 기기', row.online.devices.join(', ') || '확인 필요'], ['이용 안내', row.online.instructions || '별도 안내 없음'],
      ]} />}
      {row.shipping && <Facts label="배송 안내" rows={[
        ['배송 지역', row.shipping.regions.join(', ') || '확인 필요'], ['반품', row.shipping.returnRequired == null ? '확인 필요' : row.shipping.returnRequired ? '필요' : '불필요'], ['파손 책임', row.shipping.damageResponsibility || '확인 필요'],
      ]} />}
    </section>
  </>
}
