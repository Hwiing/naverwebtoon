export default function ExperienceActionIcon({ report = false, filled = false }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {report ? <><path d="M5 21V4m0 0c4-4 9 4 14 0v10c-5 4-10-4-14 0"/><path d="M12 6v4m0 2h.01"/></> : <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>}
  </svg>
}
