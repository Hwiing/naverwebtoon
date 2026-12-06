import { COST_FILTERS, COST_TYPES } from './catalog.js'

export const COST_AMOUNT_FIELDS = ['price', 'additional', 'materials', 'reservation', 'deposit', 'shipping', 'returnShipping']
const eligibilityBooleans = ['reservationRequired', 'membership', 'newCustomer', 'firstVisit', 'noPreviousTrial', 'studentsOnly', 'residentsOnly']

// These are overlapping discovery facets, not mutually exclusive stored types.
// Consultation and identity-document checks do not change the free cost group.
export function freeCostFilters(row) {
  if (!COST_AMOUNT_FIELDS.every(key => row.cost[key] === 0)) return []
  const conditions = row.conditions, audience = conditions.audience || [], facets = []
  if (conditions.reservationRequired === true) facets.push('free_reservation')
  if (conditions.membership === true) facets.push('free_membership')
  if (['newCustomer', 'firstVisit', 'noPreviousTrial'].some(key => conditions[key] === true)) facets.push('free_first_visit')
  if (conditions.minAge != null || conditions.maxAge != null || conditions.studentsOnly === true) facets.push('free_age')
  if (conditions.residentsOnly === true || conditions.eligibleRegions?.length || audience.includes('resident')) facets.push('free_resident')
  if (!facets.length && conditions.autoRenewal === false && conditions.cardRequired === false
    && (row.cost.type === 'free' || eligibilityBooleans.every(key => typeof conditions[key] === 'boolean'))) facets.push('free')
  return facets
}

export function costFilterStatus(row, filter) {
  if (!filter || filter === 'all') return 'satisfied'
  if (filter === 'zero_cost' || Object.hasOwn(COST_FILTERS, filter)) {
    if (COST_AMOUNT_FIELDS.some(key => row.cost[key] > 0)) return 'violated'
    if (COST_AMOUNT_FIELDS.some(key => row.cost[key] == null)) return 'unknown'
    if (filter === 'zero_cost') return 'satisfied'
    if (freeCostFilters(row).includes(filter)) return 'satisfied'
    if (filter === 'free' && !freeCostFilters(row).length) return 'unknown'
    return 'violated'
  }
  // Preserve bookmarked/API queries using former canonical cost types.
  return row.cost.type === filter ? 'satisfied' : 'violated'
}

export function experienceCostLabel(row) {
  const facets = freeCostFilters(row)
  return facets.includes('free') ? COST_FILTERS.free : facets.length ? COST_TYPES.conditional_free : COST_TYPES[row.cost.type]
}
