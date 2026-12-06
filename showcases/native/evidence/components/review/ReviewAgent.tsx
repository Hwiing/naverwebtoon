import { needsReviewAnswers } from '../../api/reviewPresentation'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, Paperclip, X } from 'lucide-react'
import { answerQuestions, sendChat, checkChatFiles, CHAT_FILE_ACCEPT, failureText } from '../../api'
import type { ChatMessage, Review, ReviewClaim } from '../../api/types'
import { useDockWidth, type Mode } from './ChatResult'
import AgentWindowControl from './AgentWindowControl'
import './reviewAgent.css'

/* 에이전트 말풍선 (2026-11-30, 스토리북 agent-chat 시안): AI 쪽은 둥근 로고와 'Adchecky', 내 메시지는 보낸 시각 */
const Avatar = () => <span className="rw-agent-avatar" aria-hidden="true"><img src="/naverwebtoon/service-assets/evidence/brand/blue-mint/adchecky-symbol.svg" alt="" /></span>
const clock = (at?: string) => { const d = at ? new Date(at) : null; return d && !isNaN(+d) ? d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '' }
/** 질문 속 ‘광고 표현’을 위로 꺼내 보여 준다. 없으면 비운다 */
const quoteOf = (q: string) => q.match(/[‘'“"]([^’'”"]{2,60})[’'”"]/)?.[1] ?? ''

export type ReviewAgentActions = { answer?: (answers: Record<string, string>) => Promise<void>; chat?: (text: string, files: File[]) => Promise<void> }
/** AI가 대화 턴 실패 때 남기는 문장 (영어 내부 메시지 포함) → 화면에서는 한국어 한 줄로 */
const FAILED_TURN = /처리하지 못했습니다|중단됐습니다/
type SentAnswer = { at: number; round: number; keys: string; error?: string; sawRun: boolean; asked?: string[] }
/** 검토별 '보낸 답변' 기록 (화면 새로 고침 전까지) */
const PENDING = new Map<string, SentAnswer>()
/** 검토별로 답한 질문들 (보낸 시각과 함께). 실패해 질문 상태로 돌아가도 내 답변 앞에 질문이 남게 */
type AskedRound = { at: number; qs: string[]; pairs?: { q: string; a: string }[] }
const ASKED = new Map<string, AskedRound[]>()
/* 답한 질문·답은 새로고침해도 대화창에 남게 이 브라우저에 보관한다 (새 AI 흐름은 대화 기록에 내 답을 남기지 않음) */
const askedKey = (id: string) => `adchecky.asked.${id}`
const askedOf = (id: string): AskedRound[] => {
  if (!ASKED.has(id)) { try { ASKED.set(id, JSON.parse(localStorage.getItem(askedKey(id)) ?? '[]')) } catch { ASKED.set(id, []) } }
  return ASKED.get(id)!
}
const remember = (id: string, round: AskedRound) => {
  const next = [...askedOf(id), round]; ASKED.set(id, next)
  try { localStorage.setItem(askedKey(id), JSON.stringify(next.slice(-20))) } catch { /* 보관 못 해도 이번 화면에서는 보인다 */ }
}

export default function ReviewAgent({ r, mode, claims, onJump, onChange, actions, onProgress }: { r: Review; mode: Mode; claims: ReviewClaim[]; onJump: (n: number) => void; onChange: () => void; actions?: ReviewAgentActions; onProgress?: (answered: number) => void }) {
  const questions = r.ai!.result?.questions ?? []
  const [step, setStep] = useState(0), [drafts, setDrafts] = useState<Record<string, string>>({})
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), [submitted, setSubmitted] = useState(() => PENDING.has(r.reviewId))
  const [error, setError] = useState(''), [files, setFiles] = useState<File[]>([]), [more, setMore] = useState(false)
  const [detached, setDetached] = useState<Window | null>(null)
  // 보낸 답변 기록은 검토별로 밖에 둔다: 에이전트는 질문→분석 중→질문으로 바뀔 때마다 새로 만들어져 안의 상태가 사라진다
  const sent = useRef<SentAnswer | null>(PENDING.get(r.reviewId) ?? null)
  const lock = useRef(false), fileInput = useRef<HTMLInputElement>(null), thread = useRef<HTMLDivElement>(null)
  const detachRef = useRef<() => void>(() => {})
  const dock = useDockWidth(() => detachRef.current()), current = questions[step]
  const closed = !!r.selfCheck
  /* 쟁점 위 질문 띠의 남은 수 (2026-12-04): 답을 적은 질문 수를 알려 카운트다운한다. 지금 입력 중인 칸도 센다 */
  const answeredCount = questions.filter(q => ((q.key === current?.key ? text : drafts[q.key]) ?? '').trim()).length
  useEffect(() => { onProgress?.(answeredCount) }, [answeredCount, onProgress])
  const loading = busy || submitted || mode === 'running'
  const switchStep = (next: number) => { if (loading || !current) return; const saved = { ...drafts, [current.key]: text }; setDrafts(saved); setStep(next); setText(saved[questions[next].key] ?? '') }
  const submit = async () => {
    if (lock.current || loading || closed || (!text.trim() && !files.length)) return
    setError('')
    if (mode === 'ask') {
      if (!current) return
      const next = { ...drafts, [current.key]: text.trim() }; setDrafts(next)
      if (step < questions.length - 1) { setStep(step + 1); setText(next[questions[step + 1].key] ?? ''); return }
      const missing = questions.findIndex(q => !next[q.key]?.trim())
      if (missing >= 0) { setStep(missing); setText(next[questions[missing].key] ?? ''); return }
      lock.current = true; setBusy(true)
      try { const payload = Object.fromEntries(questions.map(q => [q.key, next[q.key]])); await (actions?.answer ? actions.answer(payload) : answerQuestions(r.reviewId, payload)); sent.current = { at: Date.now(), round: r.ai!.input.question_round ?? 0, keys: questions.map(q => q.key).join('|'), error: r.ai?.error ?? r.failureReason, sawRun: false, asked: questions.map(q => q.question) }; PENDING.set(r.reviewId, sent.current); remember(r.reviewId, { at: sent.current.at, qs: sent.current.asked ?? [], pairs: questions.map(q => ({ q: q.question, a: next[q.key] ?? '' })) }); setSubmitted(true); onChange() }
      catch (e) { setError(e instanceof Error ? e.message : '답변을 보내지 못했어요. 입력한 답변은 남아 있습니다.') }
      finally { lock.current = false; setBusy(false) }
      return
    }
    lock.current = true; setBusy(true)
    try { await (actions?.chat ? actions.chat(text.trim(), files) : sendChat(r.reviewId, text.trim(), files)); setText(''); setFiles([]); onChange() }
    catch (e) { setError(e instanceof Error ? e.message : '메시지를 보내지 못했어요.') }
    finally { lock.current = false; setBusy(false) }
  }
  const attach = (picked: FileList | null) => {
    if (!picked || mode !== 'result' || loading) return
    const next = [...files, ...Array.from(picked).filter(f => !files.some(old => old.name === f.name && old.size === f.size))]
    try { checkChatFiles(next); setFiles(next); setError('') } catch (e) { setError(e instanceof Error ? e.message : '첨부할 수 없는 파일입니다.') }
  }
  /* 대화창을 최소 너비보다 좁게 끌면 별도 창으로 (이미 분리돼 있으면 그대로) */
  detachRef.current = () => { if (!detached) popout() }
  const popout = () => {
    if (detached) { detached.close(); setDetached(null); return }
    const width = Math.min(440, outerWidth), left = screenX + outerWidth - width, top = screenY + outerHeight - innerHeight
    const win = window.open('', `adchecky-agent-${r.reviewId}`, `popup,width=${width},height=${innerHeight},left=${left},top=${top}`)
    if (!win) { setError('브라우저에서 새 창을 허용해 주세요.'); return }
    win.document.title = 'Adchecky · 검토 에이전트'
    document.querySelectorAll('link[rel=stylesheet],style').forEach(node => win.document.head.appendChild(node.cloneNode(true)))
    const style = win.document.createElement('style'); style.textContent = 'html,body{margin:0;height:100%;background:white}.rw-agent{position:fixed!important;inset:0!important;width:100%!important;height:100dvh!important;border:0!important}.rw-agent .crx-resize{display:none}'
    win.document.head.appendChild(style)
    win.addEventListener('beforeunload', () => setDetached(null), { once: true }); setDetached(win)
  }
  useEffect(() => {
    if (!detached) return
    const timer = window.setInterval(() => { if (detached.closed) setDetached(null) }, 250)
    return () => { window.clearInterval(timer); if (!detached.closed) detached.close() }
  }, [detached])
  useEffect(() => { thread.current?.scrollTo({ top: thread.current.scrollHeight }) }, [r.chat?.length, mode, step, busy])
  /* 답변을 보낸 뒤 반영을 기다리는 조회 (2026-12-02): 끝나는 조건과 상한을 둔다.
     이전에는 끝나는 조건이 없어 2초마다 검토·대화를 계속 불러왔다(실패해 '답변 대기'로 남으면 무한 조회) */
  useEffect(() => {
    if (!submitted) return
    const s = sent.current, st = r.ai?.status
    if (!s) return
    if (st === 'running' || st === 'queued') { s.sawRun = true; return }
    const keys = questions.map(q => q.key).join('|'), err = r.ai?.error ?? r.failureReason
    const moved = !needsReviewAnswers(st, questions.length) || (r.ai?.input.question_round ?? 0) > s.round || keys !== s.keys
    // 보낸 뒤에 끝난 실행이 오류를 남겼으면 실패(같은 문장의 오류가 반복돼도 알아본다)
    const endedAfter = ((r.ai as { finished_at?: number } | undefined)?.finished_at ?? 0) * 1000 > s.at
      // 대화 턴 실패는 finished_at을 바꾸지 않고 대화 기록에 실패 메시지만 남긴다 → 보낸 뒤에 달린 AI 실패 메시지로도 알아본다
      || (r.ai?.dialogue ?? []).some(m => m.who === 'ai' && /처리하지 못했습니다|중단됐습니다/.test(m.text) && Date.parse(m.at.replace(/([+-]\d\d)(\d\d)$/, '$1:$2')) > s.at)
    const failedTurn = (!!err && (err !== s.error || endedAfter)) || (s.sawRun && !moved)
    if (moved && !failedTurn) { PENDING.delete(r.reviewId); setSubmitted(false); return }
    if (failedTurn) { PENDING.delete(r.reviewId); setSubmitted(false); setError(`${failureText(err)} 보낸 답변은 저장돼 있어요. 다시 보내 주세요.`) }
  }, [submitted, r, questions])
  useEffect(() => {
    // 분석 중(running)에는 상세 화면이 이미 조회한다 → 에이전트는 겹쳐 부르지 않는다
    if (!submitted || mode === 'running') return
    let t: number
    const tick = () => {
      const age = Date.now() - (sent.current?.at ?? Date.now())
      if (age > 10 * 60_000) { PENDING.delete(r.reviewId); setSubmitted(false); setError('답변 반영이 오래 걸리고 있어요. 잠시 뒤 화면을 새로 고쳐 주세요.'); return }
      if (document.visibilityState === 'visible') onChange()
      t = window.setTimeout(tick, age < 30_000 ? 2000 : age < 120_000 ? 5000 : 10_000)
    }
    t = window.setTimeout(tick, 2000)
    return () => window.clearTimeout(t)
  }, [submitted, onChange, mode])
  /* 추가 질문 흐름 (2026-11-30, 스토리 detail-final answer-flow): 첫머리에 요청 문장을 내 메시지로 두고, 질문은 질문 카드로만 묻는다.
     AI 대화 기록 중 질문 카드와 같은 문장을 담은 것은 겹치므로 뺀다 */
  const asked = mode === 'ask' || !!r.ai!.input.question_round || !!questions.length
  // 질문 카드는 답을 기다릴 때만. 답을 보내면 카드 대신 대화 기록의 질문이 다른 말풍선과 같은 모양으로 보인다
  const opener: ChatMessage[] = asked ? [{ who: 'me', text: '이 광고에서 먼저 확인할 내용을 알려주세요.', at: r.createdAt }] : []
  const showCard = mode === 'ask' && !!current && !submitted
  const at = (m: ChatMessage) => Date.parse(String(m.at).replace(/([+-]\d\d)(\d\d)$/, '$1:$2'))
  const dialogue = r.ai!.dialogue ?? []
  // 카드로 보이는 질문은 대화 기록에서 뺀다 — 단, 아직 답하지 않은 마지막 질문(마지막 내 메시지 뒤)만. 같은 질문을 예전에 한 기록은 남긴다
  const lastMe = dialogue.map(m => m.who).lastIndexOf('me')
  const history = [...opener, ...dialogue.filter((m, i) => !(showCard && i > lastMe && m.who === 'ai' && questions.some(q => m.text.includes(q.question)))), ...(r.chat ?? [])]
  /* 답한 질문은 카드 대신 일반 말풍선으로. 이번 답변 바로 앞(직전 내 메시지 이후)에 그 질문이 없으면 넣는다 */
  const withRounds = askedOf(r.reviewId).reduce<ChatMessage[]>((list, round) => {
    const stamp = new Date(round.at).toISOString()
    const cut = list.findIndex(m => m.who === 'me' && at(m) >= round.at - 5000)
    const before = cut < 0 ? list : list.slice(0, cut)
    const recent = before.slice(before.map(m => m.who).lastIndexOf('me') + 1)
    const needQ = (q: string) => !recent.some(m => m.who === 'ai' && m.text.includes(q)) && !(showCard && cut < 0 && questions.some(x => x.question === q))
    // 대화 기록에 내 답이 있으면(이전 흐름) 그 앞에 질문만 넣는다
    if (cut >= 0) {
      const bubbles: ChatMessage[] = round.qs.filter(needQ).map(q => ({ who: 'ai', text: q, at: stamp }))
      return bubbles.length ? [...list.slice(0, cut), ...bubbles, ...list.slice(cut)] : list
    }
    // 대화 기록에 내 답이 없으면(새 흐름) 질문 → 내 답 순서로 끝에 붙인다
    const pairs = round.pairs ?? round.qs.map(q => ({ q, a: '' }))
    const bubbles: ChatMessage[] = pairs.flatMap(({ q, a }) => [
      ...(needQ(q) ? [{ who: 'ai' as const, text: q, at: stamp }] : []),
      ...(a.trim() ? [{ who: 'me' as const, text: a, at: stamp }] : []),
    ])
    return [...list, ...bubbles]
  }, history)
  // 이 브라우저에 기록이 없는 답(다른 기기·예전 화면)은 백엔드 card_work의 답으로 보여 준다
  const shown = new Set(withRounds.filter(m => m.who === 'me').map(m => m.text.trim()))
  const missed: ChatMessage[] = (r.answerLog ?? []).filter(a => !shown.has(a.text.trim())).map(a => ({ who: 'me', text: a.text, at: r.createdAt }))
  const messages = [...withRounds, ...missed]
  const panel = <aside className="rw-agent" aria-label="검토 에이전트" onDragOver={e => { if (mode === 'result' && !loading) e.preventDefault() }} onDrop={e => { e.preventDefault(); attach(e.dataTransfer.files) }}>
    <div className="crx-resize" role="separator" aria-orientation="vertical" aria-label="대화창 너비 조절 · 최소 너비보다 좁게 끌면 별도 창으로 분리" aria-valuemin={320} aria-valuemax={dock.max} aria-valuenow={dock.w} tabIndex={0} onPointerDown={dock.onPointerDown} onKeyDown={dock.onKeyDown} />
    <header><img src="/naverwebtoon/service-assets/evidence/brand/blue-mint/adchecky-symbol.svg" alt="Adchecky" /><AgentWindowControl detached={!!detached} onClick={popout} /></header>
    <div className="rw-agent-thread" ref={thread}>
      {messages.map((m, i) => <div className={`rw-agent-message ${m.who}`} key={`${i}-${m.at}`}>{m.who === 'ai' && <Avatar />}<div className="rw-agent-bubble"><p>{m.who === 'ai' && FAILED_TURN.test(m.text) ? `이번 답변은 반영하지 못했어요. ${failureText(m.text)}` : m.text}</p>{m.files?.map((file, n) => <small key={n}>{file}</small>)}{m.block && <pre>{m.block}</pre>}<small className="rw-agent-meta">{m.who === 'ai' ? 'Adchecky' : clock(m.at)}</small></div></div>)}
      {showCard && <div className="rw-agent-ask"><Avatar /><div className="rw-agent-question" data-need="true"><div><span className="rw-agent-need"><i aria-hidden="true" />답변 필요 · {step + 1} / {questions.length}</span><nav aria-label="질문 이동"><button type="button" aria-label="이전 질문" disabled={!step || loading} onClick={() => switchStep(step - 1)}><ChevronLeft size={14} /></button><button type="button" aria-label="다음 질문" disabled={step === questions.length - 1 || loading} onClick={() => switchStep(step + 1)}><ChevronRight size={14} /></button></nav></div>{quoteOf(current.question) && <q>{quoteOf(current.question)}</q>}<p>{current.question}</p></div></div>}
      {mode === 'result' && !messages.length && <p className="rw-agent-help">광고 표현과 검토 결과에서 궁금한 점을 물어보세요.</p>}
      {mode === 'result' && claims.length > 0 && <div className="rw-agent-issues">{(more ? claims : claims.slice(0, 3)).map((c, i) => <button key={c.claim_id} onClick={() => onJump(i + 1)}><small>{String(i + 1).padStart(2, '0')}</small><span>{c.claim_text}</span></button>)}{claims.length > 3 && <button className="rw-agent-more" onClick={() => setMore(!more)}>{more ? '접기' : `더보기 · ${claims.length - 3}개`}</button>}</div>}
      {/* 분석 중 (2026-12-02, 분석 중 화면 R1~R3): Adchecky 말풍선으로 */}
      {loading && (mode === 'running' && r.ai!.status === 'queued'
        ? <div className="rw-agent-message ai rw-agent-work" role="status"><Avatar /><div className="rw-agent-bubble"><p><b>다른 검토가 먼저 분석 중이에요</b><small>차례가 오면 바로 시작해요</small></p></div></div>
        : mode === 'running' && !asked
          ? <div className="rw-agent-message ai rw-agent-work" role="status"><Avatar /><div className="rw-agent-bubble"><span className="rw-agent-typing" aria-hidden="true"><i /><i /><i /></span><small className="rw-agent-meta">광고와 근거를 살펴보고 있어요</small></div></div>
          : <div className="rw-agent-message ai rw-agent-work" role="status"><Avatar /><div className="rw-agent-bubble"><p><b>{mode === 'result' ? '답변을 준비하고 있어요' : '답변을 반영해 다시 보고 있어요'}</b><span className="rw-agent-bar" aria-hidden="true" /></p></div></div>)}
    </div>
    <div className="rw-agent-input-area">
      {error && <p className="rw-agent-error" role="alert">{error}</p>}
      {mode === 'ask' && !loading && <div className="rw-agent-suggestions"><button disabled={closed} onClick={() => setText('자료를 확인 중이에요')}>자료를 확인 중이에요</button><button disabled={closed} onClick={() => setText('모르겠어요')}>모르겠어요</button></div>}
      {closed ? <p className="rw-agent-help">자가검토를 완료했습니다. 수정한 원고는 새 검토로 요청해 주세요.</p> : <form onSubmit={e => { e.preventDefault(); void submit() }} data-guided={mode === 'ask'} data-ask={showCard}>
        {files.length > 0 && <ul className="rw-agent-files">{files.map((file, i) => <li key={`${file.name}-${i}`}><span>{file.name}</span><button disabled={loading} type="button" aria-label={`${file.name} 빼기`} onClick={() => setFiles(files.filter((_, n) => n !== i))}><X size={11} /></button></li>)}</ul>}
        <textarea aria-label={mode === 'ask' ? '질문에 대한 답변' : '에이전트에게 메시지'} rows={3} maxLength={1500} value={text} disabled={loading || mode === 'ask' && !current} placeholder={mode === 'running' ? (asked ? '답변을 반영하는 동안에는 보낼 수 없어요' : '분석이 끝나면 질문하거나 답할 수 있어요') : mode === 'ask' ? '알고 있는 내용을 입력해 주세요' : '확인한 내용을 답하거나 질문해 주세요'} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void submit() } }} />
        <div className="rw-agent-input-bar"><input ref={fileInput} hidden type="file" multiple accept={CHAT_FILE_ACCEPT} onChange={e => { attach(e.target.files); e.target.value = '' }} /><button className="rw-agent-attach" disabled={loading || mode === 'ask'} type="button" aria-label="파일 첨부" onClick={() => fileInput.current?.click()}><Paperclip size={14} /></button><small>{mode === 'ask' ? '답변은 모아서 한 번에 반영해요' : 'Enter로 보내기'}</small><button className="rw-agent-send" type="submit" disabled={loading || (!text.trim() && !files.length)}>{mode === 'ask' && !submitted ? (step === questions.length - 1 ? '완료' : '다음') : <img src="/naverwebtoon/service-assets/evidence/brand/blue-mint/adchecky-symbol.svg" alt="보내기" />}</button></div>
      </form>}
      <p className="rw-agent-disclaimer">AI 참고용 · 법률 자문 아님</p>
    </div>
  </aside>
  return detached ? <><span className="rw-agent-detached" hidden />{createPortal(panel, detached.document.body)}</> : panel
}
