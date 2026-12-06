import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'
export { NotificationNotice as Notice } from './Notifications'

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'text'
  loading?: boolean
}

export function Button({
  variant = 'primary',
  loading = false,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`button button--${variant} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading}
      {...props}
    >
      {loading && <LoaderCircle size={17} className="spin" aria-hidden="true" />}
      {children}
    </button>
  )
}

export function TextField({
  label,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input id={id} {...props} />
    </label>
  )
}

export type Status =
  'queued' | 'processing' | 'needs_review' | 'blocked' | 'approved' | 'rejected' | 'cancelled'
const labels: Record<Status, string> = {
  queued: '처리 대기',
  processing: '원고 살펴보는 중',
  needs_review: '결과 준비 완료',
  blocked: '확인 필요',
  approved: '검토 완료',
  rejected: '채택하지 않음',
  cancelled: '취소됨',
}
export function StatusBadge({ status }: { status: Status }) {
  return <span className={`status-badge status-badge--${status}`}>{labels[status]}</span>
}

export function Panel({
  title,
  aside,
  children,
  className = '',
  ...props
}: HTMLAttributes<HTMLElement> & { title: string; aside?: ReactNode }) {
  return (
    <section className={`panel ${className}`} {...props}>
      <div className="panel-title">
        <h2>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
