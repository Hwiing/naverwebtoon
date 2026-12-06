export function scrollToPageStart() {
  window.scrollTo({ top: 0, behavior: 'instant' })
}

export function scrollToProgress(element: HTMLElement) {
  const header = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0
  const top = Math.max(0, window.scrollY + element.getBoundingClientRect().top - header - 16)
  window.scrollTo({
    top,
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })
}
