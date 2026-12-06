import type { SpellingResult } from './workflow.ts'

export type SpellingSegment = {
  text: string
  note?: { before: string; after: string; label: string }
}

function wordRange(text: string[], start: number, end: number): [number, number] {
  while (start > 0 && !/\s/u.test(text[start - 1])) start--
  while (end < text.length && !/\s/u.test(text[end])) end++
  return [start, end]
}

export function spellingSegments(result: SpellingResult): SpellingSegment[] | null {
  const original = Array.from(result.original_text),
    corrected = Array.from(result.corrected_text)
  const ranges: { start: number; end: number; originalStart: number; originalEnd: number }[] = []
  let cursor = 0,
    delta = 0,
    rebuilt = ''
  for (const edit of result.edits) {
    if (
      !Number.isInteger(edit.start) ||
      !Number.isInteger(edit.end) ||
      edit.start < cursor ||
      edit.end < edit.start ||
      edit.end > original.length ||
      original.slice(edit.start, edit.end).join('') !== edit.before
    )
      return null
    rebuilt += original.slice(cursor, edit.start).join('') + edit.after
    const start = edit.start + delta,
      end = start + Array.from(edit.after).length
    const [a, b] = wordRange(corrected, start, end)
    const [oa, ob] = wordRange(original, edit.start, edit.end)
    const previous = ranges.at(-1)
    if (previous && a <= previous.end) {
      previous.end = Math.max(previous.end, b)
      previous.originalEnd = Math.max(previous.originalEnd, ob)
    } else ranges.push({ start: a, end: b, originalStart: oa, originalEnd: ob })
    cursor = edit.end
    delta += Array.from(edit.after).length - (edit.end - edit.start)
  }
  if (rebuilt + original.slice(cursor).join('') !== result.corrected_text) return null
  const segments: SpellingSegment[] = []
  cursor = 0
  for (const range of ranges) {
    if (range.start > cursor) segments.push({ text: corrected.slice(cursor, range.start).join('') })
    const before = original.slice(range.originalStart, range.originalEnd).join('')
    const after = corrected.slice(range.start, range.end).join('')
    segments.push({
      text: after,
      note: {
        before,
        after,
        label:
          before.replace(/\s/gu, '') === after.replace(/\s/gu, '')
            ? '띄어쓰기 조정'
            : !after
              ? '내용 삭제'
              : !before
                ? '내용 추가'
                : '표기 수정',
      },
    })
    cursor = range.end
  }
  if (cursor < corrected.length) segments.push({ text: corrected.slice(cursor).join('') })
  return segments
}
