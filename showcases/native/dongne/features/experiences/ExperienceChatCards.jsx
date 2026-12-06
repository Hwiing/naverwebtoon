import { useId, useState } from 'react'
import { ExperienceCards } from './ExperienceContent.jsx'

const initialCount = 3

export default function ExperienceChatCards({ rows = [], answerCards, onSelect, detailLinkState }) {
  const [expanded, setExpanded] = useState(false)
  const listId = useId()
  if (!rows.length) return null
  return <div className="assistant-results">
    <div id={listId}>
      <ExperienceCards rows={expanded ? rows : rows.slice(0, initialCount)} answerCards={answerCards} onSelect={onSelect} detailLinkState={detailLinkState} compact />
    </div>
    {rows.length > initialCount && <button type="button" className="assistant-results-toggle" aria-expanded={expanded} aria-controls={listId} onClick={() => setExpanded(value => !value)}>
      {expanded ? '접기' : `나머지 ${rows.length - initialCount}개 더 보기`}<span aria-hidden="true">{expanded ? '−' : '+'}</span>
    </button>}
  </div>
}
