import { CONDITION_LABELS } from './catalog.js'
import { costFilterStatus } from './costFilters.js'
import { conditionSources, conditionAssertions, validConditionEvidence, ASSERTION_PATTERNS } from './conditionEvidence.js'

// One registry for request predicates, stored facts, cards, and database prefilters.
const terms = { membership: '회원\\s*가입|가입|계정|로그인', reservationRequired: '예약', cardRequired: '카드\\s*(?:등록|입력)?|결제\\s*수단', autoRenewal: '자동\\s*(?:결제|청구|갱신)', reviewRequired: '리뷰\\s*작성|후기\\s*작성|리뷰|후기' }
export const CONDITION_FIELDS = { ...CONDITION_LABELS, reservationRequired: '사전 예약 필요' }
export const CONDITION_DEFINITIONS = Object.fromEntries(Object.entries(CONDITION_FIELDS).map(([field, label]) => {
  const term = `(?:${terms[field] || label.replace(/ 필요$| 의무$/, '')})`
  return [field, { label, term, ...ASSERTION_PATTERNS,
    negative: `${term}\\s*(?:은|는|이|가|을|를|도|조차|까지)?\\s*(?:불필요|필요\\s*(?:없|하지\\s*않)|없(?:음|습니다|어요|이|어도)?|하지\\s*않|되지\\s*않|안\\s*(?:함|됩))`,
    positive: `${term}\\s*(?:은|는|이|가|을|를|도|조차|까지)?\\s*(?:필수|필요(?!\\s*(?:없|하지\\s*않|여부))(?:합니다|해요|하다|함|(?=\\s|$))|있(?:습니다|음)|진행됩니다|해야|전환(?:됩니다|됨|$))${field === 'reservationRequired' ? '|회차별\\s*사전\\s*예약' : ''}`,
  }]
}))
export const legacyConditions = { no_card: ['cardRequired', false], no_auto_renewal: ['autoRenewal', false], no_membership: ['membership', false], no_reservation: ['reservationRequired', false], first_visit: ['firstVisit', true], new_customer: ['newCustomer', true] }
export function requiredPredicates(filters = {}) {
  const list=value=>{if(Array.isArray(value))return value;if(!value)return [];try{return JSON.parse(value)}catch{return String(value).split(',')}}
  const entries = [...list(filters.conditions || filters.condition).flatMap(key => legacyConditions[key] ? [{ field: legacyConditions[key][0], value: legacyConditions[key][1] }] : []), ...list(filters.requirements)]
  return [...new Map(entries.map(item => [`${item.field}:${item.value}`, item])).values()]
}
export function conditionFreshness(row, now = Date.now()) {
  const checked = Date.parse(row.verification?.lastVerifiedAt), expires = Date.parse(row.verification?.nextCheckAt)
  return !Number.isFinite(checked) || checked > now || !Number.isFinite(expires) ? 'unknown' : expires > now ? 'fresh' : 'stale'
}
export function resolveConditionFact(row, field, now = Date.now()) {
  const definition = CONDITION_DEFINITIONS[field]
  if (!definition) throw new Error(`Unknown condition field: ${field}`)
  const proofs = (row.conditionEvidence || []).filter(proof => proof.field === field && validConditionEvidence(row, proof, now))
  const details = conditionSources(row).flatMap(source => conditionAssertions(source, field, definition))
    .filter(assertion => assertion.certainty !== 'unresolved' || !proofs.some(proof => proof.path === assertion.path && proof.text === assertion.text && proof.certainty === 'confirmed'))
  if (typeof row.conditions[field] === 'boolean') details.unshift({ value: row.conditions[field], path: `conditions.${field}`, text: `${definition.label}: ${row.conditions[field] ? '해당' : '해당 없음'}`, certainty: 'confirmed' })
  for (const proof of proofs) if (!details.some(detail => detail.path === proof.path && detail.text === proof.text && detail.value === proof.value)) details.push(proof)
  const values = details.map(item => item.value), confirmed = details.filter(item => item.certainty === 'confirmed').map(item => item.value)
  const conflict = confirmed.includes(true) && confirmed.includes(false)
  const uncertain = details.some(item => item.certainty !== 'confirmed')
  // A scoped negative cannot establish that the whole experience has no condition.
  const absenceProof = proofs.some(proof => proof.value === false && proof.certainty === 'confirmed' && !proof.locationId && !proof.scheduleId)
  const value = conflict || uncertain || !values.length ? null : values[0] === false && !absenceProof ? null : values[0]
  const staleProof = (row.conditionEvidence || []).some(proof => proof.field === field && proof.value === value && Date.parse(proof.expiresAt) <= now && validConditionEvidence(row, proof, Date.parse(proof.verifiedAt)))
  const freshness = proofs.some(proof => proof.value === value && proof.certainty === 'confirmed' && !proof.locationId && !proof.scheduleId) ? 'fresh' : staleProof ? 'stale' : 'unknown'
  return { value, registeredValue: value, status: conflict ? 'conflict' : value === null ? 'unknown' : 'known', freshness, paths: [...new Set(details.map(item => item.path))], details,
    sourceUrl: proofs.find(proof => proof.value === value)?.sourceUrl || null, verifiedAt: proofs.find(proof => proof.value === value)?.verifiedAt || null }
}
export function checkRequirements(row, filters, now = Date.now()) {
  return requiredPredicates(filters).map(requirement => {
    const fact = resolveConditionFact(row, requirement.field, now)
    return { ...requirement, actual: fact.value, evidence: fact.paths, status: fact.status === 'conflict' ? 'conflict' : fact.freshness !== 'fresh' || fact.status === 'unknown' ? 'unknown' : fact.value === requirement.value ? 'satisfied' : 'violated' }
  })
}

export function checkSearchConstraints(row, filters = {}, now = Date.now()) {
  const checks = checkRequirements(row, filters, now)
  if (filters.locationMode) checks.push({ field: 'locationMode', value: filters.locationMode, actual: row.locationMode || null,
    status: row.locationMode === filters.locationMode && (filters.locationMode !== 'online' || row.online && !row.locations.length) ? 'satisfied' : row.locationMode ? 'violated' : 'unknown', evidence: ['locationMode', 'online', 'locations'] })
  if (filters.cost && filters.cost !== 'all') {
    checks.push({ field: 'cost', value: filters.cost, actual: row.cost.type,
      status: costFilterStatus(row, filters.cost), evidence: ['cost', 'conditions'] })
  }
  return checks
}
