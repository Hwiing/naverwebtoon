// Completed background jobs arrive in the public DTO, without a frontend build.
export function experienceImageProps(image, kind = 'card') {
  const url = typeof image === 'string' ? image : image.url
  const variant = typeof image === 'object' ? image.variants?.[kind] : undefined
  return {
    src: variant?.src || url,
    ...(variant ? { width: variant.width, height: variant.height } : {}),
    decoding: 'async',
    onError: event => {
      if (variant && event.currentTarget.getAttribute('src') !== url) event.currentTarget.src = url
      else event.currentTarget.style.visibility = 'hidden'
    },
  }
}
