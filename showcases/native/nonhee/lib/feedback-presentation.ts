import type { Bundle, Finding, Source, SourceEvidence } from './workflow'

const compact = (value: string) => value.normalize('NFC').replace(/\s/gu, '')
const categories: Record<string, string> = {
  organization: '글의 흐름',
  content: '내용 구체화',
  expression: '표현 다듬기',
  spelling: '맞춤법',
  spacing: '띄어쓰기',
  punctuation: '문장 부호',
  grammar: '문장 다듬기',
  vocabulary: '낱말 선택',
  task: '주제와 과제',
}

/** Explicit diagnostic states cannot count as student prose; retain legacy ready text. */
export function hasDisplayableStudentFeedback(source: Source | null, finding: Finding): boolean {
  return (
    (finding.student_feedback_status === undefined ||
      finding.student_feedback_status === 'ready') &&
    finding.decision !== 'reject' &&
    finding.disposition !== 'defer' &&
    typeof finding.feedback === 'string' &&
    !!finding.feedback.trim() &&
    !feedbackLinkIssue(source, finding)
  )
}

/** Only the backend's code-validated fallback may fill an otherwise unready review. */
export function groundedReviewFallback(
  correction: Bundle['correction'],
  source: Source | null = null,
): string | null {
  if (
    !correction ||
    correction.feedback_route === 'whole_writer' ||
    !Array.isArray(correction.findings) ||
    correction.findings.some((finding) => hasDisplayableStudentFeedback(source, finding)) ||
    correction.feedback_validation?.review_fallback_grounded !== true ||
    typeof correction.feedback !== 'string' ||
    !correction.feedback.trim()
  )
    return null
  return correction.feedback
}

/** Display model-ready prose or a saved teacher edit, without granting quality approval. */
export function wholeWriterDraft(correction: Bundle['correction']): string | null {
  if (
    !correction ||
    correction.feedback_route !== 'whole_writer' ||
    !Array.isArray(correction.findings) ||
    correction.findings.length !== 0 ||
    typeof correction.feedback !== 'string' ||
    !correction.feedback.trim()
  )
    return null
  if (correction.feedback_source === 'teacher_edit') {
    // review_bundle retains the previous source marker when a later source-only
    // edit replaces the prose with this exact server-owned invalidation notice.
    const invalidated =
      '전사문이 수정되어 기존 교정 제안을 제외했습니다. 선생님이 피드백을 다시 작성해주세요.'
    return correction.feedback.trim() === invalidated ? null : correction.feedback
  }
  if (
    correction.feedback_validation?.whole_writer_draft_ready !== true ||
    correction.feedback_validation?.mechanical_checks_passed !== true ||
    correction.feedback_validation?.source_unchanged !== true
  )
    return null
  return correction.feedback
}

export function feedbackLabel(finding: Finding): string {
  const goal = finding.learning_goal?.trim() ?? ''
  const generic = /^(표현|어휘|글 구성|주제 연결|명료성|구성|내용|화법과 어조)$/u
  const specific = goal && /[가-힣]/u.test(goal) && !generic.test(goal) ? goal : ''
  // Model category identifiers are internal metadata, never a display title.
  const category = categories[goal.toLowerCase()] ?? categories[finding.category.toLowerCase()]
  const quote = finding.quote.trim().replace(/\s+/gu, ' ')
  const excerpt = Array.from(quote).slice(0, 10).join('')
  const name = specific || (excerpt ? `‘${excerpt}’ 살펴보기` : category || '글 살펴보기')
  const characters = Array.from(name)
  return characters.length > 20 ? characters.slice(0, 20).join('') + '…' : name
}

/** Reject broken source links without guessing which other feedback it belongs to. */
export function feedbackLinkIssue(source: Source | null, finding: Finding): string | null {
  if (!source) return null
  const text = Array.from(source.final_transcription)
  const record = (value: unknown): Record<string, unknown> | null =>
    value !== null && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  const exactRef = (value: unknown): value is SourceEvidence => {
    const item = record(value)
    return !!(
      item &&
      typeof item.quote === 'string' &&
      Number.isSafeInteger(item.start) &&
      Number.isSafeInteger(item.end) &&
      (item.start as number) >= 0 &&
      (item.end as number) > (item.start as number) &&
      (item.end as number) <= text.length &&
      text.slice(item.start as number, item.end as number).join('') === item.quote &&
      (item.source_unit_id === undefined || typeof item.source_unit_id === 'string')
    )
  }
  const refKey = ({ quote, start, end }: SourceEvidence) => JSON.stringify([quote, start, end])
  const occurrences = finding.occurrences ?? []
  if (!Array.isArray(occurrences) || ![finding, ...occurrences].every(exactRef))
    return '원문 인용의 위치를 확인하지 못했어요.'
  const evidence: SourceEvidence[] = []
  const seen = new Set<string>()
  const addRef = (value: unknown): boolean => {
    if (!exactRef(value)) return false
    const key = refKey(value)
    if (!seen.has(key)) {
      seen.add(key)
      evidence.push(value)
    }
    return true
  }
  const addRefs = (value: unknown): boolean =>
    value === undefined || (Array.isArray(value) && value.every(addRef))
  for (const item of occurrences.length ? occurrences : [finding]) {
    if (!addRef(item) || !addRefs(item.evidence_refs))
      return '원문 인용의 위치를 확인하지 못했어요.'
  }
  if (!addRefs(finding.evidence_refs)) return '원문 인용의 위치를 확인하지 못했어요.'
  const knownRef = (value: unknown): value is SourceEvidence =>
    exactRef(value) &&
    evidence.some(
      (item) =>
        refKey(item) === refKey(value) &&
        (value.source_unit_id === undefined || item.source_unit_id === value.source_unit_id),
    )
  if (finding.primary_anchor !== undefined && !knownRef(finding.primary_anchor))
    return '원문 인용의 대표 위치를 확인하지 못했어요.'
  const binding = finding.feedback_binding
  if (binding !== undefined) {
    const value = record(binding)
    if (
      !value ||
      value.finding_id !== finding.id ||
      typeof value.focus_quote !== 'string' ||
      !value.focus_quote.trim()
    )
      return '피드백과 원문 인용의 연결을 확인하지 못했어요.'
    const precise = exactRef({
      quote: binding.focus_quote,
      start: binding.start,
      end: binding.end,
    })
    const matches = evidence.filter(
      (item) =>
        ((precise && item.start <= binding.start && item.end >= binding.end) ||
          (item.start === binding.start && item.end === binding.end)) &&
        item.quote.includes(binding.focus_quote) &&
        item.quote.indexOf(binding.focus_quote) === item.quote.lastIndexOf(binding.focus_quote),
    )
    if (
      !matches.length ||
      (binding.primary_anchor !== undefined &&
        (!knownRef(binding.primary_anchor) ||
          !matches.some((item) => refKey(item) === refKey(binding.primary_anchor!))))
    )
      return '피드백과 원문 인용의 연결을 확인하지 못했어요.'
    if (binding.evidence_refs !== undefined) {
      const refs = binding.evidence_refs
      if (
        !Array.isArray(refs) ||
        !refs.every(knownRef) ||
        new Set(refs.map(refKey)).size !== evidence.length ||
        refs.length !== evidence.length
      )
        return '피드백과 전체 원문 근거의 연결을 확인하지 못했어요.'
    }
  }
  const quotes = Array.from(
    (finding.feedback ?? '').matchAll(/[‘“'「]([^’”'」\n]{2,120})[’”'」]/gu),
    (match) => compact(match[1]),
  )
  const own = evidence.map((item) => compact(item.quote))
  const replacements = [finding.suggestion, ...occurrences.map((item) => item.suggestion)]
    .filter((value): value is string => typeof value === 'string' && !!value.trim())
    .map(compact)
  if (
    quotes.some(
      (quote) =>
        compact(source.final_transcription).includes(quote) &&
        !own.some((value) => value.includes(quote)) &&
        !replacements.some((value) => value.includes(quote)),
    )
  )
    return '다른 원문 구간을 설명하는 문구가 있어 피드백을 표시하지 않았어요.'
  return null
}
