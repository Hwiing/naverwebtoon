import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react'
import { RoleProvider } from '../../role'
import { Route, Routes } from 'react-router-dom'
import Layout from '../Layout'
import type { Review, ReviewClaim, ClaimPrecedent } from '../../api/types'
import ReviewWorkspace, { CardStatus, CaseCta } from './ReviewWorkspace'
import EvidencePanel from './EvidencePanel'
import type { StateKind } from '../workspace/StateLabel'
import './reviewWorkspace.css'
import ReviewStatusPage from './ReviewStatusPage'
import DetailHeader from './DetailHeader'

/* 현재 프론트 · 검토 상세 (2026-12-04 정리: 화면 · 부품 · 근거 패널을 한 곳에)
   실제 컴포넌트를 그대로 불러온다 — 코드가 바뀌면 여기도 바뀐다.
   디자인 예시 데이터이며 실제 심결례·사건번호가 아니다. 앱은 getReview와 실제 AI 결과를 쓴다 */
const ad = '단 한 번으로, 24시간 선명하게.\n모든 피부에 가볍게 밀착됩니다.\n피부과 전문의 테스트 통과'
const st = (claim_quote: string, verdict: 'FIX' | 'CHECK' | 'OK', explanation: string, consumer_reading: string, keep_if: string) =>
  ({ dimension: 'llm_review', claim_quote, evidence_sufficiency: verdict === 'OK' ? 'supported_in_supplied_scope' : 'needs_verification', verdict, explanation, consumer_reading, keep_if, reviewer_actions: [], guidelines: [] })
const cmp = (n: number, claim_quote: string) => ({
  case_id: `design-case-${n}`, doc_id: `ftc-demo-${n}`, number: `예시-${n}`, title: `${['지속 시간을 강조한 성능 표현', '사용 대상 범위를 넓힌 효능 표현', '전문가 표현으로 신뢰를 준 광고'][n - 1]} (디자인 예시)`, date: '2025-01-01', source_url: null, quote: '', rank: n, claim_quote,
  validation_status: 'UNVERIFIED', citation_eligible: false, locator_verified: false,
  issue_summary: '광고에 쓴 수치·표현과 그 근거', decision_summary: '광고 표현을 뒷받침하는 시험 조건이 함께 제시되지 않으면 소비자가 오인할 수 있다고 본 예시 문장입니다.',
  why: '효과나 범위를 단정적으로 제시한다는 점이 비슷합니다.', difference: '비교 사례는 사용 조건이 설명되어 있고, 이 광고는 조건을 함께 확인해야 한다는 점이 다릅니다.',
  reasoning_excerpt: '디자인 예시 · 판단 요지 문단이 이 자리에 표시됩니다.', reasoning_source_kind: 'index_excerpt',
})
const example = {
  reviewId: 'design-current', title: '립 컬러 광고 · 디자인 예시', adText: ad, requester: '디자인 예시', format: 'IMAGE', status: 'COMPLETED', createdAt: '2026-11-30T05:20:00Z', findings: [],
  image: { url: '/naverwebtoon/service-assets/evidence/campaigns/landscape/rose-lipstick.webp', name: 'rose-lipstick.webp', width: 1600, height: 800 },
  ai: { id: 'design-current', status: 'awaiting_human', input: { ad, materials: '', answers: {}, question_round: 0, cutoff: '2026-11-30' }, events: [],
    dialogue: [{ who: 'ai', text: '원고에서 살펴볼 쟁점 3개를 연결했어요. 관련 심결례는 쟁점 카드에서 열 수 있어요.', at: '2026-11-30T05:24:00Z' }],
    result: { ledger: { claims: [], conditions: [] }, questions: [], opinion: {
      statements: [
        st('24시간 선명하게', 'CHECK', '지속 시간의 근거가 되는 시험자료와 실제 사용 조건을 함께 확인해 주세요.', '사용 환경과 관계없이 같은 효과가 유지된다는 의미로 읽힐 수 있어요.', '시간 수치와 시험 조건이 소비자에게 함께 전달되는지 확인합니다.'),
        st('모든 피부에', 'FIX', '모든 피부 유형에 적용된다는 근거가 없어 범위를 넓혀 말하는 표현이에요.', '피부 특성에 따른 차이가 없는 제품으로 받아들일 수 있어요.', '시험한 피부 범위를 밝히거나 ‘모든’을 빼 주세요.'),
        st('피부과 전문의 테스트 통과', 'OK', '시험 기관과 내용이 함께 표시되어 있어요.', '피부과 전문의가 시험에 참여했다는 뜻으로 읽혀요.', '그대로 쓸 수 있어요.'),
      ],
      actions: [], case_comparisons: [cmp(1, '24시간 선명하게'), cmp(2, '24시간 선명하게'), cmp(2, '모든 피부에')], citation_ids: [], human_review: 'pending', automatic_legal_conclusion: false, llm_opinion_requires_human_verification: true } } },
} as unknown as Review
const asking = { ...example, ai: { ...example.ai!, status: 'awaiting_answers', input: { ...example.ai!.input, materials: '[자료]\n립 틴트 신제품 · 인스타그램 피드 광고 · 20~30대 여성 대상', material_files: [{ name: '지속력_시험성적서.pdf' }] }, result: { ...example.ai!.result!, questions: [{ key: 'trial', question: "광고의 '24시간 선명하게'를 확인한 시험자료와 실제 사용 조건이 있나요?" }, { key: 'skin', question: '‘모든 피부에’는 어떤 피부 유형까지 확인하셨나요?' }] } } } as Review
/* 답변을 반영한 뒤: 배경 · 자료 2 · 답변 2 (카드 01에 1개, 02에 1개) */
const answered = { ...example, answerLog: [{ key: 'qa1', card: 'C1', text: '시험성적서는 7일 착용 시험 기준이고, 실제 사용 조건은 각주에 적었어요.', state: 'processed' }, { key: 'qa2', card: 'C2', text: '건성·지성·복합성 피부 30명에게만 시험했어요.', state: 'processed' }],
  ai: { ...example.ai!, input: { ...example.ai!.input, materials: '[자료]\n립 틴트 신제품 · 인스타그램 피드 광고 · 20~30대 여성 대상\n\n광고 이미지 관찰 정보(호스트 제공):\n(생략)', answers: { qa1: '시험성적서는 7일 착용 시험 기준이고, 실제 사용 조건은 각주에 적었어요.', qa2: '건성·지성·복합성 피부 30명에게만 시험했어요.' }, answer_basis: { qa1: 'confirmed', qa2: 'assumed' }, material_files: [{ name: '지속력_시험성적서.pdf' }, { name: '캠페인_기획안.pptx' }] } } } as unknown as Review
const waiting = { ...example, status: 'PENDING', ai: { id: '', status: 'queued', input: { ad, materials: '', answers: {}, question_round: 0, cutoff: '' }, events: [] } } as unknown as Review
const failed = { ...example, status: 'FAILED', ai: undefined, failureReason: '이미지 분석 실패. 선명한 원본으로 다시 요청해 주세요.', images: [example.image!, { url: '/naverwebtoon/service-assets/evidence/campaigns/landscape/juicy-lip.webp', name: 'juicy-lip.webp', width: 1600, height: 800 }] } as unknown as Review

const comparison = (n: number, extra: Record<string, unknown> = {}) => ({
  case_id: `design-case-${n}`, doc_id: `design-doc-${n}`, number: `예시-${n}`, title: n === 1 ? '지속 시간을 강조한 성능 표현 (디자인 예시)' : '사용 대상 범위를 넓힌 효능 표현 (디자인 예시)', date: '2025-01-01', source_url: null, quote: '', rank: n,
  claim_quote: '24시간 선명하게', validation_status: 'UNVERIFIED', citation_eligible: false, locator_verified: false,
  issue_summary: n === 1 ? '수치로 제시한 지속 시간과 그 근거' : '모든 사용자에게 같은 효과가 있다는 인상',
  decision_summary: '광고에 쓴 수치를 뒷받침하는 시험 조건이 함께 제시되지 않으면 소비자가 오인할 수 있다고 본 예시 문장입니다.',
  why: '사용 후 효과가 유지되는 시간을 단정적으로 제시한다는 점이 비슷합니다.',
  difference: '비교 사례는 사용 환경이 설명되어 있고, 이 광고는 조건을 함께 확인해야 한다는 점이 다릅니다.',
  reasoning_excerpt: n === 1 ? '디자인 예시 · 판단 요지 문단이 이 자리에 표시됩니다. 실제 화면에서는 의결서에서 찾은 원문 발췌와 위치가 들어갑니다.' : null,
  reasoning_source_kind: 'index_excerpt', ...extra,
})

/* 부품: 머리 H5 상태별 */
const partBase = { reviewId: 'parts', title: '선크림 인스타그램 광고 · 디자인 예시', adText: '', requester: '디자인 예시', format: 'IMAGE', createdAt: '2026-12-04T01:00:00Z', findings: [] }
const qs = (n: number) => Array.from({ length: n }, (_, i) => ({ key: `q${i}`, question: `질문 ${i + 1}` }))
const partReview = (o: Record<string, unknown>) => ({ ...partBase, status: 'COMPLETED', ...o }) as unknown as Review
const partAi = (status: string, questions = 0) => ({ id: 'x', status, input: { ad: '', materials: '', answers: {}, question_round: 0, cutoff: '' }, events: [], result: { ledger: { claims: [], conditions: [] }, questions: qs(questions), opinion: { statements: [{ dimension: 'llm_review', claim_quote: 'x', evidence_sufficiency: 'needs_verification', verdict: 'CHECK', explanation: '', reviewer_actions: [], guidelines: [] }], actions: [], case_comparisons: [], citation_ids: [] } } })
const HEADS: [string, Review][] = [
  ['답변 필요', partReview({ ai: partAi('awaiting_answers', 2) })],
  ['결과', partReview({ ai: partAi('awaiting_human') })],
  ['분석 중', partReview({ status: 'RUNNING', ai: { ...partAi('running'), result: undefined } })],
  ['분석 실패', partReview({ status: 'FAILED', ai: undefined, failureReason: '이미지 분석 실패' })],
]
const Box = ({ title, children }: { title: string; children: React.ReactNode }) => <section style={{ marginBottom: 28 }}><h3 style={{ margin: '0 0 10px', font: '600 13px var(--font-sans)', color: '#5f6c7e' }}>{title}</h3>{children}</section>
const Pad = ({ children }: { children: React.ReactNode }) => <div style={{ background: '#f5f6f9', padding: 32, minHeight: '100vh', fontFamily: 'var(--font-sans)' }}>{children}</div>
const CARD_KINDS: [StateKind, string][] = [['ask', '답할 질문이 있음'], ['check', '새 결과를 아직 안 읽음'], ['ok', '읽음'], ['run', '분석 중'], ['rerun', '답변·수정 반영해 다시 분석 중'], ['stop', '분석이 멈춤']]

function Detail({ review }: { review: Review }) {
  const [r, setReview] = useState(review)
  return <Routes location="/reviews/story-current"><Route element={<Layout previewCounts={{ all: '-', mine: '-' }} />}><Route path="/reviews/story-current" element={<main className="page page-paper has-dock rw-page"><DetailHeader r={r} />
    <ReviewWorkspace r={r} onChange={() => {}} showActions={false} agentActions={{ answer: async answers => { setReview(old => ({ ...old, ai: { ...old.ai!, status: 'awaiting_human', input: { ...old.ai!.input, answers } } })) }, chat: async text => { setReview(old => ({ ...old, chat: [...(old.chat ?? []), { who: 'me', text, at: new Date().toISOString() }] })) } }} /></main>} /></Route></Routes>
}
function Status({ review }: { review: Review }) {
  return <Routes location="/reviews/story-status"><Route element={<Layout previewCounts={{ all: '-', mine: '-' }} />}><Route path="/reviews/story-status" element={<ReviewStatusPage r={review} onChange={() => {}} />} /></Route></Routes>
}

const precedent = (n: number, extra: Partial<ClaimPrecedent> = {}): ClaimPrecedent => { const c = comparison(n); return { case_id: c.case_id, decision_no: c.number, title: c.title, date: c.date, source_url: null, quote: '', issue_summary: c.issue_summary, decision_summary: c.decision_summary, why: c.why, difference: c.difference, validation_status: 'UNVERIFIED', citation_eligible: false, locator_verified: false, reasoning_excerpt: c.reasoning_excerpt, reasoning_source_kind: 'index_excerpt', ...extra } as ClaimPrecedent }
const claim = (precedents: ClaimPrecedent[]): ReviewClaim => ({ claim_id: 'c1', claim_text: '24시간 선명하게', claim_tags: ['지속 시간의 근거'], ai_verdict: 'CHECK', verdict: 'CHECK', reason: '', consumer_impression_summary: '', key_questions: [], required_evidence: ['지속 시간 시험 성적서'], keep_if: '시간 수치와 시험 조건이 소비자에게 함께 전달되는지 확인합니다.', precedents, guidelines: [] } as unknown as ReviewClaim)
function Panel({ c, tab }: { c: ReviewClaim; tab?: 'document' }) {
  const [w, setW] = useState(300)
  return <div style={{ height: 760, width: w, padding: 16, display: 'flex' }} ref={el => { if (tab && el) setTimeout(() => el.querySelector<HTMLButtonElement>('[role=tab]:last-child')?.click()) }}>
    <EvidencePanel claim={c} number={1} title={c.claim_tags[0]} width={w} min={220} max={480} onResize={() => {}} onNudge={d => setW(v => Math.max(220, Math.min(480, v - d)))} onClose={() => {}} />
  </div>
}

const meta = { id: 'review-workspace-current', title: '현재 프론트/검토 상세', parameters: { layout: 'fullscreen', controls: { disable: true }, docs: { disable: true } }, decorators: [(Story) => <RoleProvider><Story /></RoleProvider>] } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>
/* 화면 */
export const Current: Story = { name: '화면 · 결과', render: () => <Detail review={example} /> }
export const Answered: Story = { name: '화면 · 답변 반영 후 (이 정보로 검토했어요)', render: () => <Detail review={answered} /> }
export const Questions: Story = { name: '화면 · 추가 질문 (질문 카드 → 답변이 대화에 남음)', render: () => <Detail review={asking} /> }
export const Waiting: Story = { name: '화면 · 분석 중', render: () => <Detail review={waiting} /> }
export const Failed: Story = { name: '화면 · 분석 실패 (다시 분석 · 원본 다시 올리기 · 삭제)', render: () => <Status review={failed} /> }
/* 부품 */
export const Header: Story = { name: '부품 · 머리 H5 상태별', render: () => <Pad>{HEADS.map(([t, r]) => <Box key={t} title={t}><div style={{ padding: '0 20px', background: '#f5f6f9', border: '1px solid #e0e4ea', borderRadius: 10 }}><DetailHeader r={r} /></div></Box>)}</Pad> }
export const Labels: Story = { name: '부품 · 카드 상태 라벨 (K2 + J1)', render: () => <Pad><Box title="흰 캡슐 + 상태색 아이콘, 끝난 상태는 옅은 회색. 분석 중 · 재분석 중은 브랜드 블루→민트"><div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>{CARD_KINDS.map(([k, d]) => <div key={k} style={{ display: 'grid', gap: 6, justifyItems: 'start' }}><CardStatus kind={k} /><small style={{ color: '#8a95a5', fontSize: 12 }}>{d}</small></div>)}</div></Box></Pad> }
export const CaseButton: Story = { name: '부품 · 관련 심결례 버튼', render: () => <Pad><div className="rw-card" style={{ maxWidth: 520 }}><CaseCta count={2} open={false} /><CaseCta count={2} open /></div></Pad> }
/* 근거 패널 */
export const Compare: Story = { name: '근거 패널 · 핵심 비교', render: () => <Panel c={claim([precedent(1), precedent(2)])} /> }
export const Document: Story = { name: '근거 패널 · 문서 보기', render: () => <Panel c={claim([precedent(1), precedent(2)])} tab="document" /> }
export const Verified: Story = { name: '근거 패널 · 인용 가능 · 원문 링크 있음', render: () => <Panel c={claim([precedent(1, { validation_status: 'VERIFIED', citation_eligible: true, locator_verified: true, source_url: 'https://example.com' })])} /> }
export const Empty: Story = { name: '근거 패널 · 연결된 심결례 없음', render: () => <Panel c={claim([])} /> }
