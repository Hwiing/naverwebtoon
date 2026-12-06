/** Display-only helpers. Keep the stored OCR text and review opinion unchanged. */
export function transcriptParagraphs(text: string): string[] {
  const normalized = text.replace(/\r\n?/g, '\n').trim()
  if (!normalized) return []
  // A blank line is an explicit paragraph boundary; otherwise retain the OCR's line boundaries.
  return normalized.split(/\n\s*\n/.test(normalized) ? /\n\s*\n/ : /\n/).map(p => p.trim()).filter(Boolean)
}

const genericImageTitle = (value: string) => {
  const normalized = value.normalize('NFC').trim()
  return /^(?:다운로드|download|image|img|이미지|사진|스크린샷|screenshot|untitled|제목\s*없음)(?:[\s_(-]*\d+[\s_)-]*)?$/i.test(normalized)
    || /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}(?:_|$)/i.test(normalized)
}

/* 제목 정책 (2026-11-30): 제목은 최대 40자, 문구 광고의 자동 제목은 첫 줄 앞 30자.
   화면에서는 한 줄로 두고 넘치면 '…' (상세 머리 1280 화면에서 한글 약 31자, 1440에서 약 41자가 보임) */
export const TITLE_MAX = 40
export const AUTO_TITLE_MAX = 30
/** 문구 광고 자동 제목: 비어 있지 않은 첫 줄, 앞뒤 따옴표 제거, 30자 */
export function autoTitle(text: string | null | undefined): string {
  const firstLine = text?.split(/\r?\n/).map(line => line.trim()).find(Boolean) ?? ''
  return firstLine.replace(/^[“"「『]+|[”"」』]+$/g, '').slice(0, AUTO_TITLE_MAX).trim()
}

export function displayReviewTitle(title: string | null | undefined, adText: string | null | undefined, image: boolean, createdAt: string): string {
  if (title?.trim() && !(image && genericImageTitle(title))) return title
  const auto = autoTitle(adText)
  if (auto) return auto
  return image ? '이미지 광고' : `검토 ${createdAt.slice(0, 10)}`
}

const SCOPE_LABELS: Record<string, string> = {
  ocr_partial_or_unreadable: '일부 문구를 읽지 못했습니다. 원본에서 작은 글씨와 흐린 부분을 확인해 주세요.',
  visual_layout_not_reviewed: '실제 게재 상태의 배치·글자 크기·가독성은 확인이 필요합니다.',
  independent_ocr_candidates_need_review: '독립 판독에서 다른 문구 또는 누락 의심 후보를 찾았습니다. 원본과 대조해 주세요.',
  independent_ocr_coverage_partial: '독립 위치 점검을 일부 영역에서만 수행했습니다.',
  unresolved_counterarguments: '반대 근거에 대한 검토가 아직 끝나지 않았습니다.',
  prior_comments_not_accounted_for: '이전에 받은 검토 의견의 반영 여부를 확인해야 합니다.',
}
const scopeKey = (s: string) => s.normalize('NFC').replace(/[\s\p{P}]/gu, '')
export function readableScopes(scopes: string[]): string[] {
  const result: string[] = []
  const keys = new Set<string>()
  for (const scope of scopes) {
    const label = SCOPE_LABELS[scope] ?? scope.trim()
    const key = scopeKey(label)
    if (key && !keys.has(key)) { keys.add(key); result.push(label) }
  }
  return result
}

/** Sprint 2 can return review cards and pending questions together in awaiting_human. */
export function needsReviewAnswers(status?: string, questionCount = 0): boolean {
  return status === 'awaiting_answers' || status === 'awaiting_human' && questionCount > 0
}
