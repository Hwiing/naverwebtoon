import type { ClaimPrecedent, OriginalQuoteSource } from '../../api/types'

function Location({ source }: { source: OriginalQuoteSource }) {
  const label = source.page == null ? '법원 TXT' : `${source.page}쪽`
  return <small className="ml-1 text-muted" title={`${source.document_id} · ${source.source_id} · 0부터 시작, 끝 위치 제외`}>
    {label} · 문자 [{source.start}, {source.end})
  </small>
}

export default function PrecedentCitation({ precedent, field }: {
  precedent: ClaimPrecedent
  field: 'ad' | 'reason'
}) {
  const ad = field === 'ad'
  const source = ad ? precedent.ad_source : precedent.quote_source
  if (source) return <>“{source.text}” <Location source={source} /></>
  const excerpt = ad ? precedent.case_ad_excerpt : precedent.reasoning_excerpt
  if (!excerpt) return null
  const origin = ad ? precedent.expression_source : precedent.reasoning_source_kind
  const label = origin === 'case_database' ? '사례 DB 추출문' : origin === 'index_excerpt' ? '검색 색인 발췌' : '저장된 발췌'
  return <><small className="text-muted">{label} · 원문 위치 미확인 </small>{excerpt}</>
}
