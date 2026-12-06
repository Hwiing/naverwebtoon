import type { SpellingDocument } from './workflow.ts'

export type SpellingClient = {
  rpc: (
    name: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: unknown }>
}

export const SPELLING_PREPROCESSING = 'ocr-layout-v1'
export const SPELLING_PIPELINE = 'kogrammar-qwen-v1'

export function needsSpellingRefresh(current?: SpellingDocument): boolean {
  return (
    !current ||
    !!current.source_changed ||
    (current.status === 'ready' &&
      (current.payload?.preprocessing !== SPELLING_PREPROCESSING ||
        current.payload?.pipeline !== SPELLING_PIPELINE ||
        current.payload?.verification?.status !== 'completed'))
  )
}

// A stable UUID per immutable source lets the existing server idempotency guard
// deduplicate reloads, Strict Mode mounts and independent browser tabs.
export async function automaticSpellingKey(runId: string, contentHash: string): Promise<string> {
  const bytes = new Uint8Array(
    await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(
        `nonhee.spelling.${SPELLING_PREPROCESSING}.${SPELLING_PIPELINE}\0${runId}\0${contentHash}`,
      ),
    ),
  ).slice(0, 16)
  bytes[6] = (bytes[6] & 0x0f) | 0x80
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export async function ensureSpellingDocument(
  client: SpellingClient,
  runId: string,
  contentHash: string,
  current?: SpellingDocument,
  retryKey?: string,
): Promise<SpellingDocument> {
  if (current && !needsSpellingRefresh(current) && (!retryKey || current.status !== 'blocked'))
    return current
  const key =
    current?.status === 'blocked' && !current.source_changed && retryKey
      ? retryKey
      : await automaticSpellingKey(runId, contentHash)
  const result = await client.rpc('request_writing_document', {
    p_run_id: runId,
    p_kind: 'spelling',
    p_idempotency_key: key,
  })
  if (result.error || typeof result.data !== 'string') throw new Error('spelling_request_failed')
  return { id: result.data, status: 'queued', payload: null }
}
