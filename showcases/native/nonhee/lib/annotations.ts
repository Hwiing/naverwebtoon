import type { Finding, MeasuredLine, Source } from './workflow'

export type Region = NonNullable<Finding['regions']>[number]
const compact = (text: string) =>
  Array.from(text.normalize('NFC')).filter((character) => !/\s/u.test(character))

export function validRegion(region: Region): boolean {
  return (
    [region.x, region.y, region.width, region.height].every(Number.isFinite) &&
    region.x >= 0 &&
    region.y >= 0 &&
    region.width > 0 &&
    region.height > 0 &&
    region.x + region.width <= 1.000001 &&
    region.y + region.height <= 1.000001
  )
}

function box(glyph: MeasuredLine['glyphs'][number]): Region | null {
  const values = glyph.bbox
  if (!Array.isArray(values) || values.length !== 4) return null
  const region = { x: values[0], y: values[1], width: values[2], height: values[3] }
  return validRegion(region) ? region : null
}

function nativeRegion(line: MeasuredLine): boolean {
  return (
    line.source === 'paddle_vl_spotting' &&
    line.granularity === 'region' &&
    typeof line.text === 'string'
  )
}

function measuredUnits(line: MeasuredLine): MeasuredLine['glyphs'] {
  if (line.glyphs?.length) return line.glyphs
  // A native region is one measured extent. Reusing its whole rectangle for a
  // text match never claims that individual character locations were measured.
  return nativeRegion(line) ? [{ text: line.text!, bbox: line.bbox ?? null }] : []
}

function union(regions: Region[]): Region {
  const x = Math.min(...regions.map((region) => region.x)),
    y = Math.min(...regions.map((region) => region.y))
  return {
    x,
    y,
    width: Math.max(...regions.map((region) => region.x + region.width)) - x,
    height: Math.max(...regions.map((region) => region.y + region.height)) - y,
  }
}

function occurrences(text: string[], quote: string[]): number {
  const value = text.join(''),
    needle = quote.join('')
  if (!needle) return 0
  let count = 0,
    index = value.indexOf(needle)
  while (index >= 0) {
    count++
    index = value.indexOf(needle, index + 1)
  }
  return count
}

/** Match measured OCR observations to the transcription, allowing substitutions
 * and physical line breaks. Native Paddle regions retain their whole extent;
 * low coverage and ambiguous repeated text remain explicitly unlocated. */
export function resolveAnnotations(source: Source | null, findings: Finding[]): Finding[] {
  const leaves: Finding[] = []
  const slots = findings.map((finding) => {
    const occurrences = finding.occurrences
    if (!occurrences?.length) return [leaves.push(finding) - 1]
    return occurrences.map(
      (occurrence) =>
        leaves.push({
          ...finding,
          ...occurrence,
          occurrences: undefined,
          regions: occurrence.regions ?? [],
          region_source: occurrence.region_source,
          region_precision: occurrence.region_precision,
        }) - 1,
    )
  })
  const resolved = resolveFlatAnnotations(source, leaves)
  return findings.map((finding, index) => {
    if (!finding.occurrences?.length) return resolved[slots[index][0]]
    const occurrences = finding.occurrences.map((occurrence, part) => {
      const measured = resolved[slots[index][part]],
        result = { ...occurrence, regions: measured.regions }
      delete result.region_source
      delete result.region_precision
      if (measured.region_source) result.region_source = measured.region_source
      if (measured.region_precision) result.region_precision = measured.region_precision
      return result
    })
    const regions: Region[] = [],
      seen = new Set<string>()
    for (const occurrence of occurrences) {
      for (const region of occurrence.regions ?? []) {
        const key = JSON.stringify([region.x, region.y, region.width, region.height])
        if (!seen.has(key)) {
          seen.add(key)
          regions.push(region)
        }
      }
    }
    const result: Finding = { ...finding, occurrences, regions },
      located = occurrences.filter((occurrence) => occurrence.regions?.length)
    delete result.region_source
    delete result.region_precision
    if (located.length) {
      result.region_source = located.every((occurrence) =>
        occurrence.region_source?.startsWith('paddle_vl_spotting'),
      )
        ? 'paddle_vl_spotting_grouped_regions'
        : 'measured_ocr_grouped_regions'
      if (located.some((occurrence) => occurrence.region_precision === 'measured_region'))
        result.region_precision = 'measured_region'
    }
    return result
  })
}

function resolveFlatAnnotations(source: Source | null, findings: Finding[]): Finding[] {
  const existing = findings.map((finding) => {
    const result = { ...finding, regions: (finding.regions ?? []).filter(validRegion) }
    if (!result.regions.length) {
      delete result.region_source
      delete result.region_precision
    }
    return result
  })
  if (!source?.spans?.length || existing.every((finding) => finding.regions.length)) return existing
  const original = Array.from(source.final_transcription),
    text = compact(source.final_transcription)
  const native: string[] = [],
    positions: { line: number; region: Region | null }[] = []
  const hasNativeRegions = source.spans.some(nativeRegion)
  source.spans.forEach((line, index) =>
    measuredUnits(line).forEach((glyph) => {
      for (const character of compact(glyph.text)) {
        native.push(character)
        positions.push({ line: index, region: box(glyph) })
      }
    }),
  )
  const n = text.length,
    m = native.length
  // Bounded work keeps long or corrupted records from blocking the browser.
  if (!n || !m || n * m > 2_000_000) return existing
  const directions = new Uint8Array((n + 1) * (m + 1))
  let previous = new Int32Array(m + 1),
    current = new Int32Array(m + 1)
  for (let j = 1; j <= m; j++) {
    previous[j] = -2 * j
    directions[j] = 3
  }
  for (let i = 1; i <= n; i++) {
    current[0] = -2 * i
    directions[i * (m + 1)] = 2
    for (let j = 1; j <= m; j++) {
      const diagonal = previous[j - 1] + (text[i - 1] === native[j - 1] ? 3 : -2)
      const up = previous[j] - 2,
        left = current[j - 1] - 2
      const direction = diagonal >= up && diagonal >= left ? 1 : up >= left ? 2 : 3
      current[j] = direction === 1 ? diagonal : direction === 2 ? up : left
      directions[i * (m + 1) + j] = direction
    }
    ;[previous, current] = [current, previous]
  }
  const mapping = new Int32Array(n).fill(-1)
  let i = n,
    j = m,
    matched = 0
  while (i || j) {
    const direction = directions[i * (m + 1) + j]
    if (direction === 1) {
      if (text[i - 1] === native[j - 1]) {
        mapping[i - 1] = j - 1
        matched++
      }
      i--
      j--
    } else if (direction === 2) i--
    else if (direction === 3) j--
    else break
  }
  if ((2 * matched) / (n + m) < 0.5) return existing
  return existing.map((finding) => {
    if (finding.regions.length) return finding
    if (
      finding.start < 0 ||
      finding.end > original.length ||
      original.slice(finding.start, finding.end).join('') !== finding.quote
    )
      return finding
    const quote = compact(finding.quote),
      start = compact(original.slice(0, finding.start).join('')).length
    if (!quote.length || text.slice(start, start + quote.length).join('') !== quote.join(''))
      return finding
    const count = occurrences(text, quote)
    if (count > 1 && occurrences(native, quote) !== count) return finding
    if (hasNativeRegions && (count !== 1 || occurrences(native, quote) !== 1)) return finding
    // Native region text can identify a unique measured extent directly. A
    // global alignment may discard that exact match when other rows are absent.
    const nativeStart = hasNativeRegions
      ? native.findIndex((_, at) =>
          quote.every((character, offset) => native[at + offset] === character),
        )
      : -1
    const selected: number[] = []
    let longest = 0,
      streak = 0,
      last = -2
    for (let offset = 0; offset < quote.length; offset++) {
      const location = hasNativeRegions ? nativeStart + offset : mapping[start + offset]
      if (location >= 0 && positions[location]?.region) {
        selected.push(location)
        streak = location === last + 1 ? streak + 1 : 1
        last = location
        longest = Math.max(longest, streak)
      } else {
        streak = 0
        last = -2
      }
    }
    const exact = selected.length === quote.length && longest === quote.length
    if (
      quote.length <= 3
        ? !exact || count !== 1 || occurrences(native, quote) !== 1
        : selected.length < 4 || selected.length / quote.length < 0.5 || longest < 3
    )
      return finding
    const groups = new Map<number, Region[]>()
    for (const location of selected) {
      const position = positions[location]
      if (!groups.has(position.line)) groups.set(position.line, [])
      groups.get(position.line)!.push(position.region!)
    }
    const regions = Array.from(groups, ([line, matches]) => {
      // A fuzzy text match identifies the measured row, not an invented word box.
      const measured = exact
        ? matches
        : measuredUnits(source.spans![line])
            .map(box)
            .filter((region): region is Region => region !== null)
      return union(measured)
    }).filter(validRegion)
    const matchedNativeRegions = [...groups.keys()].some((line) =>
      nativeRegion(source.spans![line]),
    )
    return matchedNativeRegions
      ? {
          ...finding,
          regions,
          region_source: 'paddle_vl_spotting_region_match',
          region_precision: 'measured_region' as const,
        }
      : { ...finding, regions }
  })
}
