import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Copy, ArrowLeft } from 'lucide-react'
import type { Draft, DocumentState, Bundle } from '../lib/workflow'
import { supabase } from '../lib/supabase'
import { Button, Notice, Panel } from './ui'
import { resolveAnnotations } from '../lib/annotations'
import {
  feedbackLabel,
  feedbackLinkIssue,
  groundedReviewFallback,
  hasDisplayableStudentFeedback,
  wholeWriterDraft,
} from '../lib/feedback-presentation'
import { AnnotatedOriginal } from './AnnotatedOriginal'
import { scrollToPageStart } from '../lib/scroll'
import type { PortfolioPage, PortfolioSelection } from '../lib/portfolio'
import { PortfolioDialog } from './PortfolioDialog'
import { PortfolioExample } from './PortfolioExample'
import { originalPages } from '../lib/original-pages'
import { presentParentMessage } from '../lib/parent-message-text'
import { ComingSoon } from './ComingSoon'
import { SpellingPanel } from './SpellingPanel'
import type { SpellingDocument } from '../lib/workflow'
import { useAutomaticSpelling } from '../lib/use-automatic-spelling'
import './Review.css'

export function ReviewResult({
  draft,
  imageUrl,
  imageUrls,
  imageLoading = false,
  onGeneratePortfolio,
  messageOverride,
  messageBusy = false,
  messageStale = false,
  messageError = '',
  onGenerateMessage,
  unavailableFeatures = import.meta.env.PROD,
  spellingDocument,
  spellingSubmitting = false,
  spellingError = '',
  onCheckSpelling,
  initialTask = 'spelling',
}: {
  draft: Draft
  imageUrl?: string
  imageUrls?: string[]
  imageLoading?: boolean
  onGeneratePortfolio?: () => void
  messageOverride?: Bundle['message']
  messageBusy?: boolean
  messageStale?: boolean
  messageError?: string
  onGenerateMessage?: () => void
  unavailableFeatures?: boolean
  spellingDocument?: SpellingDocument
  spellingSubmitting?: boolean
  spellingError?: string
  onCheckSpelling?: () => void
  initialTask?: 'spelling' | 'feedback' | 'message' | 'portfolio'
}) {
  const message = messageOverride ?? draft.payload.message
  const b = { ...draft.payload, message: message ? presentParentMessage(message) : message }
  const [task, setTask] = useState<string>(initialTask)
  const prefix = useId()
  const [active, setActive] = useState(b.correction?.findings[0]?.id ?? '')
  const [copyError, setCopyError] = useState('')
  const [copied, setCopied] = useState(false)
  const cards = useRef(new Map<string, HTMLElement>())
  const isWholeWriter = b.correction?.feedback_route === 'whole_writer'
  const isGroundedWriter = b.correction?.feedback_route === 'grounded_writer'
  const groundedSummary =
    isGroundedWriter &&
    b.correction?.findings.length === 0 &&
    b.correction?.feedback_validation?.grounded_writer_draft_ready === true &&
    b.correction?.feedback_validation?.model_review_passed === true
      ? b.correction.feedback
      : null
  const findings = useMemo(
    () => resolveAnnotations(b.source, isWholeWriter ? [] : (b.correction?.findings ?? [])),
    [b.source, b.correction?.findings, isWholeWriter],
  )
  const writerDraft = wholeWriterDraft(b.correction)
  const reviewFallback = isWholeWriter ? null : groundedReviewFallback(b.correction, b.source)
  const selectedId = findings.some((finding) => finding.id === active) ? active : findings[0]?.id
  const tabs = useRef(new Map<string, HTMLButtonElement>())
  useEffect(() => {
    const button = selectedId ? tabs.current.get(selectedId) : undefined
    const list = button?.parentElement
    if (!button || !list) return
    const offset = button.getBoundingClientRect().left - list.getBoundingClientRect().left
    if (offset < 0 || offset + button.offsetWidth > list.clientWidth) {
      list.scrollTo({
        left: list.scrollLeft + offset - (list.clientWidth - button.offsetWidth) / 2,
        behavior: 'smooth',
      })
    }
  }, [selectedId])
  function showFeedback(id: string) {
    setActive(id)
    requestAnimationFrame(() => {
      cards.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      cards.current.get(id)?.focus({ preventScroll: true })
    })
  }
  return (
    <div className="review-content" data-revision={draft.revision}>
      <div className="review-intro">
        <h2>{b.student_name}의 글쓰기</h2>
        <p>
          초등 {b.grade}학년 · {b.topic || '자유 주제'}
        </p>
      </div>
      <div className="task-tabs" role="tablist" aria-label="결과 작업">
        {(
          [
            ['spelling', '맞춤법 검사하기'],
            ['feedback', '원고 첨삭'],
            ['message', '학부모 소식'],
            ['portfolio', '포트폴리오'],
          ] as const
        ).map(([id, label], index, all) => (
          <button
            key={id}
            role="tab"
            id={`${prefix}-task-${id}`}
            aria-controls={`${prefix}-panel-${id}`}
            aria-selected={task === id}
            tabIndex={task === id ? 0 : -1}
            onClick={() => setTask(id)}
            onKeyDown={(event) => {
              const n =
                event.key === 'ArrowRight'
                  ? (index + 1) % all.length
                  : event.key === 'ArrowLeft'
                    ? (index + all.length - 1) % all.length
                    : event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? all.length - 1
                        : -1
              if (n >= 0) {
                event.preventDefault()
                setTask(all[n][0])
                document.getElementById(`${prefix}-task-${all[n][0]}`)?.focus()
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        className="task-panel"
        role="tabpanel"
        id={`${prefix}-panel-spelling`}
        aria-labelledby={`${prefix}-task-spelling`}
        hidden={task !== 'spelling'}
      >
        <SpellingPanel
          source={b.source}
          document={spellingDocument}
          submitting={spellingSubmitting}
          error={spellingError}
          onCheck={onCheckSpelling}
        />
      </div>
      <div
        className="task-panel"
        role="tabpanel"
        id={`${prefix}-panel-feedback`}
        aria-labelledby={`${prefix}-task-feedback`}
        hidden={task !== 'feedback'}
      >
        <ComingSoon enabled={unavailableFeatures} label="원고 첨삭">
          <div className="review-layout">
            {b.source && (
              <Panel
                title="원본 사진"
                className="review-original-panel"
                aside={
                  imageUrls && imageUrls.length > 1 ? (
                    <span className="list-total">{imageUrls.length}페이지</span>
                  ) : undefined
                }
              >
                <AnnotatedOriginal
                  findings={findings}
                  imageUrl={imageUrl}
                  imageUrls={imageUrls}
                  loading={imageLoading}
                  hasPhoto={Boolean(b.source.asset_id)}
                  active={selectedId}
                  onSelect={showFeedback}
                  controlsPrefix={prefix}
                />
              </Panel>
            )}
            {b.correction && (
              <Panel
                className="review-feedback-panel"
                title={isWholeWriter ? '교사용 첨삭 초안' : '글쓰기 피드백'}
                aside={
                  <span className="badge">
                    {isWholeWriter ? '검토 전' : `${findings.length}가지`}
                  </span>
                }
              >
                {isWholeWriter && writerDraft && (
                  <p className="muted">학생에게 전하기 전에 원문과 첨삭 내용을 확인해주세요.</p>
                )}
                {!isWholeWriter && (
                  <div className="feedback-tabs" role="tablist" aria-label="피드백 번호">
                    {findings.map((finding, index) => (
                      <button
                        key={finding.id}
                        type="button"
                        role="tab"
                        id={`${prefix}-tab-${finding.id}`}
                        aria-controls={`${prefix}-${finding.id}`}
                        aria-selected={selectedId === finding.id}
                        tabIndex={selectedId === finding.id ? 0 : -1}
                        ref={(node) => {
                          if (node) tabs.current.set(finding.id, node)
                          else tabs.current.delete(finding.id)
                        }}
                        onClick={() => setActive(finding.id)}
                        onKeyDown={(event) => {
                          const target =
                            event.key === 'ArrowRight'
                              ? (index + 1) % findings.length
                              : event.key === 'ArrowLeft'
                                ? (index + findings.length - 1) % findings.length
                                : event.key === 'Home'
                                  ? 0
                                  : event.key === 'End'
                                    ? findings.length - 1
                                    : -1
                          if (target >= 0) {
                            event.preventDefault()
                            setActive(findings[target].id)
                            tabs.current.get(findings[target].id)?.focus()
                          }
                        }}
                        aria-label={`${index + 1}번 피드백: ${feedbackLabel(finding)}`}
                        title={finding.learning_goal || finding.improvement || finding.reason}
                      >
                        <span>{index + 1}</span> {feedbackLabel(finding)}
                      </button>
                    ))}
                  </div>
                )}
                <div className="feedback-list">
                  {groundedSummary && <p className="grounded-summary">{groundedSummary}</p>}
                  {writerDraft && (
                    <article className="feedback-card" aria-label="글 전체에 대한 첨삭 초안">
                      <dl className="feedback-fields">
                        <div className="student-feedback">
                          <dt>글 전체에 대한 첨삭</dt>
                          <dd>
                            <StudentFeedbackText text={writerDraft} />
                          </dd>
                        </div>
                      </dl>
                    </article>
                  )}
                  {findings.map((finding, index) => (
                    <article
                      id={`${prefix}-${finding.id}`}
                      key={finding.id}
                      role="tabpanel"
                      aria-labelledby={`${prefix}-tab-${finding.id}`}
                      hidden={selectedId !== finding.id}
                      tabIndex={-1}
                      ref={(node) => {
                        if (node) cards.current.set(finding.id, node)
                        else cards.current.delete(finding.id)
                      }}
                      className={`feedback-card ${selectedId === finding.id ? 'feedback-card--active' : ''}`}
                      aria-label={`${index + 1}번 피드백`}
                    >
                      <dl className="feedback-fields">
                        <div>
                          <dt>원본 글 그대로</dt>
                          <dd>
                            {(finding.occurrences?.length ? finding.occurrences : [finding]).map(
                              (occurrence) => (
                                <blockquote key={occurrence.id}>{occurrence.quote}</blockquote>
                              ),
                            )}
                          </dd>
                        </div>
                        {isGroundedWriter && hasDisplayableStudentFeedback(b.source, finding) && (
                          <div>
                            <dt>필요한 보완</dt>
                            <dd>{finding.improvement}</dd>
                          </div>
                        )}
                        <div className="student-feedback">
                          <dt>학생에게 전할 피드백</dt>
                          <dd>
                            {feedbackLinkIssue(b.source, finding) ? (
                              <span className="muted">{feedbackLinkIssue(b.source, finding)}</span>
                            ) : hasDisplayableStudentFeedback(b.source, finding) ? (
                              <StudentFeedbackText text={finding.feedback!} />
                            ) : (
                              <span className="muted">학생에게 전할 문구를 준비하지 못했어요.</span>
                            )}
                          </dd>
                        </div>
                      </dl>
                    </article>
                  ))}
                  {reviewFallback && (
                    <p>
                      <StudentFeedbackText text={reviewFallback} />
                    </p>
                  )}
                  {isWholeWriter && !writerDraft && (
                    <p className="muted">
                      첨삭 초안을 준비하지 못했어요. 원문을 확인한 뒤 다시 요청해주세요.
                    </p>
                  )}
                  {!isWholeWriter && !findings.length && !reviewFallback && (
                    <p className="muted">
                      {b.correction.assessment?.disposition === 'keep'
                        ? '지금 꼭 고칠 부분은 없어요. 잘한 표현을 이어가도록 도와주세요.'
                        : '추가 지도를 제안할 근거를 확정하지 못했어요.'}
                    </p>
                  )}
                </div>
              </Panel>
            )}
          </div>
        </ComingSoon>
      </div>
      <div
        className="task-panel"
        role="tabpanel"
        id={`${prefix}-panel-portfolio`}
        aria-labelledby={`${prefix}-task-portfolio`}
        hidden={task !== 'portfolio'}
      >
        <ComingSoon enabled={unavailableFeatures} label="포트폴리오 제작">
          <div className="portfolio-launcher">
            <PortfolioExample />
            <Button disabled={!onGeneratePortfolio} onClick={onGeneratePortfolio}>
              성장 포트폴리오 생성하기
            </Button>
          </div>
        </ComingSoon>
      </div>
      <div
        className="task-panel"
        role="tabpanel"
        id={`${prefix}-panel-message`}
        aria-labelledby={`${prefix}-task-message`}
        hidden={task !== 'message'}
      >
        <ComingSoon enabled={unavailableFeatures} label="학부모 소식">
          {b.message && (
            <Panel
              className="review-letter-panel"
              title="학부모 소식"
              aside={<span className="list-total">{[...b.message.body].length}자</span>}
            >
              <div className="document-actions">
                <span className="list-total">
                  {messageStale
                    ? '원고가 바뀌었어요. 바뀐 내용으로 다시 작성해주세요.'
                    : b.message.status === 'withheld'
                      ? '원문에 맞는 문안을 준비하지 못했어요. 다시 작성해주세요.'
                      : b.message.format === 'parent_grounded_v3'
                        ? '보내기 전, 인용문과 문안의 뜻이 맞는지 확인해주세요.'
                        : '보내기 전, 칭찬과 보완점이 원문에 맞는지 확인해주세요.'}
                </span>
                {onGenerateMessage && (
                  <Button loading={messageBusy} onClick={onGenerateMessage}>
                    {b.message.format === 'parent_grounded_v3'
                      ? '다시 작성하기'
                      : '원문과 대조해 다시 작성'}
                  </Button>
                )}
              </div>
              {messageBusy && <Notice>원문 근거를 대조해 새 문안을 준비하고 있어요.</Notice>}
              {messageError && <Notice kind="error">{messageError}</Notice>}
              {b.message.sections ? (
                <div className="parent-letter">
                  <p className="letter-greeting">{b.message.body.split('\n')[0]}</p>
                  {(
                    [
                      ['strength', '잘한 점'],
                      ['improvement', '다듬을 점'],
                      ['context', '이전 기록과의 연결'],
                      ['guidance', '앞으로의 연습'],
                    ] as const
                  ).map(([key, label]) => (
                    <section className="letter-paragraph" key={key}>
                      <h3>{label}</h3>
                      <p>{b.message!.sections![key]}</p>
                    </section>
                  ))}
                </div>
              ) : (
                <p className="parent-message">{b.message.body}</p>
              )}
              <Button
                variant="secondary"
                disabled={b.message.status === 'withheld' || messageStale || messageBusy}
                onClick={() => {
                  void navigator.clipboard
                    .writeText(b.message!.body)
                    .then(() => {
                      setCopied(true)
                      setCopyError('')
                    })
                    .catch(() => setCopyError('문자를 복사하지 못했어요. 다시 시도해주세요.'))
                }}
              >
                <Copy size={16} aria-hidden="true" />
                {copied ? '복사했어요' : '문자 복사하기'}
              </Button>
              {copyError && <Notice kind="error">{copyError}</Notice>}
            </Panel>
          )}
          {!b.message && (
            <Panel className="review-letter-panel" title="학부모 소식">
              <p>원문 근거를 확인해 학부모에게 전할 소식을 준비해요.</p>
              <Button
                loading={messageBusy}
                disabled={!onGenerateMessage}
                onClick={onGenerateMessage}
              >
                소식 작성하기
              </Button>
              {messageError && <Notice kind="error">{messageError}</Notice>}
            </Panel>
          )}
        </ComingSoon>
      </div>
    </div>
  )
}


function StudentFeedbackText({ text }: { text: string }) {
  const sentences =
    typeof Intl.Segmenter === 'function'
      ? [...new Intl.Segmenter('ko', { granularity: 'sentence' }).segment(text)]
      : [...text.matchAll(/[^.!?。！？]+(?:[.!?。！？]+|$)/gu)].map((match) => ({
          index: match.index!,
          segment: match[0],
        }))
  const selected = sentences.find(({ segment }) => /[?？]/.test(segment)) ?? sentences.at(-1)
  if (!selected) return text
  const sentence = selected.segment.trimEnd()
  return (
    <>
      {text.slice(0, selected.index)}
      <strong>{sentence}</strong>
      {text.slice(selected.index + sentence.length)}
    </>
  )
}
