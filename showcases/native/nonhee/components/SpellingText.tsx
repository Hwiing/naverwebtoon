import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { SpellingResult } from '../lib/workflow'
import { spellingSegments } from '../lib/spelling-presentation'

export function SpellingText({ result }: { result: SpellingResult }) {
  const segments = spellingSegments(result)
  const [active, setActive] = useState<number | null>(null)
  const [position, setPosition] = useState({ top: 0, left: 0 })
  const anchors = useRef(new Map<number, HTMLButtonElement>())
  const popup = useRef<HTMLDivElement>(null)
  const pinned = useRef<number | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const id = useId()
  function close() {
    clearTimeout(timer.current)
    pinned.current = null
    setActive(null)
  }
  function open(index: number) {
    clearTimeout(timer.current)
    setActive(index)
  }
  function leave() {
    if (pinned.current === null) timer.current = setTimeout(() => setActive(null), 150)
  }
  useLayoutEffect(() => {
    if (active === null) return
    function positionNote() {
      const anchor = anchors.current.get(active!)
      if (!anchor || !popup.current) return
      const rect = anchor.getBoundingClientRect(),
        box = popup.current.getBoundingClientRect()
      setPosition({
        top: Math.max(
          8,
          Math.min(
            innerHeight - box.height - 8,
            rect.top >= box.height + 12 ? rect.top - box.height - 10 : rect.bottom + 10,
          ),
        ),
        left: Math.max(
          12,
          Math.min(innerWidth - box.width - 12, rect.left + rect.width / 2 - box.width / 2),
        ),
      })
    }
    positionNote()
    window.addEventListener('scroll', positionNote, true)
    window.addEventListener('resize', positionNote)
    return () => {
      window.removeEventListener('scroll', positionNote, true)
      window.removeEventListener('resize', positionNote)
    }
  }, [active])
  useEffect(() => {
    if (active === null) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') close()
    }
    function outside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !popup.current?.contains(event.target) &&
        !Array.from(anchors.current.values()).some((anchor) =>
          anchor.contains(event.target as Node),
        )
      )
        close()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', outside)
    }
  }, [active])
  useEffect(() => () => clearTimeout(timer.current), [])
  const note = active === null ? undefined : segments?.[active]?.note
  return (
    <>
      <p className="transcription-text spelling-text">
        {segments
          ? segments.map((segment, index) =>
              segment.note ? (
                <mark className="spelling-highlight" key={index}>
                  <button
                    type="button"
                    ref={(node) => {
                      if (node) anchors.current.set(index, node)
                      else anchors.current.delete(index)
                    }}
                    className={`spelling-change${segment.text ? '' : ' spelling-change--deletion'}`}
                    aria-label={`수정 메모: ${segment.note.before || '없음'} → ${segment.note.after || '삭제'}`}
                    aria-describedby={active === index ? id : undefined}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse') open(index)
                    }}
                    onPointerLeave={leave}
                    onFocus={() => open(index)}
                    onBlur={close}
                    onClick={() => {
                      if (pinned.current === index) close()
                      else {
                        pinned.current = index
                        open(index)
                      }
                    }}
                  >
                    {segment.text}
                  </button>
                </mark>
              ) : (
                <span key={index}>{segment.text}</span>
              ),
            )
          : result.corrected_text}
      </p>
      {note &&
        createPortal(
          <div
            ref={popup}
            id={id}
            role="tooltip"
            className="spelling-memo"
            style={{ top: position.top, left: position.left }}
            onPointerEnter={() => clearTimeout(timer.current)}
            onPointerLeave={leave}
          >
            <strong>{note.label}</strong>
            <dl>
              <div>
                <dt>수정 전</dt>
                <dd>{note.before || '(없음)'}</dd>
              </div>
              <div>
                <dt>수정 후</dt>
                <dd>{note.after || '(삭제)'}</dd>
              </div>
            </dl>
          </div>,
          document.body,
        )}
    </>
  )
}
