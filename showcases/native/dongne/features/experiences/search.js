import { getScheduleStatus, getDateWindow } from './schedule.js'
export { getScheduleStatus, getDateWindow } from './schedule.js'
import { checkSearchConstraints } from './conditionFacts.js'
import { EXPERIENCE_SECTIONS,COST_TYPES,isPublicProgram,normalizeExperienceFilters } from './catalog.js'
export function readFilterList(value) {
  if (Array.isArray(value)) return value
  if (!value) return []
  if (String(value).startsWith('[')) { try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : [] } catch { return [] } }
  return String(value).split(',').filter(Boolean)
}
const normalizeActivity = value => String(value).normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '')
// Required activities are literal catalog constraints, not similarity scores.
export function matchesActivities(row, required, excluded) {
  const text = normalizeActivity([row.title, row.summary, ...row.included].join(' '))
  return readFilterList(required).every(value => text.includes(normalizeActivity(value)))
    && !readFilterList(excluded).some(value => text.includes(normalizeActivity(value)))
}
// Missing deadlines mean ongoing recruitment, not an expired schedule.
export function hasExpiredRecruitment(experience, now = Date.now()) {
  return experience.schedules.length > 0 && experience.schedules.every(schedule =>
    (schedule.applicationPeriod.endsAt && Date.parse(schedule.applicationPeriod.endsAt) <= now)
    || (schedule.experiencePeriod.endsAt && Date.parse(schedule.experiencePeriod.endsAt) <= now))
}

export function isMainSearchEligible(experience, now = Date.now(), { includeRefundable = false } = {}) {
  return (experience.listingKind || 'experience') === 'experience'
    && experience.publicationStatus === 'published'
    && !['review_required', 'unknown'].includes(experience.cost.type)
    && (includeRefundable || experience.cost.type !== 'refundable')
    && experience.conditions.reviewRequired === false
    && experience.conditions.socialPostRequired === false
    && experience.conditions.purchaseRequired === false
    && experience.schedules.some(s => ['open', 'closing_soon'].includes(getScheduleStatus(experience, s, now)))
}

export function prepareExperienceSearch(filters) {
  const question=String(filters.q||''),inferred={}
  if(/이번\s*주말|주말/.test(question))inferred.date='weekend'
  if(/오늘.*마감/.test(question))inferred.verified='closing_today'
  if(/아이와|어린이와|가족과/.test(question))inferred.audience='family'
  if(/카드\s*등록\s*(없는|없이|필요\s*없는)/.test(question))inferred.condition='no_card'
  filters=normalizeExperienceFilters({...inferred,...filters})
  const keywords=question.replace(/카드\s*등록\s*(없는|없이|필요\s*없는)/g,'').replace(/오늘.*마감/g,'').replace(/이번\s*주말|주말|아이와|어린이와|가족과/g,'').replace(/코딩수업/g,'코딩').split(/\s+/).filter(t=>t&&!['이번','할','수','있는','갈','곳','체험'].includes(t))
  return { filters, keywords }
}

export function filterExperiences(rows, filters, now = Date.now()) {
  const prepared = prepareExperienceSearch(filters)
  filters = prepared.filters
  const { keywords } = prepared
  return rows.filter(row => {
    if (!isMainSearchEligible(row, now, { includeRefundable: filters.cost === 'refundable' })) return false
    if(filters.provider&&row.provider.id!==filters.provider)return false
    if (filters.section && row.section !== filters.section) return false
    if (filters.categoryGroup === 'public' && !isPublicProgram(row)) return false
    if (filters.category && filters.category !== 'all' && row.category !== filters.category) return false
    if (checkSearchConstraints(row, filters, now).some(check => check.status !== 'satisfied')) return false
    if (!matchesActivities(row, filters.activities, filters.excludedActivities)) return false
    if(filters.region&&!row.locations.some(l=>`${l.region} ${l.address}`.includes(filters.region)))return false
    if(filters.discovery==='new'&&new Date(Date.parse(row.firstPublishedAt||row.createdAt)+9*3600000).toISOString().slice(0,10)!==new Date(now+9*3600000).toISOString().slice(0,10))return false
    const haystack=[row.title,row.summary,row.provider.name,COST_TYPES[row.cost.type],EXPERIENCE_SECTIONS.find(s=>s.id===row.section)?.categories[row.category],row.locationMode==='online'?'온라인':'',...row.locations.flatMap(l=>[l.address,l.region])].join(' ').toLocaleLowerCase()
    if(!keywords.every(term=>term==='무료체험'?row.cost.price===0:haystack.includes(term.toLocaleLowerCase())))return false
    if (filters.audience && filters.audience !== 'all' && !row.conditions.audience.includes(filters.audience) && !row.conditions.audience.includes('everyone')) return false
    const conditions = readFilterList(filters.conditions || filters.condition)
    const requiredConditions = { new_customer: 'newCustomer', membership: 'membership', identity_document: 'identityDocument', driving_license: 'drivingLicense', card_required: 'cardRequired', auto_renewal: 'autoRenewal' }
    if (conditions.some(condition => requiredConditions[condition] && row.conditions[requiredConditions[condition]] !== true)) return false
    if (conditions.includes('deposit') && !(row.cost.deposit > 0)) return false
    if (conditions.includes('shipping') && !(row.cost.shipping > 0)) return false
    if (conditions.includes('first_visit') && row.conditions.firstVisit !== true) return false
    if (filters.verified === 'official' && !row.sources.some(s => s.official)) return false
    if (filters.verified === 'today' && Date.parse(row.verification.lastVerifiedAt) < getDateWindow('today', null, now)[0]) return false
    if (filters.verified === 'three_days' && now - Date.parse(row.verification.lastVerifiedAt) > 3 * 86400000) return false
    if (filters.method && filters.method !== 'all' && row.application.method !== filters.method) return false
    return row.schedules.some(schedule => {
      if (!['open', 'closing_soon'].includes(getScheduleStatus(row, schedule, now))) return false
      if(filters.verified==='closing_today'&&(!schedule.applicationPeriod.endsAt||new Date(Date.parse(schedule.applicationPeriod.endsAt)+9*3600000).toISOString().slice(0,10)!==new Date(now+9*3600000).toISOString().slice(0,10)))return false
      if (filters.verified === 'closing_soon' && getScheduleStatus(row, schedule, now) !== 'closing_soon') return false
      if (filters.verified === 'has_seats' && !(schedule.remaining > 0)) return false
      if (filters.selection && filters.selection !== 'all' && schedule.selection !== filters.selection) return false
      if (filters.date === 'always' && schedule.type !== 'always') return false
      const window = getDateWindow(filters.date, filters.on, now)
      if (window) {
        const [start, end] = window
        if (schedule.experiencePeriod.startsAt && Date.parse(schedule.experiencePeriod.startsAt) >= end) return false
        if (schedule.experiencePeriod.endsAt && Date.parse(schedule.experiencePeriod.endsAt) <= start) return false
        if (schedule.type === 'recurring') {
          let hasDay = false
          for (let day = start; day < end; day += 86400000) {
            if (schedule.weekdays.includes(new Date(day + 9 * 3600000).getUTCDay() || 7) && (!schedule.experiencePeriod.startsAt || Date.parse(schedule.experiencePeriod.startsAt) < day + 86400000) && (!schedule.experiencePeriod.endsAt || Date.parse(schedule.experiencePeriod.endsAt) > day)) hasDay = true
          }
          if (!hasDay) return false
        }
      }
      return true
    })
  })
}
