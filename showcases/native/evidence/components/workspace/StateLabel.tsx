import { useId } from 'react'
import type { WorkspaceRecord } from './workspaceData'

/* 검토 상태 라벨 · 모두 연한 채움 (2026-11-30)
   8가지 상태를 연한 색 알약 + 색 점으로. 분석 중만 브랜드 그라데이션 테두리가 돌고 로고 점이 튄다(가짜 진행률 없음),
   답변 필요는 주황 점이 깜빡인다. 색: 진행=블루 · 할 일=주황 · 근거 부족=빨강 · 확인 필요=노랑 · 좋은 결과=민트 · 멈춤=회색.
   onImage: 이미지 보기 카드에서 썸네일 왼쪽 위 흰 반투명 배지 */
/* 상태 라벨 PM 컨펌안 (2026-12-04): 건 = 대기·분석 중·답변 필요·확인 필요(읽기 전)·확인 완료(읽은 다음)·검토 완료·분석 중단,
   카드 = 답변 필요·확인 필요·확인 완료·분석 중·재분석 중·분석 중단. AI 판정(수정 필요·판단 보류…)은 라벨로 쓰지 않는다 */
export type StateKind = 'wait' | 'run' | 'rerun' | 'ask' | 'weak' | 'check' | 'ok' | 'self' | 'stop' | 'none'
export const STATE_LABEL: Record<StateKind, string> = { wait: '대기', run: '분석 중', rerun: '재분석 중', ask: '답변 필요', weak: '근거 부족', check: '확인 필요', ok: '확인 완료', self: '검토 완료', stop: '분석 중단', none: '쟁점 없음' }

export function stateKind(record: WorkspaceRecord): StateKind {
  if (record.state === 'failed') return 'stop'
  if (record.needsAnswer) return 'ask'
  if (record.state === 'running') return record.waiting ? 'wait' : 'run'
  if (record.selfChecked) return 'self'
  return record.read ? 'ok' : 'check'
}

/* 실제 로고(public/brand/blue-mint/adchecky-symbol.svg)와 같은 영역·획·색. 점만 튄다 */
export function LogoDot({ size = 16 }: { size?: number }) {
  const id = useId().replace(/:/g, '')
  return <svg className="sd-logo-mark" width={size} height={size * 108 / 128} viewBox="0 0 128 108" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`r${id}`} x1="13" y1="89" x2="65" y2="10" gradientUnits="userSpaceOnUse"><stop stopColor="#4B28FF" /><stop offset=".48" stopColor="#4543FF" /><stop offset="1" stopColor="#2678FF" /></linearGradient>
      <linearGradient id={`f${id}`} x1="57" y1="16" x2="76" y2="68" gradientUnits="userSpaceOnUse"><stop stopColor="#1475F6" /><stop offset="1" stopColor="#003EC8" /></linearGradient>
      <linearGradient id={`c${id}`} x1="68" y1="82" x2="110" y2="22" gradientUnits="userSpaceOnUse"><stop stopColor="#1597E9" /><stop offset=".5" stopColor="#20D6DC" /><stop offset="1" stopColor="#62F2DB" /></linearGradient>
      <linearGradient id={`d${id}`} x1="115" y1="73" x2="96" y2="100" gradientUnits="userSpaceOnUse"><stop stopColor="#287AFF" /><stop offset="1" stopColor="#4B28FF" /></linearGradient>
    </defs>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M57 17 77 58" stroke={`url(#f${id})`} strokeWidth="29" />
      <path d="M17 86 57 17" stroke={`url(#r${id})`} strokeWidth="29" />
      <path d="M62 61 71 74Q73 78 77 72L108 33" stroke={`url(#c${id})`} strokeWidth="27" />
    </g>
    <circle className="sd-logo-dot" cx="106" cy="89" r="13" fill={`url(#d${id})`} />
  </svg>
}

/** 정해진 상태로 바로 그리는 라벨 (카드 상태에 씀) */
export function KindLabel({ kind }: { kind: StateKind }) {
  const lead = kind === 'run' || kind === 'rerun' ? <LogoDot size={14} /> : <i className={kind === 'ask' ? 'sd-ask-dot' : 'sd-state-dot'} aria-hidden="true" />
  return <span className="sd-state-label" data-kind={kind === 'rerun' ? 'run' : kind}>{lead}{STATE_LABEL[kind]}</span>
}

export default function StateLabel({ record, onImage = false }: { record: WorkspaceRecord; onImage?: boolean }) {
  const kind = stateKind(record)
  const lead = kind === 'run' ? <LogoDot size={14} /> : <i className={kind === 'ask' ? 'sd-ask-dot' : 'sd-state-dot'} aria-hidden="true" />
  return <span className="sd-state-label" data-kind={kind} data-place={onImage ? 'image' : undefined}>{lead}{STATE_LABEL[kind]}</span>
}

/* 날짜·시간 W4 (2026-11-30): 날짜(오늘·26.11.27)는 조금 진하게, 시간은 연하게 */
export function When({ v }: { v?: string }) {
  if (!v) return null
  const i = v.lastIndexOf(' ')
  return <span className="sd-when">{i > 0 ? <><b>{v.slice(0, i)}</b> {v.slice(i + 1)}</> : v}</span>
}

/* 점 + 글자 상태 (2026-11-30): 내 검토 리스트형 표와 상세 머리에서 칩 대신. 점 색은 칩과 같음 */
export function StateDot({ record }: { record: WorkspaceRecord }) {
  const kind = stateKind(record)
  return <span className="sd-state-dot-text" data-kind={kind}><i aria-hidden="true" />{STATE_LABEL[kind]}</span>
}
