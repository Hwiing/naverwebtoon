import { getScheduleStatus } from './schedule.js'

export const scheduleStatusLabels = { open: '신청 가능', closing_soon: '마감 임박', closed: '신청 마감', ended: '체험 종료', full: '잔여석 없음', paused: '일시 중단', upcoming: '모집 예정', needs_verification: '확인 필요', draft: '작성 중', pending_review: '검토 대기', hidden: '숨김', report_review: '신고 검토 중' }

export function detailScheduleSummary(experience, selectedId, now = Date.now()) {
  const schedules = experience.schedules
  const selected = schedules.length === 1 ? schedules[0] : schedules.find(schedule => schedule.id === selectedId)
  const scope = selected ? [selected] : schedules
  const states = scope.map(schedule => getScheduleStatus(experience, schedule, now))
  const status = ['closing_soon', 'open', 'upcoming'].find(state => states.includes(state)) || states[0] || 'needs_verification'
  const needsSelection = schedules.length > 1 && !selected
  const remaining = scope.some(schedule => schedule.remaining != null) ? scope.reduce((sum, schedule) => sum + (schedule.remaining || 0), 0) : null
  return { selected, needsSelection, status, remaining, partialRemaining: remaining != null && scope.some(schedule => schedule.remaining == null), canApply: !needsSelection && states.some(state => ['open', 'closing_soon'].includes(state)) }
}

export function scheduleDescription(schedule) {
  if (schedule.type === 'recurring' && !schedule.experiencePeriod.startsAt && !schedule.experiencePeriod.endsAt && schedule.timeDescription) {
    return [schedule.weekdays.map(day => '월화수목금토일'[day - 1]).join('·'), schedule.timeDescription].filter(Boolean).join(' · ')
  }
  return formatPeriod(schedule.experiencePeriod, { always: schedule.type === 'always' })
}

export function formatPeriod(period, { always = false } = {}) {
  const date = value => new Date(value).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' })
  if (!period.startsAt && !period.endsAt) return always ? '상시 운영 · 세부 시간은 신청처 확인' : '일정 확인 필요'
  if (!period.startsAt) return `${date(period.endsAt)}까지`
  if (!period.endsAt) return `${date(period.startsAt)}부터 · 종료일은 신청처 확인`
  return `${date(period.startsAt)} ~ ${date(period.endsAt)}`
}
export function ageDescription({ minAge, maxAge }) {
  if (minAge == null && maxAge == null) return '연령 조건은 신청처에서 확인해 주세요'
  if (minAge == null) return `${maxAge}세 이하`
  if (maxAge == null) return `${minAge}세 이상`
  return `${minAge}~${maxAge}세`
}
