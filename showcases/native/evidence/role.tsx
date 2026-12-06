// 데모용 역할 전환. 로그인 구현 여부가 정해지면 인증 정보로 바꾼다.
import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Role } from './api/types'
import { useSession } from './api/auth'

/* 사용자 표시 (2026-12-04, 시안/공통/사용자 표시 N2): 로그인했으면 로그인 아이디를 이름 자리에 쓴다.
   백엔드에 이름(display_name)·역할이 생기면 여기만 바꾼다. 로그인 없는 개발 화면에서만 예시 이름 */
const DEMO: Record<Role, { name: string; roleLabel: string; roleChip: string }> = {
  MARKETER: { name: '김민서', roleLabel: '마케팅 담당자', roleChip: '마케팅' },
  COMPLIANCE: { name: '이정우', roleLabel: '검토 담당자', roleChip: '검토' },
}
type User = { name: string; roleLabel: string; roleChip: string; loginId: string | null }

interface RoleCtx { role: Role; setRole: (r: Role) => void; user: User }
const Ctx = createContext<RoleCtx | null>(null)

export function RoleProvider({ children }: { children: ReactNode }) {
  // 기본 사용자는 마케팅 담당자. 데모(개발 빌드)에서만 ?role=reviewer 로 검토 담당자 화면을 연다 (POL-034)
  const [role, setRoleState] = useState<Role>(() => {
    if (!import.meta.env.DEV) return 'MARKETER'
    const q = new URLSearchParams(window.location.search).get('role')
    if (q) sessionStorage.setItem('demo-role', q)
    return (q ?? sessionStorage.getItem('demo-role')) === 'reviewer' ? 'COMPLIANCE' : 'MARKETER'
  })
  const setRole = (r: Role) => { sessionStorage.setItem('demo-role', r === 'COMPLIANCE' ? 'reviewer' : 'marketer'); setRoleState(r) }
  const session = useSession()
  const demo = DEMO[role]
  const user: User = session ? { ...demo, name: session.username, loginId: session.username } : { ...demo, loginId: null }
  return <Ctx.Provider value={{ role, setRole, user }}>{children}</Ctx.Provider>
}

export function useRole() {
  const c = useContext(Ctx)
  if (!c) throw new Error('RoleProvider 밖에서 사용')
  return c
}
