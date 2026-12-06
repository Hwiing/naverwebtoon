import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Info, CircleAlert, X } from 'lucide-react'
import './Notifications.css'

type Kind = 'info' | 'error'
type Notification = { id: number; kind: Kind; content: ReactNode; expiresAt: number }
const NotificationContext = createContext<((kind: Kind, content: ReactNode) => void) | null>(null)

export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [target, setTarget] = useState<HTMLElement | null>(null)
  const nextId = useRef(0)
  const dismiss = useCallback((id: number) => {
    setNotifications((current) => current.filter((item) => item.id !== id))
  }, [])
  const notify = useCallback((kind: Kind, content: ReactNode) => {
    const item = { id: ++nextId.current, kind, content, expiresAt: Date.now() + 3000 }
    setNotifications((current) =>
      current.some((existing) => existing.kind === kind && existing.content === content)
        ? current
        : [...current, item],
    )
  }, [])

  useEffect(() => {
    // Modal dialogs make the rest of the page inert. Keep alerts inside the active dialog.
    const updateTarget = () => {
      const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]')
      setTarget(dialogs.item(dialogs.length - 1) ?? document.body)
    }
    updateTarget()
    const observer = new MutationObserver(updateTarget)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['open'],
    })
    return () => observer.disconnect()
  }, [])

  return (
    <NotificationContext.Provider value={notify}>
      {children}
      {target &&
        notifications.length > 0 &&
        createPortal(
          <div className="notification-stack" aria-label="알림">
            {notifications.map((item) => (
              <NotificationToast key={item.id} item={item} onDismiss={dismiss} />
            ))}
          </div>,
          target,
        )}
    </NotificationContext.Provider>
  )
}

function NotificationToast({
  item,
  onDismiss,
}: {
  item: Notification
  onDismiss: (id: number) => void
}) {
  useEffect(() => {
    const timer = window.setTimeout(
      () => onDismiss(item.id),
      Math.max(0, item.expiresAt - Date.now()),
    )
    return () => window.clearTimeout(timer)
  }, [item, onDismiss])
  const Icon = item.kind === 'error' ? CircleAlert : Info
  return (
    <div className={`notification-toast notification-toast--${item.kind}`}>
      <Icon size={20} aria-hidden="true" />
      <p role={item.kind === 'error' ? 'alert' : 'status'}>{item.content}</p>
      <button
        type="button"
        className="notification-close"
        aria-label="알림 닫기"
        onClick={() => onDismiss(item.id)}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  )
}

export function NotificationNotice({
  kind = 'info',
  children,
}: {
  kind?: Kind
  children: ReactNode
}) {
  const notify = useContext(NotificationContext)
  useEffect(() => {
    notify?.(kind, children)
  }, [notify, kind, children])
  return null
}
