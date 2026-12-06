// Add attribution when presenting a link; stored source and booking URLs stay intact.
export function applicationAttributionUrl(input) {
 if (typeof input !== 'string') return input
 let url
 try { url = new URL(input) } catch { return input }
 if (!['http:', 'https:'].includes(url.protocol)) return input
 const additions = Object.entries({ utm_source: 'dongnecloud', utm_medium: 'referral' })
  .filter(([key]) => !url.searchParams.has(key))
 if (!additions.length) return input
 // Append without reserializing existing parameters (including encoded booking IDs).
 const hashAt = input.indexOf('#'), base = hashAt < 0 ? input : input.slice(0, hashAt), hash = hashAt < 0 ? '' : input.slice(hashAt)
 const separator = /[?&]$/.test(base) ? '' : base.includes('?') ? '&' : '?'
 return `${base}${separator}${new URLSearchParams(additions)}${hash}`
}
