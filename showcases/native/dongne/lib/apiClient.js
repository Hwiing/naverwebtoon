const DEFAULT_API_TIMEOUT_MS = 15_000

export function createRequestId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export async function apiFetch(input, options = {}, timeoutMs = DEFAULT_API_TIMEOUT_MS) {
  const headers = new Headers(options.headers || {})
  const requestId = headers.get('x-request-id') || createRequestId()
  headers.set('x-request-id', requestId)
  const timeoutSignal = typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(timeoutMs) : undefined
  const signal = options.signal && timeoutSignal && typeof AbortSignal?.any === 'function'
    ? AbortSignal.any([options.signal, timeoutSignal])
    : options.signal || timeoutSignal
  try {
    const response = await fetch(input, { ...options, headers, signal })
    response.requestId = response.headers.get('x-request-id') || requestId
    return response
  } catch (error) {
    if (error?.name === 'AbortError' || error?.name === 'TimeoutError') {
      const timeoutError = new Error('요청 응답 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.')
      timeoutError.code = 'REQUEST_TIMEOUT'
      timeoutError.requestId = requestId
      throw timeoutError
    }
    error.requestId ||= requestId
    throw error
  }
}
