import type { ReactNode } from 'react'
import './ComingSoon.css'

export function ComingSoon({
  children,
  enabled = import.meta.env.PROD,
  label,
}: {
  children: ReactNode
  enabled?: boolean
  label: string
}) {
  if (!enabled) return children
  return (
    <div className="coming-soon">
      <div className="coming-soon-content" inert aria-hidden="true">
        {children}
      </div>
      <div className="coming-soon-overlay" role="status" aria-label={`${label}: 준비중입니다.`}>
        <strong>준비중입니다.</strong>
      </div>
    </div>
  )
}
