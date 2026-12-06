import { useCallback, useEffect, useRef, useState } from 'react'
import type { AdImage } from '../api/types'

export const MAX_MB = 10
export const MAX_IMAGES = 10
export const ACCEPT = ['image/png', 'image/jpeg']

export const readImage = (file: File) => new Promise<AdImage>((resolve, reject) => {
  const fr = new FileReader()
  fr.onload = () => {
    const url = String(fr.result)
    const img = new Image()
    img.onload = () => resolve({ url, name: file.name, width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = reject
    img.src = url
  }
  fr.onerror = reject
  fr.onabort = reject
  fr.readAsDataURL(file)
})

type ImageSelection = {
  images: AdImage[]
  status: 'idle' | 'reading' | 'ready' | 'error'
  error: string | null
}

/** Track selection intent immediately, before either FileReader or image decoding completes. */
export function useImageSelection() {
  const [selection, setSelection] = useState<ImageSelection>({ images: [], status: 'idle', error: null })
  const current = useRef(selection)
  const generation = useRef(0)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; generation.current++ }
  }, [])

  const publish = useCallback((next: ImageSelection) => {
    current.current = next
    setSelection(next)
  }, [])

  // Used for deletion, explicit text mode, or loading a different parent review.
  const replace = useCallback((images: AdImage[]) => {
    generation.current++
    publish({ images, status: images.length ? 'ready' : 'idle', error: null })
  }, [publish])

  /* 고를 때마다 기존 목록 뒤에 더한다 (2026-12-04). 이전에는 새로 고른 것으로 바뀌었다.
     같은 파일(이름·내용 같음)은 다시 넣지 않고, 10장 제한은 합친 개수로 본다 */
  const pick = useCallback(async (files: File[]) => {
    if (!files.length) return // Cancelling the native picker does not change an existing selection.
    const ownGeneration = ++generation.current
    const kept = current.current.status === 'error' ? [] : current.current.images
    const invalid = kept.length + files.length > MAX_IMAGES
      ? '이미지는 최대 10장까지 올릴 수 있습니다.'
      : files.some(file => !ACCEPT.includes(file.type))
        ? 'PNG·JPG 이미지만 올릴 수 있습니다.'
        : files.some(file => file.size > MAX_MB * 1024 * 1024)
          ? `이미지당 ${MAX_MB}MB 이하만 올릴 수 있습니다.`
          : null
    if (invalid) {
      // 잘못 고른 파일 때문에 이미 고른 이미지를 잃지 않는다
      publish({ images: kept, status: kept.length ? 'ready' : 'error', error: invalid })
      return
    }
    publish({ images: kept, status: 'reading', error: null })
    try {
      const added = await Promise.all(files.map(readImage))
      if (mounted.current && ownGeneration === generation.current) {
        const fresh = added.filter((img, i) => !kept.some(k => k.name === img.name && k.url === img.url) && added.findIndex(x => x.url === img.url) === i)
        publish({ images: [...kept, ...fresh], status: 'ready', error: null })
      }
    } catch {
      if (mounted.current && ownGeneration === generation.current) {
        publish({ images: kept, status: kept.length ? 'ready' : 'error', error: '이미지를 읽을 수 없습니다. 다시 선택하거나 이미지 선택을 취소하세요.' })
      }
    }
  }, [publish])

  // Submit handlers use the same synchronous state as pick(), not an older render's image list.
  const snapshot = useCallback(() => current.current, [])
  return { ...selection, pick, replace, snapshot }
}
