import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Check, ChevronsUpDown, CircleUserRound, House, LayoutDashboard, List, ClipboardCheck, LogOut, Headset } from 'lucide-react'
import { listReviews } from '../api'
import { Modal } from './ui'
import Support from '../pages/Support'
import Account from '../pages/Account'
import { useRole } from '../role'
import { logout, useSession } from '../api/auth'
import { BRAND } from '../brand'
import './layout.css'

type MenuCounts = { all: number | '-'; mine: number | '-' }

/* 왼쪽 사이드바 + 작업 영역.
   마케팅 담당자: 홈(채팅 입구) · 대시보드 · 내 검토. 검토 담당자(MVP): 검토 기록 읽기만.
   '+ 새 검토' 버튼은 홈 채팅이 대신하므로 뺐다 (디자인은 GradientButton 으로 보관).
   사례 DB·통계 메뉴는 두지 않는다 (POL-036~039, 044). 역할 전환은 개발 빌드 전용 (POL-034).
   사이드바 아래쪽 망점(.side-dots)과 작업 영역 바닥 망점 띠(.shell::after)의 위치는 여기서 재서 맞춘다. */
export default function Layout({ previewCounts }: { previewCounts?: MenuCounts } = {}) {
  const { role, setRole, user } = useRole()
  const session = useSession()
  const [dialog, setDialog] = useState<'support' | 'account' | null>(null)
  const [open, setOpen] = useState(false)
  const [counts, setCounts] = useState<MenuCounts>(previewCounts ?? { all: 0, mine: 0 })
  const nav = useNavigate()
  const { pathname } = useLocation()
  const menuRef = useRef<HTMLDivElement>(null)
  const shell = useRef<HTMLDivElement>(null)
  const dots = useRef<HTMLDivElement>(null)

  useEffect(() => { document.title = `${BRAND.name} · ${BRAND.desc}` }, [])
  useEffect(() => {
    const h = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  // 메뉴 옆 건수: 화면을 옮길 때마다 다시 센다. 못 세면 '-' (G05)
  useEffect(() => {
    if (previewCounts) { setCounts(previewCounts); return }
    listReviews(role === 'MARKETER' ? user.name : undefined, { extras: false }).then((rows) => setCounts({
      all: rows.length,
      // 로그인하면 목록이 이미 내 검토만이라 전부가 내 것. 개발 화면에서만 요청자 이름으로 센다
      mine: session ? rows.length : rows.filter((r) => r.requester === user.name).length,
    })).catch(() => setCounts({ all: '-', mine: '-' }))
  }, [pathname, role, user.name, previewCounts, session])

  useLayoutEffect(() => {
    const el = shell.current, d = dots.current
    if (!el || !d) return
    const sync = () => {
      const b = d.getBoundingClientRect()
      el.style.setProperty('--dots-top', `${b.top}px`)
      el.style.setProperty('--dots-h', `${b.height}px`)
    }
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(d)
    window.addEventListener('resize', sync)
    return () => { ro.disconnect(); window.removeEventListener('resize', sync) }
  }, [role])

  const item = ({ isActive }: { isActive: boolean }) => `side-item ${isActive ? 'side-item-on' : ''}`
  const reviewer = role === 'COMPLIANCE'

  return (
    <div className="shell" ref={shell}>
      <aside className="side">
        <Link to="/home" className="side-logo" aria-label={`${BRAND.name} 홈`}><img className="side-compact-logo" src="/naverwebtoon/service-assets/evidence/brand/blue-mint/adchecky-symbol.svg" alt=""/><img className="logo-lockup" src="/naverwebtoon/service-assets/evidence/brand/blue-mint/adchecky-logo-en-inverse.svg" alt={BRAND.name} /></Link>

        <nav className="side-menu" aria-label="주 메뉴">
          {reviewer ? (
            <>
              <NavLink to="/home" end className={item} aria-label="검토 기록" title="검토 기록"><List size={16} /><span className="side-label">검토 기록</span><em>{counts.all}</em></NavLink>
            </>
          ) : (
            <>
              <NavLink to="/home" end className={item} aria-label="홈" title="홈"><House size={16} /><span className="side-label">홈</span></NavLink>
              <NavLink to="/dashboard" className={item} aria-label="대시보드" title="대시보드"><LayoutDashboard size={16} /><span className="side-label">대시보드</span></NavLink>
              <NavLink to="/reviews" className={item} aria-label="내 검토" title="내 검토"><ClipboardCheck size={16} /><span className="side-label">내 검토</span><em>{counts.mine}</em></NavLink>
            </>
          )}
        </nav>

        <div className="side-dots" ref={dots} aria-hidden="true" />

        {/* 고객센터 (2026-12-04): 화면 가이드 자리. 자주 묻는 질문 · 1:1 문의 · 약관·정책 */}
        <button type="button" className={`side-item side-support ${dialog === 'support' ? 'side-item-on' : ''}`} aria-label="고객센터" title="고객센터" aria-haspopup="dialog" onClick={() => setDialog('support')}><Headset size={16} /><span className="side-label">고객센터</span></button>

        <div className="relative" ref={menuRef}>
          <button className="side-user" aria-label={`${user.name} 사용자 메뉴`} title={`${user.name} · ${user.roleLabel}`} onClick={() => setOpen((v) => !v)} disabled={!import.meta.env.DEV && !session}>
            <span className="side-avatar">{user.name.slice(0, 1)}</span>
            <span className="side-user-info min-w-0 flex-1 text-left">
              {/* N2: 이름 + 역할 칩, 아래 아이디(이름이 따로 생기면) */}
              <span className="flex min-w-0 items-center gap-1.5"><span className="truncate text-[13px] text-white">{user.name}</span><span className="side-role-chip">{user.roleChip}</span></span>
              {user.loginId && user.loginId !== user.name && <span className="block truncate text-[11.5px]">{user.loginId}</span>}
            </span>
            {(import.meta.env.DEV || session) && <ChevronsUpDown className="side-expand-only" size={14} />}
          </button>
          {open && (import.meta.env.DEV || session) && (
            <div className="menu menu-up">
              <button className="menu-item" aria-haspopup="dialog" onClick={() => { setOpen(false); setDialog('account') }}><span>내 계정</span><CircleUserRound size={14} /></button>
              {session && <button className="menu-item" onClick={() => { setOpen(false); logout(); nav('/login') }}><span>로그아웃<span className="ml-1.5 text-xs text-muted">{session.username}</span></span><LogOut size={14} /></button>}
              {import.meta.env.DEV && <>
              <p className="menu-label">역할 전환 (개발용)</p>
              {(['MARKETER', 'COMPLIANCE'] as const).map((r) => (
                <button key={r} className={`menu-item ${role === r ? 'menu-item-active' : ''}`}
                  onClick={() => { setRole(r); setOpen(false); nav('/home') }}>
                  <span>{r === 'MARKETER' ? '마케팅 담당자' : '검토 담당자'}<span className="ml-1.5 text-xs text-muted">{r === 'MARKETER' ? '김민서' : '이정우'}</span></span>
                  {role === r && <Check size={14} />}
                </button>
              ))}
              </>}
            </div>
          )}
        </div>
      </aside>
      <div className="shell-main"><Outlet /></div>
      {/* 고객센터 · 내 계정은 지금 화면 위 모달로 (2026-12-04) */}
      {dialog === 'support' && <Modal wide title="고객센터" onClose={() => setDialog(null)}><Support /></Modal>}
      {dialog === 'account' && <Modal wide title="내 계정" onClose={() => setDialog(null)}><Account onClose={() => setDialog(null)} /></Modal>}
    </div>
  )
}
