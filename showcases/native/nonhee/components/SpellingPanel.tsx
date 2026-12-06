import type { SpellingDocument, Source } from '../lib/workflow'
import { Button } from './ui'
import { SpellingText } from './SpellingText'

export function SpellingPanel({
  source,
  document,
  submitting = false,
  error = '',
  onCheck,
}: {
  source: Source | null
  document?: SpellingDocument
  submitting?: boolean
  error?: string
  onCheck?: () => void
}) {
  const busy = submitting || ['queued', 'processing'].includes(document?.status ?? '')
  const result = document?.status === 'ready' ? document.payload : null
  const stale =
    document?.source_changed || (result && result.original_text !== source?.final_transcription)
  const readable =
    Boolean(source?.final_transcription.trim()) &&
    !source?.final_transcription.includes('[판독불가]')
  return (
    <section className="panel spelling-panel" aria-label="맞춤법 검사 결과">
      {result && !stale && result.edits.length > 0 && (
        <p className="muted">강조된 부분에 마우스를 올리거나 눌러 수정 전후를 확인해보세요.</p>
      )}
      {(error || document?.status === 'blocked') && !busy && (
        <Button disabled={!onCheck} onClick={onCheck}>
          다시 시도하기
        </Button>
      )}
      <div aria-live="polite">
        {(busy || (!document && !error && readable)) && (
          <p role="status">맞춤법을 자동으로 확인하고 있어요. 완료되면 결과가 여기에 표시돼요.</p>
        )}
        {error && (
          <p className="spelling-notice" role="alert">
            {error}
          </p>
        )}
        {document?.status === 'blocked' && !error && (
          <p className="spelling-notice" role="alert">
            검사를 완료하지 못했어요. 다시 시도해주세요.
          </p>
        )}
        {stale && (
          <p className="spelling-notice" role="status">
            원문이 바뀌어 맞춤법을 다시 확인하고 있어요.
          </p>
        )}
        {source?.final_transcription.includes('[판독불가]') && (
          <p className="spelling-notice" role="status">
            읽지 못한 부분이 있어요. 원문을 확인한 뒤 검사해주세요.
          </p>
        )}
        {!source?.final_transcription.trim() && (
          <p className="spelling-notice">검사할 원문이 없어요.</p>
        )}
        {readable && (!result || stale) && (
          <div className="spelling-comparison">
            <section aria-label="검사한 원문">
              <h3>검사한 원문</h3>
              <p className="transcription-text">{source!.final_transcription}</p>
            </section>
            <section aria-label="교정 준비 중" aria-busy={busy}>
              <h3>교정 제안 전문</h3>
              <p className="muted">
                {error || document?.status === 'blocked'
                  ? '다시 시도하면 교정 제안을 확인할 수 있어요.'
                  : '원문을 확인하며 교정 제안을 준비하고 있어요.'}
              </p>
            </section>
          </div>
        )}
        {result && !stale && (
          <>
            {result.edits.length === 0 && (
              <p>교정 제안이 없어요. 사진에서 잘못 읽은 글자는 없는지도 확인해주세요.</p>
            )}
            <div className="spelling-comparison">
              <section aria-label="검사한 원문">
                <h3>검사한 원문</h3>
                <p className="transcription-text">{result.original_text}</p>
              </section>
              <section aria-label="교정 제안 전문">
                <h3>교정 제안 전문</h3>
                <SpellingText result={result} />
              </section>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
