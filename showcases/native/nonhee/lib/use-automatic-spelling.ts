import { useEffect, useState } from 'react'
import type { Draft, DocumentState, SpellingDocument } from './workflow'
import { ensureSpellingDocument, needsSpellingRefresh } from './automatic-spelling'
import type { SpellingClient } from './automatic-spelling'
import { supabase } from './supabase'

export function useAutomaticSpelling(
  runId: string,
  draft: Draft | null,
  client: SpellingClient | null = supabase,
) {
  const [document, setDocument] = useState<SpellingDocument>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retryAttempt, setRetryAttempt] = useState<{ source: string; key: string }>()
  const source = `${runId}:${draft?.content_hash ?? ''}`
  const retryKey = retryAttempt?.source === source ? retryAttempt.key : undefined
  useEffect(() => {
    if (!draft) return
    const text = draft.payload.source?.final_transcription ?? ''
    if (!client || !text.trim() || text.includes('[판독불가]')) {
      setDocument(undefined)
      setError('')
      setLoading(false)
      return
    }
    let active = true
    let timer: ReturnType<typeof setTimeout>
    let requested = false
    setLoading(true)
    setError('')
    setDocument(undefined)
    async function refresh() {
      try {
        const state = await client!.rpc('writing_document_state', { p_run_id: runId })
        if (!active) return
        if (state.error || !state.data) throw new Error('spelling_state_failed')
        let current = (state.data as DocumentState).documents.spelling
        if (!requested && (needsSpellingRefresh(current) || retryKey)) {
          requested = true
          current = await ensureSpellingDocument(
            client!,
            runId,
            draft!.content_hash,
            current,
            retryKey,
          )
        }
        if (!active) return
        setDocument(current)
        const pending = ['queued', 'processing'].includes(current?.status ?? '')
        setLoading(pending)
        if (pending) timer = setTimeout(() => void refresh(), 2000)
      } catch {
        if (!active) return
        setLoading(false)
        setError('맞춤법 결과를 준비하지 못했어요. 다시 시도해주세요.')
      }
    }
    void refresh()
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [runId, draft?.content_hash, retryKey, client])
  return {
    document,
    loading,
    error,
    retry: () => setRetryAttempt({ source, key: crypto.randomUUID() }),
  }
}
