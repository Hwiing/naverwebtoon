import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, CircleUserRound, Gauge, Info, KeyRound, LogOut } from 'lucide-react'
import { logout, useSession } from '../api/auth'
import { useRole } from '../role'
import './account.css'

/* 내 계정 (2026-12-04, 시안/공통/내 계정 2 · A3 설정 화면형). 사용자 메뉴에서 모달로 연다. 왼쪽 메뉴: 프로필(아래 ‘비밀번호 변경’ 링크 → 같은 창 안 페이지) · 사용량 · 로그아웃.
   백엔드가 아직 주지 않는 값(이름·소속·사용량·토큰)은 ‘-’로 둔다. 지어낸 숫자는 보여 주지 않는다 */

export type AccountTab = 'profile' | 'usage'
type Tab = AccountTab
const TABS: [Tab, string, typeof CircleUserRound][] = [['profile', '프로필', CircleUserRound], ['usage', '사용량', Gauge]]
const LIMITS: [string, string][] = [['AI 검토', '하루 100건까지'], ['대화', '하루 500회까지'], ['이미지 문구 읽기', '하루 1,000장까지']]

const Soon = ({ children }: { children: ReactNode }) => <p className="acc-soon"><Info size={14} aria-hidden="true" />{children}</p>

function Profile({ onPassword }: { onPassword: () => void }) {
  const { user } = useRole()
  return <section className="acc-card" aria-labelledby="acc-profile">
    <div className="acc-prof"><span className="acc-av" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span><div><h2 id="acc-profile">{user.name}<span className="acc-role">{user.roleLabel}</span></h2><p>{user.loginId ?? '-'}</p></div></div>
    <dl className="acc-kv">
      <dt>아이디</dt><dd>{user.loginId ?? '-'}</dd>
      <dt>이름</dt><dd>{user.loginId ? '-' : user.name}</dd>
      <dt>역할</dt><dd>{user.roleLabel}</dd>
      <dt>소속</dt><dd>-</dd>
    </dl>
    <button type="button" className="acc-link" onClick={onPassword}><KeyRound size={14} aria-hidden="true" />비밀번호 변경</button>
  </section>
}

function Password({ onBack }: { onBack: () => void }) {
  const [cur, setCur] = useState(''), [next, setNext] = useState(''), [again, setAgain] = useState('')
  const mismatch = !!again && next !== again
  return <section className="acc-card" aria-labelledby="acc-pw"><button type="button" className="acc-back" onClick={onBack}><ChevronLeft size={15} aria-hidden="true" />프로필</button><h2 id="acc-pw" className="acc-h"><KeyRound size={16} aria-hidden="true" />비밀번호 변경</h2>
    <form className="acc-form" onSubmit={(e) => e.preventDefault()}>
      <label>현재 비밀번호<input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></label>
      <label>새 비밀번호<input type="password" autoComplete="new-password" placeholder="8자 이상, 영문·숫자 포함" value={next} onChange={(e) => setNext(e.target.value)} /></label>
      <label>새 비밀번호 확인<input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} aria-invalid={mismatch} />{mismatch && <span className="acc-err">새 비밀번호와 같지 않아요.</span>}</label>
      <Soon>비밀번호 변경은 준비 중이에요. 그동안은 담당 관리자에게 문의해 주세요.</Soon>
      <button type="submit" className="acc-btn" disabled>비밀번호 변경</button>
    </form></section>
}

function Usage() {
  const now = new Date(), [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() + 1 })
  const isNow = ym.y === now.getFullYear() && ym.m === now.getMonth() + 1
  const move = (d: number) => setYm(({ y, m }) => { const t = new Date(y, m - 1 + d, 1); return { y: t.getFullYear(), m: t.getMonth() + 1 } })
  return <>
    <section className="acc-card" aria-labelledby="acc-today"><h2 id="acc-today" className="acc-h">오늘 사용량<small>자정(한국 시간)에 새로 세요</small></h2>
      <div className="acc-today">{LIMITS.map(([k, lim]) => <div key={k}><small>{k}</small><b>-</b><i>{lim}</i></div>)}</div></section>
    <section className="acc-card" aria-labelledby="acc-tokens"><h2 id="acc-tokens" className="acc-h">{isNow ? '이번 달' : `${ym.m}월`} 토큰 사용량
      <span className="acc-month"><button type="button" aria-label="지난달" onClick={() => move(-1)}><ChevronLeft size={14} /></button><span>{ym.y}년 {ym.m}월</span><button type="button" aria-label="다음 달" disabled={isNow} onClick={() => move(1)}><ChevronRight size={14} /></button></span></h2>
      <div className="acc-empty"><b>-</b><span>토큰</span></div></section>
  </>
}

/** 내 계정 내용 (모달 안) */
export default function Account({ initialTab = 'profile', onClose }: { initialTab?: Tab; onClose?: () => void }) {
  const nav = useNavigate(), session = useSession(), [tab, setTab] = useState<Tab>(initialTab), [pw, setPw] = useState(false)
  return <div className="acc-layout">
    <nav className="acc-nav" aria-label="내 계정">{TABS.map(([t, name, Icon]) => <button type="button" key={t} aria-current={tab === t ? 'page' : undefined} onClick={() => { setTab(t); setPw(false) }}><Icon size={15} aria-hidden="true" />{name}</button>)}
      {session && <button type="button" onClick={() => { onClose?.(); logout(); nav('/login') }}><LogOut size={15} aria-hidden="true" />로그아웃</button>}</nav>
    <div className="acc-body">{tab === 'profile' ? (pw ? <Password onBack={() => setPw(false)} /> : <Profile onPassword={() => setPw(true)} />) : <Usage />}</div>
  </div>
}
