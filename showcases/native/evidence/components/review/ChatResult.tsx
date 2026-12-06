import PrecedentCitation from './PrecedentCitation'
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent, type KeyboardEvent as RKeyboardEvent } from 'react'
import { ArrowUpRight, ChevronDown, FileText, Paperclip, Send, X } from 'lucide-react'
import { answerQuestions, CHAT_FILE_ACCEPT, CHAT_FILE_MAX, checkChatFiles, sendChat } from '../../api'
import { statusLine, toReviewResult } from '../../api/result'
import type { AdImage, ClaimPrecedent, Review, ReviewClaim } from '../../api/types'
import { AdCanvas, ImageLightbox } from './AdCanvas'
import AdCopy from './AdCopy'
import { be } from '../../api/backend'
import { needsReviewAnswers, readableScopes } from '../../api/reviewPresentation'
import type { TextStructure } from '../../api/textStructure'
import WorkActions from './WorkActions'
import LawFrames from './LawFrames'
import OcrReviewFooter from './OcrReviewFooter'
import { ErrorBox, VerdictTag } from '../ui'
import './chatResult.css'

/* 마케팅 담당자 결과 화면 · 대화형 (Storybook '후보/대화형 결과 화면' C안을 옮긴 것)
   광고 | 쟁점 | 대화 3열. 결과(쟁점)는 항상 화면에 남고, 대화는 질문에 답하고 결과를 찾아가는 길이다.
   - 질문은 한 번에 하나. 답은 직접 쓰거나 '아직 모름'. 마지막 답을 보내면 다시 분석 (기존 answerQuestions 계약 그대로)
   - 대화의 '쟁점 N'을 누르면 그 쟁점을 열고 광고·쟁점의 번호에 링이 두 번 번진다 (연결선 없음)
   - 수정본은 대화에서 바로 재검토하지 않고 하단 '수정 후 재검토'로 새 검토를 만든다 (POL-015·042)
   - 분석 중은 단일 로딩 (POL-018). 검토 담당자 화면은 기존 AiResult를 쓴다
   - 대화는 화면 오른쪽에 붙은 사이드바. 결과가 나온 뒤에도 자가검토 완료 전까지 계속 물을 수 있다 */

export type Mode = 'running' | 'ask' | 'result'
const PREC_SHOWN = 2

export default function ChatResult({ r, onChange, onCase }: {
  r: Review; onChange: () => void; onCase?: (caseId: string, similarityReason: string, difference: string) => void
}) {
  const ai = r.ai!
  const mode: Mode = ai.status === 'queued' || ai.status === 'running' ? 'running' : needsReviewAnswers(ai.status, ai.result?.questions?.length) ? 'ask' : 'result'
  const res = useMemo(() => toReviewResult(r), [r])
  const claims = mode === 'result' ? res.claims : []
  const [active, setActive] = useState(1)
  const dots = useRef<Record<number, HTMLElement | null>>({})
  const nums = useRef<Record<number, HTMLElement | null>>({})

  // 채팅의 '쟁점 N' → 쟁점을 열고 번호를 깜빡여 위치를 알려 준다
  const jump = (n: number) => {
    setActive(n)
    requestAnimationFrame(() => {
      dots.current[n]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      for (const el of [dots.current[n], nums.current[n]]) {
        if (!el) continue
        el.classList.remove('crx-flash'); void el.offsetWidth; el.classList.add('crx-flash')
      }
    })
  }

  return (
    <>
      {ai.error && <ErrorBox message={ai.error} />}
      {/* 판정 줄과 뜻이 겹치는 진행 상태는 빼고, 판정만으로는 알 수 없는 '검토를 끝내지 못한 범위'가 있을 때만 알린다 */}
      {mode === 'result' && ai.company && (ai.company.status === 'review_incomplete' || ai.company.unreviewed_scope.length > 0) && (
        <p className="crx-status">{ai.company.status_label}{ai.company.unreviewed_scope.length > 0 && ` · 미검토: ${readableScopes(ai.company.unreviewed_scope).join(', ')}`}</p>
      )}

      {mode === 'result' && (
        <p className="crx-status"><VerdictTag value={res.overall_status} /><span>{statusLine(res)}</span></p>
      )}
      <div className="crx">
        <AdColumn r={r} claims={claims} active={active} onSelect={setActive} setDot={(n, el) => { dots.current[n] = el }} onChange={onChange} />

        <section className="crx-claims">
          {mode !== 'result' ? (
            <div className="crx-wait">
              <span className="crx-wait-line" /><span className="crx-wait-line short" /><span className="crx-wait-line" />
              <p>{mode === 'ask' ? '오른쪽 질문에 답하면 쟁점별 결과가 여기에 나옵니다.' : '분석이 끝나면 쟁점별 결과가 여기에 나옵니다.'}</p>
            </div>
          ) : !claims.length ? (
            <p className="crx-empty">선례로 뒷받침할 쟁점을 찾지 못했습니다. 쟁점이 없다는 것이 적법하다는 뜻은 아닙니다.</p>
          ) : (
            <ol className="crx-list">
              {claims.map((c, i) => (
                <ClaimRow key={c.claim_id} c={c} n={i + 1} open={active === i + 1} onOpen={() => setActive(i + 1)} setNum={(el) => { nums.current[i + 1] = el }} onCase={onCase} />
              ))}
            </ol>
          )}
          {mode === 'result' && <p className="crx-disclaimer">{res.disclaimer}</p>}
        </section>

        <Chat key={`${r.reviewId}:${ai.status}:${ai.result?.questions?.map(q => q.key).join()}`} r={r} mode={mode} claims={claims} onJump={jump} onChange={onChange} />
      </div>
      {mode === 'result' && <WorkActions r={r} onChange={onChange} />}
    </>
  )
}

/* ---------- 추출 문구도 문구 검토와 같은 원고·쟁점 표시를 사용한다 ---------- */
function AdColumn({ r, claims, active, onSelect, setDot, onChange }: {
  r: Review; claims: ReviewClaim[]; active: number; onSelect: (n: number) => void; setDot: (n: number, el: HTMLElement | null) => void; onChange: () => void
}) {
  const ai = r.ai!
  const [view, setView] = useState<'image' | 'text'>('text')
  const [zoom, setZoom] = useState<AdImage|null>(null)
  const [structure, setStructure] = useState<TextStructure|null>(null)
  const imageIds = (r.images?.length ? r.images : r.image ? [r.image] : []).map(i=>i.imageId).filter((id):id is string=>!!id).join(',')
  useEffect(()=>{
    let current=true
    setStructure(null)
    if (imageIds) Promise.all(imageIds.split(',').map(id=>be.imageOcr(r.reviewId,id))).then(values=>{
      if(current && values.every(v=>v.text_structure?.basis==='MODEL_OBSERVATION')) setStructure({basis:'MODEL_OBSERVATION',blocks:values.flatMap(v=>v.text_structure!.blocks)})
    }).catch(()=>{})
    return()=>{current=false}
  },[r.reviewId,imageIds,ai.input.ad])
  const marks = claims.map((c, i) => ({ term: c.claim_text, n: i + 1 }))
  const imageMarks = claims.map((c, i) => ({ n: i + 1, region: r.imageMarks?.find((m) => m.n === c.mark)?.region }))
  return (
    <><section className="crx-ad" aria-label="광고 원고">
      <div className="crx-ad-head"><h2>광고 원고</h2>{r.image && <div className="fmt-seg fmt-seg-sm" role="tablist" aria-label="광고 원고 보기">
        <button type="button" role="tab" aria-selected={view === 'text'} className={view === 'text' ? 'on' : ''} disabled={!ai.input.ad} onClick={() => setView('text')}>추출 문구</button>
        <button type="button" role="tab" aria-selected={view === 'image'} className={view === 'image' ? 'on' : ''} onClick={() => setView('image')}>원본 이미지</button>
      </div>}</div>
      {r.image && (view === 'image' || !ai.input.ad) ? (
        (r.images?.length ? r.images : [r.image]).map((image, i) => <AdCanvas key={image.url} image={image} marks={i === 0 ? imageMarks : []} active={active} onSelect={onSelect} setRef={i === 0 ? setDot : () => {}} onZoom={()=>setZoom(image)} />)
      ) : (
        <AdCopy text={ai.input.ad} structure={structure} label={r.image ? '추출된 광고 문구' : '입력한 광고 문구'} marks={marks} active={active} onSelect={onSelect} setRef={setDot}/>
      )}
      {r.image && view==='text' && ai.input.ad && <OcrReviewFooter r={r} onChange={onChange}/>}
    </section>{zoom && <ImageLightbox image={zoom} onClose={()=>setZoom(null)}/>}
    </>
  )
}

/* ---------- 쟁점: 한 줄 목록, 선택한 것만 펼침. 중심은 수정 방향, 문구는 예시 ---------- */
function ClaimRow({ c, n, open, onOpen, setNum, onCase }: {
  c: ReviewClaim; n: number; open: boolean; onOpen: () => void; setNum: (el: HTMLElement | null) => void
  onCase?: (caseId: string, similarityReason: string, difference: string) => void
}) {
  const fix = c.verdict === 'FIX'
  const keep = c.keep_if ?? (c.required_evidence[0] ? `${c.required_evidence[0]}이(가) 있으면 그대로 써도 됩니다.` : '')
  return (
    <li className={`crx-claim ${open ? 'on' : ''}`} onClick={onOpen}>
      <div className="crx-row">
        <span className="crx-num" ref={setNum}>{n}</span>
        <span className="crx-q">“{c.claim_text}”</span>
        {c.requester_answer && <span className="crx-chip">답변 반영</span>}
        <VerdictTag value={c.verdict} />
      </div>
      {open && (
        <div className="crx-body">
          <p className="crx-k">판단 이유</p>
          <p className="crx-why">{c.reason_detail ?? c.reason}</p>
          {c.key_questions.length > 0 && <><p className="crx-k">확인할 사항</p><ul className="crx-todo">{c.key_questions.map((q, i) => <li key={i}>{q}</li>)}</ul></>}
          {c.verdict !== 'OK' && keep && <>
            <p className="crx-k">{fix ? '수정 방향' : '그대로 쓰려면'}</p>
            <p className="crx-dir">{keep}</p>
          </>}
          {fix && c.suggested_copy && <p className="crx-ex"><span>예시</span>“{c.suggested_copy}”</p>}
          {!fix && c.verdict !== 'OK' && c.required_evidence.length > 0 && (
            <ul className="crx-todo">{c.required_evidence.map((t) => <li key={t}>{t}</li>)}</ul>
          )}
          {c.law_frames && c.law_frames.length > 0 && <LawFrames frames={c.law_frames} />}
          {c.precedents.length > 0
            ? <Precs list={c.precedents} onCase={onCase} />
            : c.verdict !== 'OK' && <p className="crx-none">{c.precedent_search_status === 'unavailable'
              ? '선례 검색에 연결할 수 없어 비교 사례가 표시되지 않았습니다.'
              : c.precedent_search_status === 'partial_retrieval'
                ? '선례 검색이 일부 완료되지 않아 비교 사례가 누락됐을 수 있습니다.'
                : '직접 비교할 선례는 없습니다. 위 판단은 심사지침 기준입니다.'}</p>}
          {/* 판단 틀이 있으면 요건마다 근거 원문이 붙으므로, 문서명만 나열하던 줄은 틀이 없는 검토에만 둔다 */}
          {!c.law_frames?.length && c.legal_quotes && c.legal_quotes.length > 0 && <details onClick={e => e.stopPropagation()}><summary>법령 원문 근거</summary>{c.legal_quotes.map((q, i) => <blockquote key={i}><b>{q.label}</b><p>{q.quote}</p></blockquote>)}</details>}
          {!c.law_frames?.length && c.guidelines.length > 0 && <p className="crx-basis">법령 근거 · {c.guidelines.join(' · ')}</p>}
        </div>
      )}
    </li>
  )
}

/** 심결례: 앞 2건만 펼치고 나머지는 더보기 (AI가 최대 5건). 접힌 건은 사건명·연도만 미리 보인다 */
function Precs({ list, onCase }: {
  list: ClaimPrecedent[]; onCase?: (caseId: string, similarityReason: string, difference: string) => void
}) {
  const [more, setMore] = useState(false)
  const rest = list.slice(PREC_SHOWN)
  return (
    <div className="crx-precs" onClick={(e) => e.stopPropagation()}>
      <p className="crx-precs-title">비슷한 심결례 <span>{list.length}</span></p>
      {(more ? list : list.slice(0, PREC_SHOWN)).map((p) => <PrecCard key={p.decision_no} p={p} onCase={onCase} />)}
      {rest.length > 0 && (more
        ? <button type="button" className="crx-more" onClick={() => setMore(false)}>접기<ChevronDown size={13} className="rotate-180" /></button>
        : <button type="button" className="crx-more" onClick={() => setMore(true)}>
            <span>나머지 {rest.length}건 더보기</span>
            <small>{rest.map((p) => `${p.title.split(/의 |에 대한/)[0]} ${p.date.slice(0, 4)}`).join(' · ')}</small>
            <ChevronDown size={13} />
          </button>)}
    </div>
  )
}

export function PrecCard({ p, onCase }: {
  p: ClaimPrecedent; onCase?: (caseId: string, similarityReason: string, difference: string) => void
}) {
  return (
    <article className="crx-prec">
      <header>
        <p className="crx-prec-who">{p.title}<span>{p.date} · {p.decision_no}</span></p>
        {p.validation_status === 'UNVERIFIED' && <span className="vd-unv">PM 구조화 후보 · 법률 인용 미검증</span>}
        {p.pm_case_id && onCase && <button type="button" className="crx-more" onClick={() => onCase(p.pm_case_id!, p.summary ?? '', p.difference ?? '')}>사건 상세</button>}
        {p.source_url ? <a href={p.source_url} target="_blank" rel="noreferrer">의결서 원문<ArrowUpRight size={12} /></a> : <span className="crx-nolink">원문 링크 없음</span>}
      </header>
      {(p.ad_source || p.case_ad_excerpt) && <p className="crx-prec-ad"><PrecedentCitation precedent={p} field="ad" /></p>}
      {(p.quote_source || p.reasoning_excerpt) && <details className="crx-prec-diff">
        <summary>{p.quote_source ? '판단 원문' : '판단 발췌'}</summary>
        <PrecedentCitation precedent={p} field="reason" />
      </details>}
      {p.summary && <p className="crx-prec-sum"><span className="vd-sum">요약</span>{p.summary}</p>}
      {p.difference && <p className="crx-prec-diff"><b>이 광고와 다른 점</b>{p.difference}</p>}
    </article>
  )
}

/* ---------- 대화 사이드바 너비: 왼쪽 가장자리를 끌거나 ←/→ 키로 조절. 브라우저에 기억 ---------- */
/* 대화 사이드바 너비: 320px ~ 상한. 상한은 640px, 화면 너비의 40%, '본문이 620px 이상 남는 너비' 중 가장 작은 값.
   창 크기가 바뀌면 다시 맞춘다 → 본문(광고·쟁점)이 경계를 넘지 않는다 */
const DOCK_MIN = 320, DOCK_MAX = 640, DOCK_RATIO = 0.4, MAIN_MIN = 620, DOCK_KEY = 'adchecky.dockWidth'
const dockMax = () => {
  const side = document.querySelector('.side')?.getBoundingClientRect().width ?? 0
  return Math.max(DOCK_MIN, Math.min(DOCK_MAX, window.innerWidth * DOCK_RATIO, window.innerWidth - side - MAIN_MIN))
}
const clampDock = (w: number) => Math.round(Math.min(dockMax(), Math.max(DOCK_MIN, w)))
/* onTooNarrow: 최소 너비(320)보다 56px 넘게 더 좁게 끌면 호출 — 검토 상세에서는 별도 창으로 분리 (2026-11-30) */
export function useDockWidth(onTooNarrow?: () => void) {
  const [w, setW] = useState(() => clampDock(Number(localStorage.getItem(DOCK_KEY)) || 380))
  useEffect(() => {
    const fit = () => setW((x) => clampDock(Number(localStorage.getItem(DOCK_KEY)) || x))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--dock-w', `${w}px`)
    return () => { root.style.removeProperty('--dock-w') }
  }, [w])
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    document.body.classList.add('crx-resizing')
    const up = () => { setW((x) => { localStorage.setItem(DOCK_KEY, String(x)); return x }); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); document.body.classList.remove('crx-resizing') }
    function move(ev: PointerEvent) {
      const raw = window.innerWidth - ev.clientX
      if (onTooNarrow && raw < DOCK_MIN - 56) { up(); onTooNarrow(); return }
      setW(clampDock(raw))
    }
    el.addEventListener('pointermove', move); el.addEventListener('pointerup', up)
  }
  const onKeyDown = (e: RKeyboardEvent<HTMLDivElement>) => {
    const step = (d: number) => { e.preventDefault(); setW((x) => { const v = clampDock(x + d); localStorage.setItem(DOCK_KEY, String(v)); return v }) }
    if (e.key === 'ArrowLeft') step(20)
    if (e.key === 'ArrowRight') step(-20)
  }
  return { w, max: Math.round(dockMax()), onPointerDown, onKeyDown, reset: () => { localStorage.removeItem(DOCK_KEY); setW(clampDock(380)) } }
}

/* ---------- 대화 ---------- */
type Msg = { who: 'ai' | 'me'; text: string; block?: string; files?: string[]; refs?: { n: number; c: ReviewClaim }[] }

export function Chat({ r, mode, claims, onJump, onChange }: { r: Review; mode: Mode; claims: ReviewClaim[]; onJump: (n: number) => void; onChange: () => void }) {
  const ai = r.ai!
  const questions = ai.result?.questions ?? []
  const prior = ai.input.answers ?? {}
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [pending, setPending] = useState<{ text: string; files: string[] } | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [draftFiles, setDraftFiles] = useState<Record<string, string[]>>({})
  const [over, setOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const closed = mode === 'result' && !!r.selfCheck
  const answers = mode === 'ask' ? draft : prior
  const current = mode === 'ask' ? questions.find((q) => !draft[q.key]?.trim()) : undefined

  const thread: Msg[] = [{ who: 'me', text: `${r.title} 검토를 요청했어요.`, files: r.image?.name ? [r.image.name] : undefined }]
  thread.push(...(ai.dialogue ?? []).map(m => ({ who: m.who, text: m.text, block: m.block, files: m.files })))
  for (const q of questions) {
    if (!answers[q.key] && q !== current) continue
    if (!(ai.dialogue ?? []).some(m => m.who === 'ai' && m.text.includes(q.question))) thread.push({ who: 'ai', text: q.question })
    if (answers[q.key]) thread.push({ who: 'me', text: answers[q.key], files: draftFiles[q.key] })
  }
  if (mode === 'result') {
    const risky = claims.map((c, i) => ({ n: i + 1, c })).filter(({ c }) => c.verdict !== 'OK')
    thread.push({ who: 'ai', text: risky.length ? '검토를 마쳤어요. 아래 쟁점을 눌러 확인하고, 궁금한 점은 편하게 물어보세요.' : claims.length ? '고칠 표현을 찾지 못했어요. 궁금한 점은 물어보세요.' : '선례로 뒷받침할 쟁점을 찾지 못했어요. 궁금한 표현을 적어 주세요.', refs: risky })
    for (const m of r.chat ?? []) thread.push({ who: m.who, text: m.text, files: m.files, refs: m.claims?.filter((n) => claims[n - 1]).map((n) => ({ n, c: claims[n - 1] })) })
    if (pending) thread.push({ who: 'me', text: pending.text, files: pending.files })
    if (r.selfCheck) thread.push({ who: 'ai', text: '자가검토를 완료해 대화를 닫았어요. 고친 원고는 ‘수정 후 재검토’로 올려 주세요.' })
  }

  // 파일 고르기·끌어 놓기 → 형식·크기·개수를 바로 확인하고 입력창 위에 붙인다
  const addFiles = (list: FileList | null) => {
    if (mode === 'ask') { setErr('추가 질문에는 글로 답해 주세요. 첨부 자료는 결과 대화에서 보낼 수 있습니다.'); return }
    if (!list?.length) return
    const next = [...files, ...[...list].filter((f) => !files.some((x) => x.name === f.name && x.size === f.size))]
    try { checkChatFiles(next); setFiles(next); setErr(null) } catch (e) { setErr(e instanceof Error ? e.message : '파일을 붙이지 못했습니다.') }
  }
  const answer = async (value: string, attached: File[] = []) => {
    const names = attached.map((f) => f.name)
    const v = value.trim() || (names.length ? '자료를 첨부했어요.' : '')
    if (!current || !v) return
    const next = { ...draft, [current.key]: v }
    const nextFiles = names.length ? { ...draftFiles, [current.key]: names } : draftFiles
    setDraft(next); setDraftFiles(nextFiles); setText(''); setFiles([]); setErr(null)
    if (questions.every((q) => next[q.key]?.trim())) {
      // 답변 API는 글자만 받으므로 첨부 이름을 답 끝에 적어 보낸다 (파일 업로드 엔드포인트는 백엔드 협의)
      const payload = Object.fromEntries(Object.entries(next).map(([k, t]) => [k, nextFiles[k] ? `${t}\n(첨부: ${nextFiles[k].join(', ')})` : t]))
      setBusy(true)
      try { await answerQuestions(r.reviewId, payload); onChange() } catch (e) { setErr(e instanceof Error ? e.message : '답변을 보내지 못했습니다.'); setDraft({}) } finally { setBusy(false) }
    }
  }
  // 결과가 나온 뒤에도 자가검토 완료 전까지는 계속 묻고 답한다
  const ask = async (value: string, attached: File[] = []) => {
    const t = value.trim()
    if (!t && !attached.length) return
    setText(''); setFiles([]); setErr(null); setPending({ text: t, files: attached.map((f) => f.name) }); setBusy(true)
    try { await sendChat(r.reviewId, t, attached); onChange() } catch (e) { setErr(e instanceof Error ? e.message : '보내지 못했습니다.') } finally { setBusy(false); setPending(null) }
  }
  const submit = (v: string) => (mode === 'result' ? ask(v, files) : answer(v, files))
  const loading = mode === 'running' || busy
  const dock = useDockWidth()

  return (
    <aside className={`crx-dock ${over ? 'is-drop' : ''}`}
      onDragOver={(e) => { if (!closed && !loading && e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true) } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false) }}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!closed && !loading) addFiles(e.dataTransfer.files) }}
      aria-label="애드체키 대화">
      <div className="crx-resize" role="separator" aria-orientation="vertical" aria-label="대화창 너비 조절" aria-valuemin={DOCK_MIN} aria-valuemax={dock.max} aria-valuenow={dock.w}
        tabIndex={0} onPointerDown={dock.onPointerDown} onKeyDown={dock.onKeyDown} onDoubleClick={dock.reset} title="끌어서 너비 조절 · 두 번 누르면 원래대로" />
      <div className="crx-chat-head"><img src="/naverwebtoon/service-assets/evidence/brand/blue-mint/adchecky-symbol.svg" alt="애드체키" /></div>
      <div className="crx-thread">
        {thread.map((m, i) => (
          <div key={i} className={`crx-msg ${m.who}`}>
            {m.text && <p>{m.text}</p>}
            {m.block && <CopyBlock text={m.block} />}
            {m.files?.map((f) => <span key={f} className="crx-file"><FileText size={12} />{f}</span>)}
            {m.refs && m.refs.length > 0 && (
              <ul className="crx-refs">
                {m.refs.map(({ n, c }) => (
                  <li key={n}>
                    <button type="button" onClick={() => onJump(n)}>쟁점 {n}</button>
                    <span>“{c.claim_text}”</span>
                    <VerdictTag value={c.verdict} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        {mode === 'ask' && current && !busy && (
          <div className="crx-quick"><button type="button" onClick={() => answer('아직 모름')}>아직 모름</button></div>
        )}
        {loading && (
          <div className="crx-msg ai crx-loading" role="status" aria-live="polite">
            <span className="crx-dots"><i /><i /><i /></span>
            <p>{mode === 'result' ? '답변을 쓰고 있어요' : busy || Object.keys(prior).length ? '답변을 반영해 다시 보고 있어요' : '광고를 읽고 관련 법령과 선례를 찾고 있어요'}</p>
          </div>
        )}
        {err && <ErrorBox message={err} />}
      </div>

      {over && <div className="crx-drop" aria-hidden><Paperclip size={20} />여기에 놓으면 첨부돼요</div>}
      {closed ? (
        <p className="crx-after">자가검토를 완료한 검토예요. 고친 원고는 아래 ‘수정 후 재검토’로 올려 주세요.</p>
      ) : (
        <form className={`crx-composer ${loading ? 'is-busy' : ''}`} onSubmit={(e) => { e.preventDefault(); submit(text) }}>
          {files.length > 0 && (
            <ul className="crx-attach">
              {files.map((f) => (
                <li key={f.name + f.size}><FileText size={13} /><span>{f.name}</span><small>{fmtSize(f.size)}</small>
                  <button type="button" aria-label={`${f.name} 빼기`} onClick={() => setFiles(files.filter((x) => x !== f))}><X size={12} /></button></li>
              ))}
            </ul>
          )}
          <textarea rows={2} maxLength={1500} value={text} disabled={loading || (mode === 'ask' && !current)} onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(text) } }}
            placeholder={mode === 'running' ? '분석이 끝나면 물어볼 수 있어요' : busy ? '답변을 쓰고 있어요' : mode === 'ask' ? '답을 적어 주세요' : '쟁점이나 고칠 방법을 물어보세요'} />
          <div className="crx-composer-bar">
            <input ref={fileRef} type="file" hidden multiple accept={CHAT_FILE_ACCEPT} onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
            <button type="button" className="crx-clip" aria-label="파일 첨부" title={`자료 첨부 · 이미지·PDF·워드·엑셀, 한 번에 ${CHAT_FILE_MAX}개까지`}
              disabled={loading || mode === 'ask' || files.length >= CHAT_FILE_MAX} onClick={() => fileRef.current?.click()}><Paperclip size={16} /></button>
            <button type="submit" className="crx-send" aria-label="보내기" disabled={loading || (!text.trim() && !files.length)}><Send size={15} /></button>
          </div>
        </form>
      )}
    </aside>
  )
}

/** 그대로 복사해 붙여 넣는 본문 (T리걸넷 등록 문안) */
function CopyBlock({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) }).catch(() => {})
  return (
    <div className="crx-block">
      <pre>{text}</pre>
      <button type="button" onClick={copy}>{copied ? '복사했어요' : '문안 복사'}</button>
    </div>
  )
}

const fmtSize = (b: number) => (b < 1024 * 1024 ? `${Math.max(1, Math.round(b / 1024))}KB` : `${(b / 1024 / 1024).toFixed(1)}MB`)
