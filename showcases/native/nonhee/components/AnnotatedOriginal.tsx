import { useEffect, useRef, useState } from 'react'
import type { Finding } from '../lib/workflow'
import { validRegion } from '../lib/annotations'

export function AnnotatedOriginal({
  findings,
  imageUrl,
  imageUrls,
  loading,
  hasPhoto,
  active,
  onSelect,
  controlsPrefix,
}: {
  findings: Finding[]
  imageUrl?: string
  imageUrls?: string[]
  loading?: boolean
  hasPhoto: boolean
  active?: string
  onSelect: (id: string) => void
  controlsPrefix: string
}) {
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const element = stage.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) =>
      setSize({ width: entry.contentRect.width, height: entry.contentRect.height }),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [imageUrl])
  const located = findings
    .map((finding, index) => ({
      finding,
      index,
      regions: (finding.regions ?? []).filter(validRegion),
    }))
    .filter((item) => item.regions.length)
  const railPadding =
    Math.max(0, Math.ceil(located.length / 2) * 44 - Math.max(size.height, 44)) / 2
  const pins: { side: number; y: number }[] = []
  const placements = located.map((item) => {
    const anchor = item.regions[0]
    const width = Math.max(size.width, 44),
      height = Math.max(size.height, 44)
    const desired = Math.max(
      -railPadding,
      Math.min((anchor.y + anchor.height / 2) * height - 22, height + railPadding - 44),
    )
    const preferred = anchor.x + anchor.width / 2 < 0.5 ? 0 : 1
    const candidates = [
      desired,
      ...Array.from({ length: located.length }, (_, i) => [
        desired - (i + 1) * 44,
        desired + (i + 1) * 44,
      ]).flat(),
      -railPadding,
      height + railPadding - 44,
    ]
      .filter((y) => y >= -railPadding && y <= height + railPadding - 44)
      .sort((a, b) => Math.abs(a - desired) - Math.abs(b - desired))
    let side = preferred,
      y = desired,
      found = false
    for (const candidate of candidates) {
      for (const rail of [preferred, 1 - preferred]) {
        if (!pins.some((pin) => pin.side === rail && Math.abs(pin.y - candidate) < 44)) {
          side = rail
          y = candidate
          found = true
          break
        }
      }
      if (found) break
    }
    pins.push({ side, y })
    return { ...item, x: side === 0 ? -36 : width - 8, y }
  })
  const missing = findings
    .map((finding, index) => ({ finding, index }))
    .filter(({ finding }) => !(finding.regions ?? []).some(validRegion))
  return (
    <div className="annotated-original" aria-label="번호가 표시된 원본 사진">
      {imageUrl ? (
        <div className="annotated-image-frame" style={{ paddingBlock: railPadding }}>
          <div className="annotated-image-stage" ref={stage}>
            {(imageUrls?.length ? imageUrls : [imageUrl]).map((url, index, all) => (
              <img
                key={`${index}:${url}`}
                src={url}
                alt={
                  all.length === 1
                    ? '학생이 쓴 원고 원본'
                    : `학생이 쓴 원고 원본 ${index + 1} / ${all.length}페이지`
                }
              />
            ))}
            {located
              .filter(({ finding }) => finding.id === active)
              .flatMap(({ finding, regions }) =>
                regions.map((region, part) => (
                  <span
                    key={`${finding.id}-${part}`}
                    className={`annotation-region ${active === finding.id ? 'annotation-region--active' : ''}`}
                    style={{
                      left: `${region.x * 100}%`,
                      top: `${region.y * 100}%`,
                      width: `${region.width * 100}%`,
                      height: `${region.height * 100}%`,
                    }}
                    aria-hidden="true"
                  />
                )),
              )}
            {placements.map(({ finding, index, x, y }) => (
              <button
                key={finding.id}
                type="button"
                className={`annotation-pin ${active === finding.id ? 'annotation-pin--active' : ''}`}
                style={{ left: `${x}px`, top: `${y}px` }}
                aria-label={`${index + 1}번 피드백 보기: ${finding.quote}`}
                aria-controls={`${controlsPrefix}-${finding.id}`}
                aria-pressed={active === finding.id}
                onClick={() => onSelect(finding.id)}
              >
                <span>{index + 1}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="original-unavailable" role="status">
          {loading
            ? '원본 사진을 불러오고 있어요.'
            : hasPhoto
              ? '원본 사진을 표시할 수 없어요.'
              : '사진 없이 작성한 기록이에요.'}
        </div>
      )}
      {imageUrl && missing.length > 0 && (
        <div className="unlocated-feedback">
          <span>사진에서 위치를 찾지 못한 피드백</span>
          <div>
            {missing.map(({ finding, index }) => (
              <button
                type="button"
                key={finding.id}
                aria-label={`${index + 1}번 피드백 보기: 사진에서 위치를 찾지 못한 피드백`}
                aria-pressed={active === finding.id}
                onClick={() => onSelect(finding.id)}
              >
                {index + 1}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
