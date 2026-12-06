import { useEffect, useRef, useState } from 'react'
import ExperienceChatCards from './ExperienceChatCards.jsx'
import ExperienceChatComparison from './ExperienceChatComparison.jsx'
import { newLogo2 } from '../../config/brand.js'
import './styles/assistant.css'

const suggestions = ['이번 주말 분당에서 아이와 할 수 있는 무료체험', '강남역 근처 무료 운동 체험', '예약 없이 참여하는 공공 문화 프로그램']

export default function ExperienceChatPanel({ isOpen, onClose, selectedExperienceId, detailLinkState }) {
  const [input, setInput] = useState(''), [messages, setMessages] = useState([])
  const [context, setContext] = useState({}), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [conversation, setConversation] = useState({})
  const lastPageId = useRef(null)
  const inputRef = useRef(null), endRef = useRef(null), requestRef = useRef(null)
  const conversationRef = useRef(null), latestExchangeRef = useRef(null)
  useEffect(() => { if (isOpen) inputRef.current?.focus() }, [isOpen])
  useEffect(() => {
    if (!inputRef.current) return
    inputRef.current.style.height = 'auto'
    inputRef.current.style.height = input ? `${Math.min(inputRef.current.scrollHeight, 100)}px` : '40px'
  }, [input, isOpen])
  useEffect(() => {
    if (!isOpen) return
    const exchange = latestExchangeRef.current, viewport = conversationRef.current
    if (!busy && !error && exchange && viewport && exchange.offsetHeight > viewport.clientHeight - 48) {
      exchange.scrollIntoView({ block: 'start' })
    } else endRef.current?.scrollIntoView({ block: 'nearest' })
  }, [messages, busy, error, isOpen])
  useEffect(() => () => requestRef.current?.abort(), [])
  async function send(text, displayText = text) {
    const question = text.trim()
    if (!question || requestRef.current) return
    const controller = new AbortController()
    requestRef.current = controller
    setBusy(true); setError(''); setInput('')
    setMessages(previous => [...previous, { question: displayText }])
    try {
      const nextConversation = selectedExperienceId && selectedExperienceId !== lastPageId.current ? { ...conversation, currentId: selectedExperienceId, usage: {}, pendingFields: [], pendingTargets: [], pendingRequest: null, unresolvedTarget: false } : conversation
      lastPageId.current = selectedExperienceId || null
      const response = await fetch('/api/experience-assistant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: question, context, conversation: nextConversation }), signal: controller.signal })
      const data = await response.json()
      if (!response.ok) throw new Error('request failed')
      setMessages(previous => previous.map((message, index) => index === previous.length - 1 ? { question: displayText, ...data } : message))
      setContext(data.filters || {})
      setConversation(data.conversation || {})
    } catch (failure) {
      if (failure.name !== 'AbortError') { setError('체험 정보를 확인하지 못했어요. 잠시 후 다시 질문해 주세요.'); setInput(displayText) }
    } finally { requestRef.current = null; setBusy(false) }
  }
  if (!isOpen) return null
  return <section className="chat-panel experience-assistant" role="dialog" aria-label="체험 AI 도우미" onKeyDown={event => { if (event.key === 'Escape') onClose() }}>
    <header className="assistant-heading">
      <img src={newLogo2} alt="" /><strong>동네클라우드 AI</strong>
      <button type="button" aria-label="새 대화" title="새 대화" disabled={busy} onClick={() => { setMessages([]); setContext({}); setConversation({}); lastPageId.current = null; setError(''); setInput(''); inputRef.current?.focus() }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/></svg></button>
      <button type="button" className="assistant-close" onClick={onClose} aria-label="도우미 닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    </header>
    <div ref={conversationRef} className="assistant-conversation" role="log" aria-live="polite" aria-relevant="additions text">
      {!messages.length && <div className="assistant-welcome"><span className="assistant-welcome-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3h14a2 2 0 0 1 2 2v15l-5-4H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 7h10M7 11h6"/></svg></span><span className="assistant-eyebrow">나에게 맞는 체험 찾기</span><h2>어떤 체험을 찾고 계세요?</h2><p>지역과 날짜, 관심 활동을 알려주세요.<br/>체험과 이용 조건을 함께 찾아드릴게요.</p><div className="assistant-suggestions">{suggestions.map(question => <button type="button" key={question} onClick={() => send(question)}>{question}<span aria-hidden="true">↗</span></button>)}</div></div>}
      {messages.map((message, index) => <article ref={index === messages.length - 1 ? latestExchangeRef : null} className="assistant-exchange" key={index}>
        <div className="assistant-question"><span className="sr-only">내 질문: </span>{message.question}</div>
        {message.message && <div className="assistant-answer"><p>{message.answer?.comparison ? message.message.split('\n\n| 체험 |')[0] : message.message}</p>
          <ExperienceChatComparison comparison={message.answer?.comparison}/>
          <ExperienceChatCards rows={message.experiences || []} answerCards={message.answer?.cards} detailLinkState={detailLinkState} onSelect={id => setConversation(previous => ({ ...previous, currentId: id, pendingFields: [], pendingTargets: [], pendingRequest: null, usage: {}, unresolvedTarget: false }))}/>
          {message.answer?.candidates?.length > 0 && <div className="assistant-suggestions">{message.answer.candidates.map(candidate => <button type="button" key={candidate.id} disabled={busy} onClick={() => send(candidate.id, candidate.title)}>{candidate.title}</button>)}</div>}
          {message.agent?.relaxations?.length > 0 && <div className="assistant-relaxations"><p>조건을 완화해 다시 찾아볼 수 있어요. 결과가 있는지는 검색 후 확인됩니다.</p><div className="assistant-suggestions">{message.agent.relaxations.map(choice => <button type="button" key={choice.id} disabled={busy} onClick={() => send(choice.message, choice.label)}>{choice.label}</button>)}</div></div>}
          {message.answer?.actions.map(action => <a className="assistant-application" key={`${action.experienceId}-${action.url}`} href={action.url} target={action.external ? '_blank' : undefined} rel="noopener noreferrer">{message.experiences?.find(row => row.id === action.experienceId)?.title} · {action.label}</a>)}
          {message.followUp && <p className="assistant-followup">{message.followUp}</p>}</div>}
      </article>)}
      {busy && <div className="assistant-loading" role="status">
        <span className="sr-only">답변을 생성하고 있습니다.</span>
        <div className="assistant-skeleton" aria-hidden="true">
          <span className="assistant-skeleton-line"/>
          <span className="assistant-skeleton-line"/>
          <span className="assistant-skeleton-line"/>
        </div>
      </div>}
      {error && <p className="assistant-error" role="alert">{error}</p>}
      <div ref={endRef}/>
    </div>
    <footer className="assistant-footer"><form className="assistant-composer" onSubmit={event => { event.preventDefault(); void send(input) }}>
      <textarea ref={inputRef} aria-label="체험 질문" value={input} maxLength={1000} rows={1} onChange={event => setInput(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(input) } }} placeholder="체험이나 이용 방법을 물어보세요"/>
      <button type="submit" aria-label="보내기" disabled={busy || !input.trim()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg></button>
    </form><p>AI 답변은 틀릴 수 있어요. 신청 조건은 공식 페이지에서 확인해 주세요.</p></footer>
  </section>
}
