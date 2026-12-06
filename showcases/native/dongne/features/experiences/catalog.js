// Stable identifiers shared by forms, search, and the experience API contract.
export const EXPERIENCE_SECTIONS = [
  { id: 'nearby', label: '주변 체험', path: '/nearby', map: true, categories: { learning: '배우기', fitness: '운동', space: '공간', wellness: '건강·웰니스', family_pets: '가족·반려', beauty: '뷰티', life: '생활서비스', culture: '문화·공예', nature: '자연·환경', history: '박물관·역사', family: '가족·어린이', youth: '청년·취업', digital: '디지털·AI', sports: '공공 체육', festival: '지역축제' } },
]
// The retained subcategories preserve public-program discovery and check cadence.
export const PUBLIC_PROGRAM_CATEGORIES = ['culture', 'nature', 'history', 'family', 'youth', 'digital', 'sports', 'festival']
export function isPublicProgram(experience) {
  return experience.section === 'nearby' && PUBLIC_PROGRAM_CATEGORIES.includes(experience.category)
}
export function normalizeExperienceFilters(filters = {}) {
  return filters.section === 'public_programs' ? { ...filters, section: 'nearby', categoryGroup: 'public' } : { ...filters }
}
export const COST_TYPES = { free: '완전 무료', new_customer_free: '신규 고객 무료', conditional_free: '조건부 무료', free_with_costs: '무료지만 부대비용 있음', trial_price: '첫 방문 체험가', refundable: '결제 후 환불형', review_required: '리뷰 의무 체험단', unknown: '가격 미확인' }
// Discovery choices are independent of the canonical cost type used by editors.
export const COST_FILTERS = {
  free: '완전 무료',
  free_reservation: '무료(사전 예약 필요)',
  free_membership: '무료(회원가입 필요)',
  free_first_visit: '무료(신규·첫 방문)',
  free_age: '무료(연령 제한)',
  free_resident: '무료(지역 주민만)',
}
export const CONDITION_LABELS = { newCustomer: '신규 고객만', firstVisit: '첫 방문만', noPreviousTrial: '기존 체험 이력자 제외', membership: '회원가입 필요', marketingConsent: '마케팅 수신 동의 필요', cardRequired: '카드 등록 필요', autoRenewal: '자동결제 전환', identityDocument: '신분증 필요', drivingLicense: '운전면허 필요', residentsOnly: '지역 주민만', studentsOnly: '학생만', salesConsultation: '구매 상담 포함', purchaseRequired: '추가 구매 필요', reviewRequired: '공개 리뷰 의무', socialPostRequired: 'SNS 게시 의무' }
