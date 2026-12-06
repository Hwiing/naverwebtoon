import { AlertTriangle, Check, HelpCircle, Minus } from 'lucide-react'
import type { LawBasisRow, LawFrame, LawFrameElement } from '../../api/types'

/* 판단 틀: 이 표현이 해당하는 부당 광고 유형(예: 기만)의 요건을 하나씩 보여 준다.
   요건별 답은 AI가, 결론(문제 없음/요건 모두 해당/확인 필요)은 코드가 정한다.
   근거 법령은 요건마다 지정된 절 안의 원문만 붙는다. */

const CONCLUSION_CLS: Record<LawFrame['conclusion'], string> = {
  risk: 'crx-frame-risk',
  open: 'crx-frame-open',
  clear: 'crx-frame-clear',
}

/** 요건 한 줄의 상태: 문제 쪽(경고) / 확인 필요 / 문제 아님 / 해당 없음 */
function stateOf(e: LawFrameElement): 'problem' | 'unknown' | 'fine' | 'na' {
  if (e.answer === 'unknown') return 'unknown'
  if (e.answer === 'not_applicable') return 'na'
  return e.problem ? 'problem' : 'fine'
}

const ICON = { problem: AlertTriangle, unknown: HelpCircle, fine: Check, na: Minus }

export default function LawFrames({ frames }: { frames: LawFrame[] }) {
  return (
    <>
      {frames.map((f) => (
        <section
          key={f.frame_id}
          className="crx-frame"
          onClick={(e) => e.stopPropagation()}
        >
          <header className="crx-frame-head">
            <p className="crx-k">법령 기준 · {f.label}</p>
            {f.basis_label && <span className="crx-frame-basis">{f.basis_label}</span>}
          </header>
          <p className={`crx-frame-sum ${CONCLUSION_CLS[f.conclusion]}`}>
            <b>{f.conclusion_label}</b>
            {f.conclusion_text}
          </p>
          <ol className="crx-reqs">
            {f.elements.map((e) => {
              const state = stateOf(e)
              const Icon = ICON[state]
              const deciding = f.conclusion === 'open' && f.open_elements.includes(e.element_id)
              return (
                <li key={e.element_id} className={`crx-req is-${state}`}>
                  <span className="crx-req-mark" aria-hidden>
                    <Icon size={12} strokeWidth={2.5} />
                  </span>
                  <div className="crx-req-body">
                    <p className="crx-req-q">
                      {e.question}
                      {deciding && <span className="crx-req-key">판단 보류 사유</span>}
                    </p>
                    <p className="crx-req-a">
                      <b>{e.answer_label}</b>
                      {e.reason}
                    </p>
                    {e.law_basis.length > 0 && <LawSources rows={e.law_basis} />}
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </>
  )
}

/** 구체 기준(세부심사지침·조문)을 먼저, 일반원칙·정의·목적은 뒤에 둔다 */
const KIND_ORDER = ['criteria', 'provision', 'principle', 'definition', 'scope']
const rank = (r: LawBasisRow) => {
  const i = KIND_ORDER.indexOf(r.section_kind ?? '')
  return i < 0 ? KIND_ORDER.length : i
}

/** 근거 원문: 접힌 상태에서는 가장 구체적인 문단 이름만, 펼치면 원문 전체 */
function LawSources({ rows: given }: { rows: LawBasisRow[] }) {
  const rows = [...given].sort((a, b) => rank(a) - rank(b))
  const more = rows.length > 1 ? ` 외 ${rows.length - 1}` : ''
  return (
    <details className="crx-req-law">
      <summary>
        근거 · {rows[0].label}
        {more}
      </summary>
      {rows.map((r) => (
        <blockquote key={r.source_id}>
          <b>{r.label}</b>
          <p>{r.quote}</p>
        </blockquote>
      ))}
    </details>
  )
}
