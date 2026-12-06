// 짧은 광고는 포스터처럼, 긴 광고는 읽기 편한 크기로
export const posterSize = (t: string) => (t.length <= 24 ? 'poster-xl' : t.length <= 48 ? 'poster-lg' : 'poster-md')

/**
 * 광고 원고 위의 검토 표시.
 * - 민트 밑줄: 검토 표시가 붙은 표현 (선택하면 진해진다)
 * - 번호 점: 쟁점 번호. 선택한 쟁점은 로고 점과 같은 그라데이션으로 채워진다
 * setRef로 번호 점의 DOM을 넘기면 리본 연결선의 시작점으로 쓴다.
 */
/** 광고 원문에서 문제 표현을 하이라이트 */
export function MarkedText({ text, marks, active, onSelect, setRef, className = '' }: {
  text: string; marks: { term: string; n: number; kind?: string }[]; active: number
  onSelect: (n: number) => void; setRef?: (n: number, el: HTMLElement | null) => void; className?: string
}) {
  const valid = marks.filter((m) => m.term && text.includes(m.term))
  if (!valid.length) return <span className={className}>{text}</span>
  const re = new RegExp(`(${[...new Set(valid.map((m) => m.term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))].join('|')})`, 'g')
  const used = new Set<number>()
  return (
    <span className={className}>
      {text.split(re).map((part, i) => {
        const m = valid.find((x) => x.term === part && (x.kind === 'unsure' || !used.has(x.n)))
        if (!m) return <span key={i}>{part}</span>
        // 흐리게 읽힌 글자: 누르는 표시가 아니라 점선만 (2026-12-04, B3)
        if (m.kind === 'unsure') return <u key={i} className="mark-unsure" title="흐려서 원본 확인이 필요한 곳">{part}</u>
        used.add(m.n)
        return (
          <button key={i} type="button" onClick={() => onSelect(m.n)}
            className={`mark ${active === m.n ? 'mark-on' : ''}`} data-kind={m.kind}>
            {part}
            <span className="mark-dot" ref={(el) => setRef?.(m.n, el)}>{m.n}</span>
          </button>
        )
      })}
    </span>
  )
}
