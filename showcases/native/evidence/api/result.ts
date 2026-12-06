import type {
  AiCondition,
  ClaimPrecedent,
  ClaimStatement,
  Review,
  ReviewClaim,
  ReviewResult,
  Verdict4,
} from './types'
import { humanize, labelsOf, splitAction } from '../components/review/evidence'

/* AI 응답(ai_review statements) → 클레임 판정 구조 (261105 프론트개선안 2-3).
   AI·백엔드가 claims[]를 직접 주면 이 파일은 adapter 한 겹으로 줄어든다 (POL-048·050).
   규칙:
   - 판정은 클레임 단위. 입증 상태를 4단계로 옮기고, 서버가 제공한 표시 정보가 있으면 그 값을 쓴다
   - 요청자 답변·자료에만 의존한 클레임은 상한 '실증 필요' — 증빙 전에는 '이상 없음'이 나오지 않는다 (2-2 ①)
   - 담당자 판정 수정(verdictOverrides)이 있으면 그것이 최종 */
export const VERDICT: Record<Verdict4, { label: string; cls: string; order: number }> = {
  FIX: { label: '수정 필요', cls: 'risk-high', order: 0 },
  SUBSTANTIATE: { label: '실증 필요', cls: 'risk-mid', order: 1 },
  CHECK: { label: '확인 필요', cls: 'risk-hold', order: 2 },
  OK: { label: '이상 없음', cls: 'risk-low', order: 3 },
}

/** 원문 링크: DRF API 주소(XML·키 필요)가 오면 국가법령정보센터의 읽을 수 있는 페이지로 바꾼다.
    공정위 온라인 사건처리시스템(case.ftc.go.kr) 문서 링크는 docId가 있어야 해서 AI·백엔드에 요청 중 (질의 AI-25) */
function readableUrl(docId: string, url: string | null): string | null {
  const m = docId.match(/^(prec|ftc):(\d+)$/)
  if (m)
    return m[1] === 'prec'
      ? `https://www.law.go.kr/LSW/precInfoP.do?precSeq=${m[2]}`
      : `https://www.law.go.kr/LSW/ftcInfoP.do?ftcSeq=${m[2]}`
  return url && !url.includes('/DRF/') ? url : null
}
const DISCLAIMER = 'AI 자가검토 결과이며 검토 담당자의 최종 검토의견이나 승인 결과가 아닙니다.'

const fromSufficiency: Record<ClaimStatement['evidence_sufficiency'], Verdict4> = {
  insufficient: 'SUBSTANTIATE',
  needs_verification: 'CHECK',
  supported_in_supplied_scope: 'OK',
}
/** AI doc_id 접두어 → 문서 종류 (ftc_html·ftc_pdf = 공정위 의결서, court = 법원 판결) */
const sourceKind = (docId?: string): ClaimPrecedent['source_kind'] =>
  !docId ? undefined : docId.startsWith('ftc') ? 'FTC' : docId.startsWith('court') ? 'COURT' : 'OTHER'
/** 참고 이슈의 why 앞에 AI가 붙이는 안내 문장. 창 머리에서 한 번만 안내하므로 항목마다 반복하지 않는다 */
const stripReferenceNote = (why?: string) =>
  why?.replace(/^같은 유형의 주장이 문제가 된 과거 사례입니다\. 사실·조건이 달라 결론을 그대로 적용할 수는 없습니다\.\s*/, '')
/** 요청자 답변·자료가 이 쟁점의 전제로 반영된 상태 (AI company_review PREMISE_LABELS) */
const ANSWERED = new Set(['requester_confirmed', 'requester_assumed', 'provided_material', 'requester_statement'])
const sentences = (t: string) =>
  t
    .split(/(?<=[.。])\s+/)
    .map((x) => x.trim())
    .filter(Boolean)

export function toReviewResult(r: Review): ReviewResult {
  const ai = r.ai
  const op = ai?.result?.opinion
  const conds: AiCondition[] = ai?.result?.ledger?.conditions ?? []
  const labels = labelsOf(conds)
  const answers = ai?.input.answers ?? {}
  const answerText = Object.values(answers).filter(Boolean).join(' ')
  const material = [ai?.input.materials, answerText].filter(Boolean).join(' ')
  const enrich = r.presentation?.claims ?? {}
  const statements = (op?.statements.filter((s) => s.dimension === 'llm_review') ?? []) as ClaimStatement[]

  const claims: ReviewClaim[] = statements.map((s, i) => {
    const id = `C${i + 1}`
    const e = ai?.company ? {} : (enrich[s.claim_quote] ?? {})
    let aiVerdict: Verdict4 = s.verdict ?? e.verdict ?? fromSufficiency[s.evidence_sufficiency]

    // 요청자 답변·자료에만 의존 → '이상 없음' 금지
    if (!s.verdict && aiVerdict === 'OK' && material) aiVerdict = 'SUBSTANTIATE'
    const ov = r.verdictOverrides?.[id]
    const explanation = sentences(humanize(s.explanation, labels))
    const mark = r.imageMarks?.find(
      (m) => m.text.includes(s.claim_quote) || s.claim_quote.includes(m.text),
    )?.n
    const linked: (ClaimPrecedent & { relation?: string })[] = (op?.case_comparisons ?? [])
      .filter(
        (c) =>
          (!c.claim_quote || c.claim_quote === s.claim_quote) &&
          (!e.precedent_filter || e.precedent_filter.includes(c.number)),
      )
      .map((c) => ({
        relation: c.relation,
        source_kind: sourceKind(c.doc_id),
        case_id: c.case_id,
        pm_case_id: c.pm_case_id,
        pm_claim_ids: c.pm_claim_ids,
        pm_unit_ids: c.pm_unit_ids,
        pm_source_ids: c.pm_source_ids,
        pm_document_ids: c.pm_document_ids,
        pm_link_ids: c.pm_link_ids,
        decision_no: c.number,
        title: c.title,
        date: c.date,
        source_url: readableUrl(c.doc_id, c.source_url),
        quote: c.quote_source?.text ?? '',
        quote_source: c.quote_source,
        ad_source: c.ad_source,
        expression_source: c.expression_source,
        reasoning_source_kind: c.reasoning_source_kind,
        reasoning_excerpt: c.reasoning_excerpt ?? (!c.quote_source ? c.quote : null),
        case_ad_excerpt: c.case_ad_excerpt ?? (!c.ad_source ? c.case_ad_expression : null),
        section: c.provenance?.section_heading,
        summary: c.issue_summary ? `${c.issue_summary} — ${c.decision_summary}` : c.why,
        case_ad_expression: c.ad_source?.text ?? null,
        issue_summary: c.issue_summary,
        decision_summary: c.decision_summary,
        why: c.relation === 'same_type_reference' ? stripReferenceNote(c.why) : c.why,
        same_type: c.relation === 'same_type_reference' || undefined,
        difference: c.difference,
        validation_status: c.validation_status,
        citation_eligible: c.citation_eligible,
        locator_verified: c.locator_verified,
        test_elements: e.test_elements?.[c.number],
      }))
    // 문서 종류로 나눈다 (2026-12-02): 공정위 의결서·법원 판결 = 심결례 창(채택한 것 먼저, 같은 유형은 뒤),
    // 그 밖(기사) = 참고 기사 창. relation(채택 여부)로 나누면 채택 안 된 심결례가 기사·이슈 쪽으로 갔다
    const isCase = (c: ClaimPrecedent) => c.source_kind === 'FTC' || c.source_kind === 'COURT' || !c.source_kind
    const precedents = linked.filter(isCase).sort((a, b) => Number(a.relation === 'same_type_reference') - Number(b.relation === 'same_type_reference'))
    const related_issues = linked.filter((c) => !isCase(c))
    return {
      claim_id: id,
      location: e.location,
      mark,
      claim_text: s.claim_quote,
      claim_tags: e.claim_tags ?? [],
      claim_group: s.claim_group,
      review_kind: s.law_basis?.length || s.law_frames?.length ? 'legal' : 'context',
      gist: s.legal_review?.applies?.trim() || explanation[0] || '',
      legal_more: [s.legal_review?.materiality, s.legal_review?.exceptions_and_limits].filter((x): x is string => !!x?.trim()),
      ai_verdict: aiVerdict,
      verdict: ov?.verdict ?? aiVerdict,
      override: ov,
      // AI의 판단 이유는 문장들이 이어져야 뜻이 통하므로 첫 문장만 자르지 않고 전부 보여 준다
      reason: e.reason ?? explanation.join(' '),
      reason_detail: humanize(s.explanation, labels),
      consumer_impression_summary:
        s.consumer_reading ?? e.consumer_impression_summary ?? explanation.slice(0, 2).join(' '),
      key_questions: s.reviewer_actions.slice(0, 3).map((a) => {
        const x = splitAction(a)
        return (x.key ? `${labels[x.key] ?? x.key}: ` : '') + humanize(x.text, labels)
      }),
      // 답변 반영: 이 쟁점의 사실 전제(premise)가 답변 계열일 때만. 상품 정보·다른 질문의 답을 이어 붙이지 않는다 (company 흐름)
      requester_answer: ai?.company
        ? (s.premise && ANSWERED.has(s.premise.status) && s.premise.text ? { text: s.premise.text, verified: false, evidence_attached: false } : undefined)
        : answerText ? { text: answerText, verified: false, evidence_attached: false } : undefined,
      required_evidence:
        e.required_evidence ?? conds.filter((c) => c.state !== 'provided').map((c) => c.label),
      keep_if: s.keep_if ?? e.keep_if,
      suggested_copy: s.suggested_copy ?? e.suggested_copy ?? null,
      precedents,
      related_issues,
      precedent_search_status: op?.precedent_search_status,
      legal_quotes: s.law_basis,
      guidelines: s.guidelines ?? e.guidelines ?? [],
      law_frames: s.law_frames,
    }
  })

  const counts: Record<Verdict4, number> = { FIX: 0, SUBSTANTIATE: 0, CHECK: 0, OK: 0 }
  for (const c of claims) counts[c.verdict] += 1
  const overall = claims.reduce<Verdict4>(
    (worst, c) => (VERDICT[c.verdict].order < VERDICT[worst].order ? c.verdict : worst),
    claims.length ? 'OK' : 'CHECK',
  )

  const unverified = [
    ...claims
      .filter((c) => c.requester_answer)
      .map((c) => `${c.claim_id} “${c.claim_text}”의 조건은 요청자 답변·자료에만 의존 (AI 미검증)`),
    ...conds
      .filter((c) => c.state === 'explicit_unknown')
      .map((c) => `‘${c.label}’은 요청자가 ‘아직 모름’으로 답함`),
    ...conds.filter((c) => c.state === 'missing').map((c) => `‘${c.label}’은 광고·답변 어디에도 없음`),
  ]
  return {
    overall_status: overall,
    summary_counts: counts,
    claims,
    unverified_assumptions: unverified,
    disclaimer: DISCLAIMER,
    target: r.presentation?.target,
    precedent_search_status: op?.precedent_search_status,
  }
}

/** 마케팅 상단 한 줄: “실증 자료 필요 1건 · 확인 필요 1건” */
/** 쟁점이 없을 때 문구 (CORE-03: 근거 없는 쟁점은 만들지 않음) */
export function statusLine(res: ReviewResult) {
  const parts = (['FIX', 'SUBSTANTIATE', 'CHECK'] as Verdict4[])
    .filter((v) => res.summary_counts[v])
    .map((v) => `${VERDICT[v].label} ${res.summary_counts[v]}건`)
  return parts.length
    ? parts.join(' · ')
    : res.claims.length
      ? '고칠 표현이 없습니다. 그대로 진행해도 됩니다'
      : '확인할 쟁점을 찾지 못했습니다'
}
