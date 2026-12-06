// 백엔드(backend-spring, /api/v1) 연결 계층.
// 기준: backend-spring/docs/current-api-spec.md (sprint1, BE-05 #13 머지 후)
// - 백엔드 JSON은 snake_case, 프론트 타입은 camelCase → 여기서만 바꾼다.
// - 제목·요청자·재검토 부모·자가검토·담당자 요청은 서버에 저장한다 (BE-05).
// - 서버에 아직 자리가 없는 것만 이 브라우저에 보관한다(localMeta): 이미지 미리보기·형식·상품 조건(BE-06 #15 전), 대화(BE-07 #15 전).
import { expireSession, getToken } from './auth'
import type {
  AiRun,
  AiRunStatus,
  Verdict4,
  LegalCase,
  ProductTerms,
  Exposure,
  Review,
  ReviewInput,
  ReviewStatus,
  ReviewSummary,
  Escalation,
  AdFormat,
} from './types'

import type { GeometryEvidence, PlacementAssessment, PlacementRequest } from './readabilityTypes'
import { TITLE_MAX, displayReviewTitle } from './reviewPresentation'
import type { TextStructure } from './textStructure'

const BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api/v1'

// ---------- 백엔드 DTO (응답 그대로) ----------
type BeReviewStatus = 'AWAITING_AGENT' | 'AWAITING_OCR' | 'RUNNING' | 'AWAITING_ACTION' | 'COMPLETED' | 'FAILED' | 'INTERRUPTED'
interface BeReviewCreateRequest {
  ad_text: string | null
  image_ids?: string[]
  material_file_ids?: string[] // POST /review-materials 로 올린 참고 자료(PDF·PPTX·XLSX·DOCX·TXT·CSV)
  product_service?: string | null
  context?: string | null
  materials?: string | null
  follow_up_answers?: Record<string, string>
  review_date?: string | null
  allow_partial_evidence?: boolean | null
  title?: string | null // 최대 100자

  requester?: string | null // 최대 80자, 표시용 이름 (인증 전)

  parent_review_id?: string | null // 수정 후 재검토의 이전 검토

}
interface BeSelfCheck {
  by: string
  at: string
}
interface BeEscalation {
  by: string
  at: string
  note: string | null
}
interface BeReviewCreated {
  review_id: string
  status: BeReviewStatus
  thread_id: string
  agent_configured: boolean
  ai_run_id: string | null
  ai_status: string | null
}
interface BeImage {
  image_id: string
  original_filename: string
  content_type: string
  width: number
  height: number
  ocr_text: string | null
  ocr_regions: { text: string; x: number; y: number; w: number; h: number }[]
}
export interface OcrEvidence {
  text_structure?: TextStructure
  status: 'NOT_AVAILABLE' | 'COMPLETED' | 'PARTIAL'
  run_id: string; revision: number; text: string; corrected_text: string | null
  requires_reanalysis: boolean; geometry_available: boolean; width: number; height: number
  provider: string; model_version: string; unreadable: string[]; warnings: string[]
  regions: { region_id: string; text: string | null; status: string; polygon: [number, number][];
    box_height_px: number; confidence: number | null }[]
  corrections: { revision: number; text: string; created_at: string }[]
}
interface BeChatMessage {
  who: 'me' | 'ai'
  text: string
  at: string
  status: string
  attachments: { filename: string }[]
}
interface BeReviewDetail {
  ocr_correction_pending?: boolean
  /** 카드별 사람 작업. answers[질문키] = 보낸 답과 처리 상태(queued·dispatching·accepted·processed·rejected·unknown) */
  card_work?: { card_id: string; answers?: Record<string, { answer?: string; state?: string; error_detail?: string | null; operation_id?: string }> }[]
  images?: BeImage[]
  review_id: string
  input_snapshot: {
    ad_text: string | null
    product_service: string | null
    context: string
    materials: string
    follow_up_answers: Record<string, string>
    review_date: string
    allow_partial_evidence: boolean
  }
  status: BeReviewStatus
  langgraph_thread_id: string
  created_at: string
  updated_at: string
  error: string | null
  findings: unknown[] // 지금은 항상 [] — AI 결과는 ai.result에서 읽는다

  report_available: boolean
  ai_run_id: string | null
  ai_status: string | null
  ai:
    | (Omit<AiRun, 'status'> & {
        status: string
        integration_error?: boolean
        created_at?: number
        started_at?: number
        finished_at?: number
      })
    | null
  ai_started_at: string | null
  ai_finished_at: string | null
  title: string | null
  requester: string | null
  parent_review_id: string | null
  self_check: BeSelfCheck | null
  escalation: BeEscalation | null
}
type BeSufficiency = 'insufficient' | 'needs_verification' | 'supported_in_supplied_scope'
interface BeReviewListItem {
  image_count?: number
  review_id: string
  status: BeReviewStatus
  created_at: string
  updated_at: string
  error: string | null
  title: string | null
  requester: string | null
  ad_text_preview: string | null
  ai_status: string | null
  weakest_sufficiency: BeSufficiency | null
  self_check: BeSelfCheck | null
  thumbnail_url?: string | null // 첫 이미지 원본 주소(/api/v1/... 인증 필요). 이미지가 없으면 null
  question_count?: number | null // 남은 AI 질문 수. AI 결과가 없으면 null
}
interface BeReviewList {
  total: number
  items: BeReviewListItem[]
  offset: number
  limit: number
}

/** GET /reviews 필터. 모두 AND. status는 여러 개, from·to는 서울 기준 생성일(포함) */
interface BeReviewQuery {
  requester?: string
  status?: BeReviewStatus[]
  from?: string
  to?: string
  q?: string
  escalated?: boolean
  offset?: number
  limit?: number
}
interface BeCaseSearchRequest {
  query?: string | null
  case_number?: string | null
  authority?: string | null
  source_kind?: string | null
  date_from?: string | null
  date_to?: string | null
  citation_eligible_only?: boolean | null
  issue?: string | null
  verification_status?: string | null
  limit?: number
  offset?: number
}
interface BeCaseItem {
  case_id: string
  case_number: string | null
  case_name: string
  authority: string | null
  decision_date: string | null
  structure_status: string
  citation_eligible: boolean
  source_kinds: string | null
}
interface BeCaseDetail {
  case_id: string
  case_number: string | null
  case_name: string
  authority: string | null
  decision_date: string | null
  industry: string | null
  summary: string | null
  structure_status: string
  sources: {
    source_document_id: string
    source_kind: string
    title: string
    source_url: string | null
    validation_status: string
    citation_eligible: boolean
  }[]
  issues: {
    issue_id: string
    ad_expression: string | null
    violation_type: string | null
    issue_text: string | null
    key_facts: string | null
    consumer_impression: string | null
    reasoning: string | null
    outcome: string | null
    legal_basis: string | null
    search_summary: string | null
    structure_status: string
  }[]
  source_segments: {
    segment_id: string
    text_content: string
    locator_label: string | null
    locator_verified: boolean
    source_url: string | null
  }[]
}

// ---------- HTTP ----------
/** 오류 형식 두 가지: 검토 API {detail: string | string[]}, 사례 API(Spring 기본) {timestamp,status,error,path} */
function beErrorMessage(status: number, body: unknown): string {
  const b = body as { detail?: string | string[]; error?: string } | null
  if (Array.isArray(b?.detail)) return b.detail.map(fieldMessage).join('\n')
  if (b?.detail && DETAIL[b.detail]) return DETAIL[b.detail]
  // 목록에 없는 코드(영문 snake_case)는 그대로 보여 주지 않고 상태 번호로 안내한다. 사람이 읽을 문장이면 그대로
  if (b?.detail && !/^[a-z0-9_]+$/.test(b.detail)) return b.detail
  if (status === 400) return '요청 형식이 맞지 않아요. 화면을 새로 고친 뒤 다시 시도해 주세요.'
  if (status === 403) return '요청을 처리하지 못했어요. 권한이 없거나 서버 설정 문제일 수 있어요. 계속되면 담당자에게 알려 주세요.'
  if (status === 404) return '찾을 수 없습니다.'
  if (status === 422) return '입력값을 확인해 주세요.'
  if (status === 409) return '지금은 처리할 수 없는 상태예요. 화면을 새로 고쳐 주세요.'
  if (status === 413) return '파일이 너무 커요. 파일당 10MB, 한 번에 올리는 전체 용량을 확인해 주세요.'
  if (status === 429) return '요청이 많아 잠시 막혔어요. 잠시 뒤 다시 시도해 주세요.'
  if (status >= 500) return '서버에 문제가 있어요. 잠시 뒤 다시 시도해 주세요.'
  return b?.error && !/^[a-z0-9_]+$/.test(b.error) ? b.error : `요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요. (${status})`
}

// 백엔드 오류 코드 → 화면 문구
const DETAIL: Record<string, string> = {
  image_storage_not_configured: '이미지 저장소가 설정되지 않아 이미지를 올릴 수 없어요. 문구를 붙여 넣어 검토해 주세요.',
  geometry_not_configured: '자동 위치 점검이 설정되지 않았습니다. 이미지에서 영역을 직접 지정할 수 있습니다.',
  geometry_detection_failed: '문구 위치를 찾지 못했습니다. 영역을 직접 지정해 주세요.',
  invalid_placement_conditions: '표시 크기와 범위·정렬·광고 영역 입력을 확인해 주세요.',
  stale_placement_revision: '다른 사용처 수정본이 저장됐습니다. 다시 불러온 뒤 계산해 주세요.',
  ocr_result_required: '문구 추출이 끝난 뒤 사용할 수 있습니다.',
  stale_ocr_revision: '다른 수정본이 저장됐습니다. 다시 불러온 뒤 수정해 주세요.',
  ocr_correction_requires_reanalysis: 'OCR 수정본으로 새 검토를 진행한 뒤 완료해 주세요.',
  ocr_analysis_in_progress: '분석 중이거나 이미 완료 처리한 검토는 문구를 수정할 수 없습니다.',
  final_ai_opinion_required: 'AI 검토 의견이 나온 뒤에 완료할 수 있어요.',
  failed_review_required: '분석에 실패한 검토만 담당자에게 요청할 수 있어요.',
  final_ai_result_required_for_chat: 'AI 분석이 끝난 뒤에 물어볼 수 있어요.',
  chat_closed_after_self_check: '자가검토를 완료한 검토라 대화가 닫혔어요.',
  // 이미지 업로드·저장 (2026-12-04, 백엔드 코드와 맞춤)
  image_exceeds_10_mb: '이미지는 한 장에 10MB까지 올릴 수 있어요. 용량을 줄여 다시 올려 주세요.',
  at_most_10_images_per_upload: '이미지는 한 번에 10장까지 올릴 수 있어요.',
  image_metadata_save_failed: '이미지를 저장하지 못했어요. 잠시 뒤 다시 올려 주세요.',
  image_original_read_failed: '올린 이미지를 다시 읽지 못했어요. 원본 파일을 다시 올려 주세요.',
  image_storage_checksum_mismatch: '이미지가 올바르게 저장되지 않았어요. 원본 파일을 다시 올려 주세요.',
  // 이미지 문구 읽기(OCR)·글자 크기 점검
  invalid_ocr_result: '이미지에서 문구를 제대로 읽지 못했어요. 선명한 원본으로 다시 올려 주세요.',
  invalid_ocr_provider: '이미지 문구 읽기 설정에 문제가 있어요. 담당자에게 알려 주세요.',
  invalid_ocr_correction: '고친 문구를 저장하지 못했어요. 내용을 확인한 뒤 다시 저장해 주세요.',
  invalid_ocr_region: '선택한 문구 위치가 올바르지 않아요. 다시 선택해 주세요.',
  ocr_revision_conflict: '다른 곳에서 문구가 먼저 수정됐어요. 화면을 새로 고친 뒤 다시 수정해 주세요.',
  ocr_request_already_claimed: '이미지 문구를 이미 읽고 있어요. 잠시 뒤 확인해 주세요.',
  ocr_run_not_running: '이미지 문구 읽기가 이미 끝났어요. 화면을 새로 고쳐 주세요.',
  geometry_analysis_failed: '이미지 속 문구 위치를 분석하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
  readability_analysis_failed: '글자 크기 점검을 하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
  readability_revision_conflict: '글자 크기 정보가 먼저 바뀌었어요. 화면을 새로 고친 뒤 다시 시도해 주세요.',
  invalid_readability_request: '글자 크기 점검 요청이 올바르지 않아요. 화면을 새로 고친 뒤 다시 시도해 주세요.',
  // 대화·답변·카드
  ai_turn_failed: 'AI가 답하지 못했어요. 잠시 뒤 다시 보내 주세요.',
  answer_attachments_gateway_unavailable: '첨부한 근거 자료를 지금 보낼 수 없어요. 잠시 뒤 다시 시도해 주세요.',
  only_open_card_can_be_marked_action_completed: '이미 처리했거나 넘긴 쟁점이에요. 화면을 새로 고쳐 주세요.',
  query_or_issue_required: '찾을 내용이나 쟁점을 골라 주세요.',
  // 사용량 예약 (BE #111·#113)
  usage_reservation_key_conflict: '같은 요청을 처리하고 있어요. 잠시 뒤 목록에서 확인해 주세요.',
  usage_reservation_refunded: '이전 요청이 취소돼 사용량을 돌려드렸어요. 다시 요청해 주세요.',
  // 하루 사용량 제한 (BE #111·#113, 429)
  daily_usage_limit_exceeded: '오늘 쓸 수 있는 횟수를 다 썼어요. 자정(한국 시간)이 지나면 다시 쓸 수 있어요.',
  // 중복 요청 방지(Idempotency-Key)
  valid_idempotency_key_required: '요청 형식이 맞지 않아요. 화면을 새로 고친 뒤 다시 시도해 주세요.',
  idempotency_request_pending_or_uncertain: '같은 요청을 처리하고 있어요. 잠시 뒤 목록에서 확인해 주세요.',
  idempotency_key_body_mismatch: '앞서 보낸 요청과 내용이 달라요. 화면을 새로 고친 뒤 다시 보내 주세요.',
  idempotency_key_payload_conflict: '앞서 보낸 요청과 내용이 달라요. 화면을 새로 고친 뒤 다시 보내 주세요.',
  idempotency_key_reused_with_different_message: '앞서 보낸 메시지와 내용이 달라요. 다시 입력해 주세요.',
  idempotency_claim_missing: '요청 기록을 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
  // 검토·답변
  review_not_found: '검토를 찾을 수 없어요. 지워졌거나 주소가 바뀌었어요.',
  review_is_not_awaiting_answers: '지금은 답변을 받지 않는 상태예요. 화면을 새로 고쳐 주세요.',
  question_answer_pending: '앞서 보낸 답변을 반영하고 있어요. 잠시 뒤 다시 확인해 주세요.',
  pending_questions_unavailable: '답변할 질문을 확인하지 못했어요. 화면을 새로 고쳐 주세요.',
  review_is_not_editable: '지금은 바꿀 수 없는 검토예요.',
  title_required: '제목을 입력해 주세요.',
  title_too_long: '제목은 40자까지 쓸 수 있어요.',
  card_not_found: '쟁점을 찾지 못했어요. 화면을 새로 고쳐 주세요.',
  // 이미지
  only_valid_jpeg_or_png_allowed: 'PNG·JPG 이미지만 올릴 수 있어요.',
  invalid_or_corrupt_image: '이미지를 읽지 못했어요. 파일이 손상됐는지 확인해 주세요.',
  image_read_failed: '이미지를 읽지 못했어요. 다른 파일로 다시 시도해 주세요.',
  empty_image_file: '빈 파일은 올릴 수 없어요.',
  image_files_required: '이미지를 선택해 주세요.',
  image_dimensions_exceeded: '이미지 크기가 너무 커요. 해상도를 줄여 다시 올려 주세요.',
  image_not_found: '이미지를 찾지 못했어요.',
  image_id_not_found: '올린 이미지를 찾지 못했어요. 이미지를 다시 첨부해 주세요.',
  invalid_image_ids: '올린 이미지를 찾지 못했어요. 이미지를 다시 첨부해 주세요.',
  image_already_attached: '이미 다른 검토에 쓴 이미지예요. 이미지를 다시 첨부해 주세요.',
  image_upload_not_complete: '이미지 업로드가 끝나지 않았어요. 잠시 뒤 다시 시도해 주세요.',
  image_storage_upload_failed: '이미지를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
  image_original_missing: '원본 이미지를 찾지 못했어요.',
  ocr_service_failed: '이미지 속 문구를 읽지 못했어요. 잠시 뒤 다시 시도해 주세요.',
  // 자료·대화 첨부
  invalid_material_file_ids: '첨부 자료를 찾지 못했어요. 자료를 다시 첨부해 주세요.',
  material_not_found_or_expired: '첨부 자료가 없거나 보관 기간이 지났어요.',
  attachment_not_available_for_review_message: '이 대화에 쓸 수 없는 첨부 파일이에요.',
  chat_attachment_storage_failed: '첨부 파일을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.',
  chat_ai_unavailable: 'AI 대화를 지금 쓸 수 없어요. 잠시 뒤 다시 시도해 주세요.',
  chat_ai_failed: 'AI가 답하지 못했어요. 다시 보내 주세요.',
  // 선례
  case_not_found: '사례를 찾을 수 없어요.',
  invalid_pagination: '목록 범위가 맞지 않아요. 화면을 새로 고쳐 주세요.',
}

// "adText: ad_text is required" → 화면용 문구
const fieldMessage = (m: string) => (/adText|ad_text/.test(m) ? '광고 문구를 입력해 주세요.' : m)

async function http<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new Error('서버에 연결하지 못했어요. 네트워크나 백엔드 실행 상태를 확인해 주세요.')
  }
  const body = await res.json().catch(() => null)
  if (res.status === 401) { expireSession(); throw new Error('로그인이 만료됐어요. 다시 로그인해 주세요.') }
  if (!res.ok) throw Object.assign(new Error(beErrorMessage(res.status, body)), { status: res.status })
  return body as T
}

// 서버에 없는 표시 정보만 저장한다. 검토 결과와 처리 이력은 서버 값을 쓴다.
// ---------- 백엔드에 없는 화면 정보: 이 브라우저에 보관 ----------
/** 서버에 자리가 없는 것만. 제목·요청자·부모·자가검토·요청은 서버 값을 쓴다 (예전 브라우저 기록은 서버 값이 없을 때만 대체) */
interface LocalMeta {
  requesterDept?: string
  format?: AdFormat
  industry?: string
  productTerms?: ProductTerms
  exposure?: Exposure
}
const META_KEY = 'adchecky.reviewMeta'
const readMeta = (): Record<string, LocalMeta> => {
  try {
    return JSON.parse(localStorage.getItem(META_KEY) ?? '{}')
  } catch {
    return {}
  }
}
export function setMeta(id: string, patch: Partial<LocalMeta>) {
  if (Object.values(patch).every((v) => v === undefined)) return
  const all = readMeta()
  all[id] = { ...all[id], ...patch }
  localStorage.setItem(META_KEY, JSON.stringify(all))
}

// ---------- 변환 ----------
/** 백엔드 상태 → 화면 상태. AWAITING_AGENT = 대기, INTERRUPTED = 실패로 본다.
 *  AWAITING_ACTION(Sprint 2 V26) = AI 결과는 나왔고 사용자 할 일(질문 답변·남은 카드)이 있는 상태 → 결과 화면을 보여 주는 COMPLETED로 두고,
 *  채팅·자가검토처럼 백엔드가 COMPLETED에서만 받는 동작은 awaitingAction으로 막는다 */
export const fromBeStatus = (s: BeReviewStatus | string): ReviewStatus =>
  s === 'RUNNING' || s === 'COMPLETED' || s === 'FAILED' ? s : s === 'AWAITING_ACTION' ? 'COMPLETED' : s === 'INTERRUPTED' ? 'FAILED' : 'PENDING' // AWAITING_AGENT·AWAITING_OCR(이미지 문구 읽기 대기)·모르는 값은 '대기'로 둔다


/** 상품 조건·노출 맥락 → materials 문자열 (백엔드 최대 15,000자) */
function toMaterials(input: Pick<ReviewInput, 'productTerms' | 'exposure'>): string | null {
  const t = input.productTerms,
    e = input.exposure
  const lines = [
    t?.allowance && `제공량·혜택: ${t.allowance}`,
    t?.price && `가격: ${t.price}`,
    t?.restrictions && `제한 사항: ${t.restrictions}`,
    e?.channel && `노출 매체: ${e.channel}`,
    e?.audience && `대상 고객: ${e.audience}`,
    e?.notice && `함께 표시되는 안내: ${e.notice}`,
  ].filter(Boolean)
  return lines.length ? lines.join('\n') : null
}

export function toBeCreate(
  input: ReviewInput,
  requester: string,
  parentReviewId?: string,
): BeReviewCreateRequest {
  return {
    ad_text: input.adText.trim() || null,
    // 상품 조건·노출 맥락 + 입력창의 '배경:' 줄
    materials: [toMaterials(input), input.background?.trim()].filter(Boolean).join('\n') || null,
    title: input.title.trim().slice(0, TITLE_MAX) || null, // 제목 최대 40자 (백엔드 한도 100자)
    requester: requester.trim().slice(0, 80) || null,
    ...(parentReviewId ? { parent_review_id: parentReviewId } : {}),
  }
}

const AI_STATUSES = [
  'queued',
  'running',
  'awaiting_answers',
  'awaiting_human',
  'confirmed',
  'failed',
] as const

/** AI 원본 job → 화면 AiRun. 시각(epoch 초)은 화면에서 쓰지 않으므로 그대로 두고, 상태만 검사한다 */
function fromBeAi(d: BeReviewDetail): AiRun | undefined {
  if (!d.ai) return undefined
  const status = (AI_STATUSES as readonly string[]).includes(d.ai.status)
    ? (d.ai.status as AiRun['status'])
    : 'failed'
  return {
    ...d.ai,
    status,
    events: d.ai.events ?? [],
    input: d.ai.input ?? {
      ad: d.input_snapshot.ad_text ?? '',
      materials: d.input_snapshot.materials,
      answers: {},
      question_round: 0,
      cutoff: d.input_snapshot.review_date,
    },
    error: d.ai.error ?? (d.ai.integration_error ? (d.error ?? 'AI 서버 연결 실패') : undefined),
  }
}

const escalationOf = (e: BeEscalation | null | undefined): Escalation | undefined =>
  e ? { by: e.by, at: e.at, note: e.note ?? undefined } : undefined

// 목록의 가장 약한 입증 상태 → 판정 (result.ts의 fromSufficiency와 같은 기준. '수정 필요'는 결과 화면에서만 나온다)
const VERDICT_OF: Record<BeSufficiency, Verdict4> = {
  insufficient: 'SUBSTANTIATE',
  needs_verification: 'CHECK',
  supported_in_supplied_scope: 'OK',
}
const aiStatusOf = (s: string | null): AiRunStatus | undefined =>
  (AI_STATUSES as readonly string[]).includes(s ?? '') ? (s as AiRunStatus) : undefined

export function fromBeDetail(d: BeReviewDetail): Review {
  const m = readMeta()[d.review_id] ?? {}
  const images = (d.images ?? []).map((i) => ({
    imageId: i.image_id,
    name: i.original_filename,
    width: i.width,
    height: i.height,
    url: `${BASE}/reviews/${encodeURIComponent(d.review_id)}/images/${encodeURIComponent(i.image_id)}/original`,
  }))
  return {
    ocrCorrectionPending: d.ocr_correction_pending,
    reviewId: d.review_id,
    title: displayReviewTitle(d.title, d.input_snapshot.ad_text, !!images.length || m.format === 'IMAGE', d.created_at),
    adText: d.input_snapshot.ad_text ?? '',
    requester: d.requester ?? '-',
    requesterDept: m.requesterDept,
    createdAt: d.created_at,
    updatedAt: d.updated_at,
    status: fromBeStatus(d.status),
    awaitingOcr: d.status === 'AWAITING_OCR' || undefined,
    awaitingAction: d.status === 'AWAITING_ACTION' || undefined,
    format: images.length ? 'IMAGE' : (m.format ?? 'TEXT'),
    images,
    image: images[0],
    industry: m.industry,
    productTerms: m.productTerms,
    exposure: m.exposure,
    failureReason: d.error ?? undefined,
    findings: [],
    completedAt: d.ai_finished_at ?? undefined,
    ai: fromBeAi(d),
    aiStatus: aiStatusOf(d.ai_status),
    parentReviewId: d.parent_review_id ?? undefined,
    selfCheck: d.self_check ?? undefined,
    escalation: escalationOf(d.escalation),
    answerLog: (d.card_work ?? []).flatMap((c) => Object.entries(c.answers ?? {}).map(([key, v]) => ({ key, card: c.card_id, text: v.answer ?? '', state: v.state, error: v.error_detail ?? undefined }))).filter((a) => a.text),
  }
}

/** 목록 item. 서버 값 우선, 형식·썸네일만 브라우저 기록. 담당자 요청 객체는 목록에 없다(escalated 필터로만 구분) */
export function fromBeList(items: BeReviewListItem[]): ReviewSummary[] {
  const metadata = readMeta()
  return items.map((i) => {
    const m = metadata[i.review_id] ?? {}
    const status = fromBeStatus(i.status),
      aiStatus = aiStatusOf(i.ai_status)
    const done = status === 'COMPLETED' && aiStatus !== 'awaiting_answers'
    return {
      reviewId: i.review_id,
      title: displayReviewTitle(i.title, i.ad_text_preview, (i.image_count ?? 0) > 0 || m.format === 'IMAGE', i.created_at),
      adText: i.ad_text_preview ?? '',
      requester: i.requester ?? '-',
      requesterDept: m.requesterDept,
      createdAt: i.created_at,
      updatedAt: i.updated_at,
      imageCount: i.image_count,
      status,
      aiStatus,
      format: (i.image_count ?? 0) > 0 ? 'IMAGE' : m.format ?? 'TEXT',
      sufficiency: i.weakest_sufficiency ?? undefined,
      verdict: done && i.weakest_sufficiency ? VERDICT_OF[i.weakest_sufficiency] : undefined,
      selfCheck: i.self_check ?? undefined,
      awaitingAction: i.status === 'AWAITING_ACTION' || undefined,
      thumbnailUrl: i.thumbnail_url ?? undefined,
      questionCount: i.question_count ?? undefined,
    }
  })
}

/** 사례 목록 item → LegalCase. 백엔드에 없는 쟁점·판단 문단은 빈 값으로 둔다(지어내지 않는다) */
export function fromBeCase(c: BeCaseItem | BeCaseDetail): LegalCase {
  const d = 'issues' in c ? c : undefined
  const issue = d?.issues[0]
  const src = d?.sources.find((s) => s.source_url) ?? d?.sources[0]
  const seg = d?.source_segments.find((s) => s.locator_verified) ?? d?.source_segments[0]
  const kinds = 'source_kinds' in c ? (c.source_kinds ?? '') : (src?.source_kind ?? '')
  const verified = 'citation_eligible' in c ? c.citation_eligible : !!src?.citation_eligible
  return {
    caseId: c.case_id,
    sourceType: kinds.includes('COURT_JUDGMENT') ? 'COURT_RULING' : 'FTC_DECISION',
    caseNumber: c.case_number ?? '',
    title: c.case_name,
    decisionDate: c.decision_date ?? '',
    overview: d?.summary ?? '',
    problematicExpression: issue?.ad_expression ?? '',
    violationType: issue?.violation_type ?? '',
    legalIssues: issue?.issue_text ?? '',
    issueTags: [],
    reasoning: issue?.reasoning ?? seg?.text_content ?? '',
    outcome: issue?.outcome ?? '',
    officialUrl: src?.source_url ?? seg?.source_url ?? null,
    sourceLocation: seg?.locator_label ?? null,
    verificationStatus: verified ? 'VERIFIED' : 'UNVERIFIED',
  }
}

// ---------- 호출 ----------
export const be = {
  imageGeometry: (id: string, image: string) => http<GeometryEvidence>(`/reviews/${encodeURIComponent(id)}/images/${encodeURIComponent(image)}/geometry`),
  detectGeometry: (id: string, image: string) => http<GeometryEvidence>(`/reviews/${encodeURIComponent(id)}/images/${encodeURIComponent(image)}/geometry`, { method: 'POST' }),
  placements: (id: string, image: string) => http<PlacementAssessment[]>(`/reviews/${encodeURIComponent(id)}/images/${encodeURIComponent(image)}/readability`),
  savePlacement: (id: string, image: string, body: PlacementRequest) => http<PlacementAssessment>(`/reviews/${encodeURIComponent(id)}/images/${encodeURIComponent(image)}/readability`, { method: 'POST', body: JSON.stringify(body) }),
  imageOcr: (id: string, image: string) => http<OcrEvidence>(`/reviews/${encodeURIComponent(id)}/images/${encodeURIComponent(image)}/ocr`),
  correctOcr: (id: string, image: string, body: { runId: string; expectedRevision: number; text: string }) => http<OcrEvidence>(`/reviews/${encodeURIComponent(id)}/images/${encodeURIComponent(image)}/ocr-corrections`, { method: 'POST', body: JSON.stringify(body) }),
  uploadImages: (body: FormData) => http<{ images: BeImage[] }>('/ad-images', { method: 'POST', body }),
  /** 최초 검토 참고 자료 업로드. multipart files 반복, 201 배열 */
  uploadMaterials: (body: FormData) => http<{ attachment_id: string }[]>('/review-materials', { method: 'POST', body }),
  chatMessages: (id: string, offset = 0) =>
    http<{ messages: BeChatMessage[]; total: number }>(
      `/reviews/${encodeURIComponent(id)}/chat/messages?limit=100&offset=${offset}`,
    ),
  chat: (id: string, message: string, attachmentIds: string[], key: string) =>
    http<unknown>(`/reviews/${encodeURIComponent(id)}/chat/messages`, {
      method: 'POST',
      headers: { 'Idempotency-Key': key },
      body: JSON.stringify({ message, attachment_ids: attachmentIds }),
    }),
  uploadAttachment: (id: string, body: FormData) =>
    http<{ attachment: { attachment_id: string } }>(`/reviews/${encodeURIComponent(id)}/chat/attachments`, {
      method: 'POST',
      body,
    }),
  health: () => http<{ status: string; database_connected: boolean; corpus_status: string }>('/health'),
  /** 중복 생성 방지 키 필수 (Sprint 2). 같은 키 + 같은 본문은 기존 검토를 돌려주고, 같은 키 + 다른 본문은 409 */
  createReview: (body: BeReviewCreateRequest, key: string) =>
    http<BeReviewCreated>('/reviews', { method: 'POST', headers: { 'Idempotency-Key': key }, body: JSON.stringify(body) }),
  getReview: (id: string) => http<BeReviewDetail>(`/reviews/${encodeURIComponent(id)}`),
  /** 검토 삭제 — 백엔드 API 요청 중(DELETE /reviews/{id}). 없으면 403/404/405 */
  deleteReview: (id: string) => http<null>(`/reviews/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  /** 질문 답변 → 같은 AI run에서 분석 재개 (BE-04, PR #11). 202·본문 없음. 질문 대기가 아니면 409, 키·값 불일치 422, AI 연결 실패 502 */
  /* Idempotency-Key 없이 보내면 백엔드가 본문 해시로 같은 요청을 거른다 → 같은 답을 다시 보내면 AI가 다시 돌지 않았다.
     보낼 때마다 새 키(한 번의 '보내기' = 한 요청) */
  answer: (id: string, answers: Record<string, string>, key: string) =>
    http<null>(`/reviews/${encodeURIComponent(id)}/answers`, {
      method: 'POST',
      headers: { 'Idempotency-Key': key },
      body: JSON.stringify({ answers }),
    }),
  listReviews: (f: BeReviewQuery = {}) => {
    const q = new URLSearchParams({ offset: String(f.offset ?? 0), limit: String(f.limit ?? 100) })
    if (f.requester) q.set('requester', f.requester)
    if (f.status?.length) q.set('status', f.status.join(','))
    if (f.from) q.set('from', f.from)
    if (f.to) q.set('to', f.to)
    if (f.q) q.set('q', f.q)
    if (f.escalated !== undefined) q.set('escalated', String(f.escalated))
    return http<BeReviewList>(`/reviews?${q}`)
  },
  /** 제목 바꾸기 — 백엔드 API 요청 중 (POST /reviews/{id}/title {title}). 없으면 404/405 */
  renameReview: (id: string, title: string) =>
    http<unknown>(`/reviews/${encodeURIComponent(id)}/title`, { method: 'POST', body: JSON.stringify({ title }) }),
  selfCheck: (id: string, by: string) =>
    http<{ self_check: BeSelfCheck }>(`/reviews/${encodeURIComponent(id)}/self-check`, {
      method: 'POST',
      body: JSON.stringify({ by }),
    }),
  escalate: (id: string, by: string, note?: string) =>
    http<{ escalation: BeEscalation }>(`/reviews/${encodeURIComponent(id)}/escalate`, {
      method: 'POST',
      body: JSON.stringify({ by, note: note ?? null }),
    }),
  searchCases: (body: BeCaseSearchRequest) =>
    http<{ items: BeCaseItem[]; total: number; limit: number; offset: number }>('/cases/search', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getCase: (id: string) => http<BeCaseDetail>(`/cases/${encodeURIComponent(id)}`),
}

/** 화면에 보이는 검토 번호. 백엔드 ID(review:+32자리)는 앞 8자리만 대문자로, 목업 ID는 그대로 대문자 */
export const reviewNo = (id: string) => (id.startsWith('review:') ? id.slice(7, 15) : id).toUpperCase()
