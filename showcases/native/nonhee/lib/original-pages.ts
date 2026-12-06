/** Fetch every owned page in its stored order; never expose private storage keys. */
export async function originalPages(
  assetId: string,
  token: string,
  options: { signal?: AbortSignal; primarySha?: string } = {},
): Promise<Blob[]> {
  if (!token) throw new Error('다시 로그인한 뒤 시도해주세요.')
  const request = (page: number) =>
    fetch(`/api/assets/${encodeURIComponent(assetId)}${page === 1 ? '' : `?page=${page}`}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
      signal: options.signal,
    })
  const first = await request(1)
  const count = Number(first.headers.get('X-Asset-Page-Count') ?? '1')
  if (!Number.isInteger(count) || count < 1 || count > 3)
    throw new Error('원고 페이지 수를 확인하지 못했어요.')
  const pages: Blob[] = []
  for (let page = 1; page <= count; page++) {
    const response = page === 1 ? first : await request(page)
    if (!response.ok) throw new Error('원고 사진을 불러오지 못했어요. 다시 시도해주세요.')
    const mime = response.headers.get('Content-Type')?.split(';')[0] ?? ''
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mime))
      throw new Error('원고 사진 형식을 확인하지 못했어요.')
    const blob = await response.blob()
    if (!blob.size || blob.size > 10 * 1024 * 1024)
      throw new Error('원고 사진 크기를 확인하지 못했어요.')
    const expected =
      page === 1 && options.primarySha
        ? options.primarySha
        : response.headers.get('X-Content-SHA256')
    if (count > 1 && !expected) throw new Error('원고 페이지의 원본 정보를 확인하지 못했어요.')
    if (expected) {
      const sha = [
        ...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())),
      ]
        .map((n) => n.toString(16).padStart(2, '0'))
        .join('')
      if (sha !== expected)
        throw new Error('원고 사진이 기록과 일치하지 않아요. 다시 불러와주세요.')
    }
    pages.push(blob)
  }
  return pages
}
