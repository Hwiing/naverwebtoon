import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { PORTFOLIO_MAX_RECORDS, PORTFOLIO_PAGE_SIZE } from '../lib/portfolio'
import type { PortfolioCandidate, PortfolioSelection } from '../lib/portfolio'
import { Button, Notice } from './ui'
import './PortfolioDialog.css'

function currentPeriod() {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date())
  return { start: `${today.slice(0, 7)}-01`, end: today }
}

export function PortfolioDialog({
  open,
  studentName,
  records,
  total,
  page,
  onPageChange,
  loading = false,
  busy = false,
  error = '',
  onClose,
  onGenerate,
}: {
  open: boolean
  studentName?: string
  records: PortfolioCandidate[]
  total: number
  page: number
  onPageChange: (page: number) => void
  loading?: boolean
  busy?: boolean
  error?: string
  onClose: () => void
  onGenerate: (selection: PortfolioSelection) => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const [mode, setMode] = useState<'period' | 'records'>('period')
  const [period, setPeriod] = useState(currentPeriod)
  const [selected, setSelected] = useState<string[]>([])
  useEffect(() => {
    if (open) {
      setMode('period')
      setPeriod(currentPeriod())
      setSelected([])
      if (!dialog.current?.open) dialog.current?.showModal()
    } else if (dialog.current?.open) dialog.current.close()
  }, [open])
  const pages = Math.max(1, Math.ceil(total / PORTFOLIO_PAGE_SIZE))
  const validPeriod = Boolean(period.start && period.end && period.start <= period.end)
  const canGenerate =
    !busy && !loading && total > 0 && (mode === 'period' ? validPeriod : selected.length > 0)

  function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canGenerate) return
    onGenerate(
      mode === 'period'
        ? { mode, start: period.start, end: period.end }
        : { mode, recordIds: [...selected] },
    )
  }

  return (
    <dialog
      ref={dialog}
      className="portfolio-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
    >
      <form onSubmit={generate}>
        <div className="portfolio-dialog-heading">
          <div>
            <h2 id={titleId}>성장 포트폴리오 생성하기</h2>
            {studentName && <p>{studentName}의 원고를 모아 PDF로 만들어요.</p>}
          </div>
          <Button type="button" variant="text" disabled={busy} onClick={onClose}>
            닫기
          </Button>
        </div>
        <div className="portfolio-selection-method" role="group" aria-label="원고 선택 방법">
          <Button
            type="button"
            variant={mode === 'period' ? 'primary' : 'secondary'}
            aria-pressed={mode === 'period'}
            disabled={busy}
            onClick={() => setMode('period')}
          >
            기간으로 선택
          </Button>
          <Button
            type="button"
            variant={mode === 'records' ? 'primary' : 'secondary'}
            aria-pressed={mode === 'records'}
            disabled={busy}
            onClick={() => setMode('records')}
          >
            원고 직접 선택
          </Button>
        </div>
        {mode === 'period' ? (
          <div className="portfolio-date-fields">
            <label>
              시작일
              <input
                type="date"
                value={period.start}
                max={period.end || undefined}
                required
                disabled={busy}
                onChange={(event) => setPeriod({ ...period, start: event.target.value })}
              />
            </label>
            <label>
              종료일
              <input
                type="date"
                value={period.end}
                min={period.start || undefined}
                required
                disabled={busy}
                onChange={(event) => setPeriod({ ...period, end: event.target.value })}
              />
            </label>
            {open && !validPeriod && (
              <Notice kind="error">시작일과 종료일을 순서에 맞게 선택해주세요.</Notice>
            )}
          </div>
        ) : (
          <div className="portfolio-record-picker">
            <p className="portfolio-selection-count" role="status">
              {selected.length}편 선택 · 최대 {PORTFOLIO_MAX_RECORDS}편
            </p>
            {!loading && (
              <ul className="portfolio-record-options" aria-label="포트폴리오에 담을 원고">
                {records.map((record) => (
                  <li key={record.record_id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={selected.includes(record.record_id)}
                        disabled={
                          busy ||
                          (!selected.includes(record.record_id) &&
                            selected.length >= PORTFOLIO_MAX_RECORDS)
                        }
                        onChange={(event) =>
                          setSelected((current) =>
                            event.target.checked
                              ? [...current, record.record_id]
                              : current.filter((id) => id !== record.record_id),
                          )
                        }
                      />
                      <span>
                        <strong>{record.topic || '제목 없는 원고'}</strong>
                        <span>
                          {record.date} · {record.status === 'approved' ? '검토 완료' : '검토 전'}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
            {pages > 1 && (
              <nav className="portfolio-pagination" aria-label="원고 페이지">
                <Button
                  type="button"
                  variant="text"
                  disabled={busy || loading || page <= 1}
                  onClick={() => onPageChange(page - 1)}
                >
                  이전
                </Button>
                <span>
                  {page} / {pages}
                </span>
                <Button
                  type="button"
                  variant="text"
                  disabled={busy || loading || page >= pages}
                  onClick={() => onPageChange(page + 1)}
                >
                  다음
                </Button>
              </nav>
            )}
          </div>
        )}
        {loading && <p role="status">첨삭 원고를 불러오고 있어요.</p>}
        {open && !loading && !error && total === 0 && (
          <Notice>PDF에 담을 첨삭 원고가 아직 없어요.</Notice>
        )}
        <p className="portfolio-format-note">
          원본 사진과 첨삭을 가로 PDF에 두 작품씩, 한 번에 최대 50편까지 담아요. 검토 전 첨삭은
          PDF에도 표시해요.
        </p>
        {open && error && <Notice kind="error">{error}</Notice>}
        <div className="portfolio-dialog-actions">
          <Button type="submit" loading={busy} disabled={!canGenerate}>
            PDF 생성하기
          </Button>
        </div>
      </form>
    </dialog>
  )
}
