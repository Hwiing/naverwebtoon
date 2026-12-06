// 검토·질문 답변·결과 대화·원본 첨부·자가검토는 Spring API에 저장한다.
import {
  be,
  fromBeCase,
  fromBeDetail,
  fromBeList,
  fromBeStatus,
  setMeta,
  toBeCreate,
} from './backend'
import { authedImageUrl, getSession } from './auth'
import { cardKeysOf } from './readState'
import { toReviewResult } from './result'
import { TITLE_MAX } from './reviewPresentation'
import type {
  CaseFilter,
  CaseSearchRequest,
  CaseSearchResponse,
  CaseStats,
  EvaluationResult,
  LegalCase,
  Report,
  Review,
  ReviewInput,
  ReviewStatus,
  ReviewSummary,
} from './types'

export type { CaseFilter } from './types'

// ---------- Case 2: 검토 ----------
/** GET /reviews */
/** extras=false: 건수만 필요할 때(메뉴 옆 숫자) 썸네일·쟁점 수를 위해 상세를 부르지 않는다 */
export async function listReviews(requester?: string, { extras = true }: { extras?: boolean } = {}): Promise<ReviewSummary[]> {
  // 로그인한 서버는 목록을 로그인 사용자 것만 돌려준다(소유권). 화면의 표시 이름(목업 역할 이름)으로 다시 거르면 내 검토가 빠진다
  if (getSession()) requester = undefined
  // 화면의 필터·정렬은 지금 목록 데이터에서 하므로 전체를 받아 온다 (100건씩). 건수가 많아지면 서버 필터(be.listReviews 인자)로 옮긴다
  const items = []
  for (let offset = 0; ; offset += 100) {
    const page = await be.listReviews({ requester, offset, limit: 100 })
    items.push(...page.items)
    if (!page.items.length || items.length >= page.total) break
  }
  return extras ? withThumbnails(fromBeList(items)) : fromBeList(items)
}

/* 목록 API에는 썸네일 주소와 쟁점 수가 없다 → 이미지 광고와 분석이 끝난 검토는 상세에서 첫 이미지와 쟁점 수(수정·확인)를 가져온다.
   한 번 가져온 값은 기억하고, 한 번에 6건씩만 부른다. 백엔드 목록에 두 값이 생기면 이 단계는 지운다 */
type Extra = { thumb: string | null; fix?: number; check?: number; cardKeys?: { id: string; key: string }[] }
const extraCache = new Map<string, Extra>()
async function withThumbnails(list: ReviewSummary[]): Promise<ReviewSummary[]> {
  // 썸네일은 목록의 thumbnail_url로 받는다. 상세는 쟁점 수가 필요한 결과 있는 검토만 부른다 (썸네일 없는 예전 서버면 이미지 검토도)
  const need = list.filter((r) => !extraCache.has(`${r.reviewId}:${r.updatedAt ?? ''}`) && (r.status === 'COMPLETED' || (!r.thumbnailUrl && (r.imageCount ?? 0) > 0)))
  for (let i = 0; i < need.length; i += 6) {
    await Promise.all(need.slice(i, i + 6).map(async (r) => {
      const key = `${r.reviewId}:${r.updatedAt ?? ''}`
      try {
        const d = fromBeDetail(await be.getReview(r.reviewId))
        const raw = d.images?.[0]?.url ?? d.image?.url
        const claims = d.ai?.result ? toReviewResult(d).claims : null
        extraCache.set(key, { thumb: raw ? await authedImageUrl(raw) : null, fix: claims?.filter((c) => c.verdict === 'FIX').length, check: claims?.filter((c) => c.verdict === 'CHECK' || c.verdict === 'SUBSTANTIATE').length, cardKeys: claims ? cardKeysOf(d, claims) : undefined })
      } catch { extraCache.set(key, { thumb: null }) }
    }))
  }
  return Promise.all(list.map(async (r) => {
    const x = extraCache.get(`${r.reviewId}:${r.updatedAt ?? ''}`)
    const thumb = r.thumbnailUrl ? await authedImageUrl(r.thumbnailUrl) : x?.thumb ?? undefined
    return x ? { ...r, cardKeys: x.cardKeys, thumbnailUrl: thumb || undefined, fixCount: x.fix, checkCount: x.check } : { ...r, thumbnailUrl: thumb || undefined }
  }))
}

/** GET /reviews/{reviewId} */
export async function getReview(reviewId: string): Promise<Review> {
  const review = fromBeDetail(await be.getReview(reviewId))
  const chat = []
  for (let offset = 0; ; offset += 100) {
    const page = await be.chatMessages(reviewId, offset)
    chat.push(
      ...page.messages.map((m) => ({
        who: m.who,
        text: m.status === 'FAILED' ? m.text + '\n전송 실패 — 다시 보내 주세요.' : m.text,
        at: m.at,
        files: m.attachments.map((a) => a.filename),
      })),
    )
    if (!page.messages.length || offset + page.messages.length >= page.total) break
  }
  // 이미지 원본은 토큰이 있어야 받을 수 있어 브라우저 안 주소로 바꿔 둔다
  const images = review.images && await Promise.all(review.images.map(async (i) => ({ ...i, url: await authedImageUrl(i.url) })))
  const image = review.image && { ...review.image, url: await authedImageUrl(review.image.url) }
  return { ...review, images, image, chat }
}

/** POST /reviews → 202 { reviewId, status } */
/** 검토 생성 Idempotency-Key: 요청 본문별로, 성공할 때까지 같은 키를 재사용한다 */
const createKeys = new Map<string, string>()

export async function createReview(
  input: ReviewInput,
  requester: string,
  parentReviewId?: string,
): Promise<{ reviewId: string; status: ReviewStatus }> {
  const body = toBeCreate(input, requester, parentReviewId)
  const images = input.images?.length ? input.images : input.image ? [input.image] : []
  if (images.length) {
    const form = new FormData()
    for (const image of images) {
      const response = await fetch(image.url)
      if (!response.ok) throw new Error('광고 이미지 원본을 불러오지 못했습니다.')
      form.append('files', await response.blob(), image.name ?? 'image.png')
    }
    body.image_ids = (await be.uploadImages(form)).images.map((i) => i.image_id)
  }
  if (input.documents?.length) {
    const form = new FormData()
    input.documents.forEach((f) => form.append('files', f, f.name))
    body.material_file_ids = (await be.uploadMaterials(form)).map((m) => m.attachment_id)
  }
  // 같은 내용을 다시 보내면(다시 시도·응답 유실) 같은 키를 써서 서버가 기존 검토를 돌려주게 한다. 성공하면 키를 비워 다음 요청은 새 검토가 된다
  const sig = JSON.stringify(body)
  const key = createKeys.get(sig) ?? crypto.randomUUID()
  createKeys.set(sig, key)
  const result = await be.createReview(body, key)
  createKeys.delete(sig)
  // 제목·요청자·부모는 서버에 저장됨. 서버에 자리가 없는 것만 브라우저에 남긴다
  const { requesterDept, format, industry, productTerms, exposure } = input
  setMeta(result.review_id, { requesterDept, format, industry, productTerms, exposure })
  // 202여도 AI 연결에 실패하면 FAILED로 온다 → 접수 안내와 목록에 실패를 표시한다
  return { reviewId: result.review_id, status: fromBeStatus(result.status) }
}

/** AI 질문에 답변 → 다시 분석 (ai_review: POST /api/runs/{id}/answers). 백엔드 경유 경로는 협의 필요 */
export async function answerQuestions(reviewId: string, answers: Record<string, string>): Promise<void> {
  await be.answer(reviewId, answers, crypto.randomUUID())
}

/** 대화 첨부 제한 (정책 제안): 한 번에 3개, 파일당 10MB, 이미지·PDF·워드·엑셀 */
/** 검토 요청 참고 자료 (백엔드 review-materials 계약): 파일당 10MB, 한 번에 10개 */
export const DOC_EXT = ['.pdf', '.pptx', '.xlsx', '.docx', '.txt', '.csv']
export const DOC_MAX = 10
export const DOC_MB = 10
export const isDoc = (f: File) => DOC_EXT.some((x) => f.name.toLowerCase().endsWith(x))

export const CHAT_FILE_MAX = 3
const CHAT_FILE_MB = 10
export const CHAT_FILE_ACCEPT = '.jpg,.jpeg,.png,.webp,.pdf,.docx,.xlsx,.txt,.csv'

export function checkChatFiles(files: File[]) {
  if (files.length > CHAT_FILE_MAX) throw new Error(`파일은 한 번에 ${CHAT_FILE_MAX}개까지 올릴 수 있어요.`)
  const extensions = CHAT_FILE_ACCEPT.split(',')
  for (const file of files) {
    if (!extensions.some((e) => file.name.toLowerCase().endsWith(e)))
      throw new Error(`‘${file.name}’ 파일은 올릴 수 없는 형식이에요.`)
    if (file.size > CHAT_FILE_MB * 1024 * 1024)
      throw new Error(`‘${file.name}’ 파일이 ${CHAT_FILE_MB}MB를 넘어요.`)
  }
}

export async function sendChat(reviewId: string, text: string, files: File[] = []): Promise<void> {
  checkChatFiles(files)
  const ids = []
  for (const file of files) {
    const form = new FormData()
    form.append('file', file)
    ids.push((await be.uploadAttachment(reviewId, form)).attachment.attachment_id)
  }
  await be.chat(reviewId, text, ids, crypto.randomUUID())
}

/** 제목 바꾸기 (최대 40자). 백엔드에 API가 아직 없으면 화면 문장으로 실패를 알린다 */
export async function renameReview(reviewId: string, title: string): Promise<void> {
  const t = title.trim().slice(0, TITLE_MAX)
  if (!t) throw new Error('제목을 입력해 주세요.')
  try { await be.renameReview(reviewId, t) }
  catch (e) { const m = e instanceof Error ? e.message : ''; throw new Error(/\b40[345]\b|찾을 수 없|Not Found|not allowed/i.test(m) ? '제목 저장은 아직 준비 중이에요. 서버에 기능이 추가되면 저장돼요.' : m || '제목을 저장하지 못했어요.') }
}

/** POST /reviews/{reviewId}/self-check — 마케팅 담당자가 결과를 확인하고 자가검토를 끝낸다. 담당자 승인과 별개 (엔드포인트는 백엔드 협의) */
export async function completeSelfCheck(reviewId: string, by: string): Promise<Review> {
  await be.selfCheck(reviewId, by)
  return getReview(reviewId)
}

/** POST /reviews/{reviewId}/escalate — 분석 실패한 검토를 검토 담당자에게 넘긴다 (엔드포인트는 백엔드 협의) */
export async function escalateReview(reviewId: string, by: string, note?: string): Promise<Review> {
  await be.escalate(reviewId, by, note?.trim() || undefined)
  return getReview(reviewId)
}

/** 수정 후 재검토: 새 검토 ID를 발급하고 이전 검토와 연결한다 (POL-015·042) */
/** DELETE /reviews/{id}. 백엔드에 삭제 API가 아직 없으면 그 사실을 화면 문장으로 알린다 */
export async function deleteReview(reviewId: string): Promise<void> {
  try { await be.deleteReview(reviewId) } catch (e) {
    const status = (e as { status?: number }).status
    if (status === 403 || status === 404 || status === 405) throw new Error('삭제는 아직 서버에서 지원하지 않아요.')
    throw e
  }
}

/** AI 실패 사유(내부 영어 메시지 포함) → 화면 문구. 원문은 '오류 정보'에 그대로 보여 준다 (에러 안내 · 브랜드 3번 표) */
export function failureText(reason?: string | null): string {
  const r = reason ?? ''
  if (/Material association is not literal/.test(r)) return '광고 문구를 근거와 맞춰 보는 단계에서 멈췄어요.'
  if (/A requirement must cite/.test(r)) return '법령 근거를 정리하는 단계에서 멈췄어요.'
  if (/Claim is not a literal advertisement span/.test(r)) return '광고에서 쟁점 문구를 찾는 단계에서 멈췄어요.'
  if (/Question must be one short question/.test(r)) return '확인 질문을 만드는 단계에서 멈췄어요.'
  if (/unsupported numeric value/.test(r)) return '수정 문구를 만드는 단계에서 멈췄어요.'
  if (/시간 초과|timeout/i.test(r)) return 'AI 응답이 늦어 멈췄어요.'
  if (/이미지 분석 실패/.test(r)) return '이미지 속 문구를 읽지 못했어요.'
  if (/Incremental review judged a claim outside/.test(r)) return '답변을 반영해 다시 보는 단계에서 멈췄어요.'
  // 모르는 내부 메시지(영어)는 화면에 그대로 내지 않는다. 원문은 '오류 정보'에 있다
  if (/내부 검증에서 중단|[A-Za-z]{4,}/.test(r)) return '검토 결과를 점검하는 단계에서 멈췄어요.'
  return r || '원인을 받지 못했어요.'
}

export function resubmitReview(parentId: string, input: ReviewInput, requester: string) {
  // 백엔드: parent_review_id로 서버에 연결 (BE-05). 이전 검토의 입력·결과는 바뀌지 않는다
  return createReview(input, requester, parentId)
}

/** GET /reviews/{reviewId}/report */
export async function getReport(reviewId: string): Promise<Report> {
  const content = await getReview(reviewId)
  if (content.status !== 'COMPLETED' || content.ai?.status === 'awaiting_answers')
    throw new Error('AI 분석이 끝난 뒤에 인쇄할 수 있습니다.')
  return { reviewId, generatedAt: new Date().toISOString(), content }
}

// ---------- Case 1: 사례 DB ----------

/** GET /cases */
export async function listCases(filter: CaseFilter = {}): Promise<LegalCase[]> {
  // 백엔드: 분류(violationType) 필터는 없다 → query·기간·인용 가능 여부만 보낸다
  const result = await be.searchCases({
    query: filter.query || null,
    date_from: filter.from || null,
    date_to: filter.to || null,
    citation_eligible_only: filter.verification === 'VERIFIED' || null,
    limit: 100,
    offset: 0,
  })
  return result.items
    .map(fromBeCase)
    .filter((c) => filter.verification !== 'UNVERIFIED' || c.verificationStatus === 'UNVERIFIED')
}

/** GET /cases/{caseId} */
export async function getCase(caseId: string): Promise<LegalCase> {
  return fromBeCase(await be.getCase(caseId))
}

/** POST /cases */
export async function createCase(_input: Omit<LegalCase, 'caseId'>): Promise<LegalCase> {
  throw new Error('사례 등록은 서버의 법률 자료 가져오기로 지원합니다.')
}

/** PATCH /cases/{caseId} */
export async function updateCase(_caseId: string, _patch: Partial<LegalCase>): Promise<LegalCase> {
  throw new Error('서버 사례를 화면에서 수정하는 기능은 지원하지 않습니다.')
}

/** POST /cases/search */
export async function searchCases(request: CaseSearchRequest): Promise<CaseSearchResponse> {
  const started = performance.now()
  // 백엔드: 키워드 ILIKE 검색, 유사도 이유·점수 없음 → 이유 칸은 비운다 (지어내지 않는다)
  const result = await be.searchCases({
    query: request.adText,
    citation_eligible_only: request.verifiedOnly ?? true,
    limit: request.topK ?? 3,
    offset: 0,
  })
  return {
    results: result.items.map(fromBeCase).map((c) => ({ ...c, similarityReason: '' })),
    searchDurationMs: Math.round(performance.now() - started),
  }
}

/** GET /cases/stats */
export async function getCaseStats(): Promise<CaseStats & { lastEvaluation: EvaluationResult | null }> {
  const result = await be.searchCases({ limit: 1, offset: 0 })
  return { caseCount: result.total, dbSizeBytes: null, dbVersion: 'Spring 선례 DB', lastEvaluation: null }
}

/** POST /evaluations/run — 가짜 수치를 보여 주지 않도록 백엔드 연결 전에는 실행하지 않는다 */
export async function runEvaluation(): Promise<EvaluationResult> {
  throw new Error('검색 성능 평가는 백엔드(/api/v1/evaluations/run) 연결 후 실행할 수 있습니다.')
}

// 사례 분류: ai_review의 case_group
export const VIOLATION_TYPES = ['비교·순위', '거래 조건·혜택', '가격·할인', '효능', '긴급성']
export const ISSUE_TAGS = [
  'PRICE_COMPARISON',
  'SUPERLATIVE',
  'UNLIMITED_CLAIM',
  'CONDITION_OMISSION',
  'FREE_CLAIM',
  'BENEFIT_EXAGGERATION',
  'RANKING_CLAIM',
  'ABSOLUTE_CLAIM',
]

/** POST /reviews/{reviewId}/confirm — Compliance 담당자 확인(보고서 확정). 엔드포인트는 백엔드 협의 필요 */
// AI 검토면 담당자 확인 기록도 남긴다 (ai_review: POST /api/runs/{id}/confirm — 게시 승인·적법 확정이 아님)
/** PUT /reviews/{reviewId}/report-draft — 담당자가 쓰는 보고서 초안(결론·수정 요청·쟁점 판단). 엔드포인트는 백엔드 협의 필요 */
