import type { Draft } from '../lib/workflow'

// Fictional manuscript and measured-in-fixture rectangles for UI demonstration only.
const lines = [
  '나는 친구와 학교애 갔다.',
  '운동장에서 공을 가지고 놀았다.',
  '친구가 넘어져서 손을 잡아주었다.',
  '우리는 다시 함께 공을 찼다.',
  '집에 가서 오늘 이야기를 했다.',
]
const text = lines.join('\n')
const details = [
  {
    quote: '학교애',
    category: 'spelling',
    improvement: '장소를 나타내는 조사 ‘에’를 써야 하는 부분이에요.',
    teaching_strategy: '‘학교에 가다’를 소리 내어 읽고 장소를 나타내는 조사를 찾아보게 해주세요.',
    feedback:
      '친구와 학교에 간 일을 잘 적었어요. 장소를 나타낼 때 어떤 조사를 쓰는지 함께 찾아볼까요?',
  },
  {
    quote: '공을 가지고 놀았다',
    category: 'expression',
    improvement: '어떻게 놀았는지 한 가지 행동을 더 구체적으로 적어볼 수 있어요.',
    teaching_strategy: '운동장에서 공으로 한 행동을 말로 떠올리고 한 문장 덧붙이게 해주세요.',
    feedback: '운동장에서 공으로 무엇을 하며 놀았나요? 기억나는 행동 하나를 더 들려주세요.',
  },
  {
    quote: '손을 잡아주었다',
    category: 'expression',
    improvement: '도움을 준 순간의 모습을 더 자세히 표현해볼 수 있어요.',
    teaching_strategy: '손을 내민 순간의 행동을 차례로 말해보고 그중 하나를 골라 쓰게 해주세요.',
    feedback:
      '친구를 도와준 장면이 떠올라요. 손을 내밀 때 어떤 일이 있었는지 한 가지 더 적어볼까요?',
  },
  {
    quote: '다시 함께',
    category: 'organization',
    improvement: '앞의 일과 다음 행동이 이어지는 과정을 살펴볼 수 있어요.',
    teaching_strategy: '넘어진 친구를 도운 일과 다시 공을 찬 일을 순서대로 이야기하게 해주세요.',
    feedback: '친구를 도운 뒤 다시 놀기까지 어떤 일이 있었나요? 두 장면이 이어지도록 이야기해봐요.',
  },
  {
    quote: '오늘 이야기를 했다',
    category: 'task',
    improvement: '하루 중 가장 전하고 싶은 일을 골라 마무리해볼 수 있어요.',
    teaching_strategy: '집에서 가장 먼저 전했을 일을 학생이 직접 고르고 그 까닭을 말하게 해주세요.',
    feedback: '집에 가서 어떤 이야기를 가장 먼저 했나요? 오늘 가장 기억에 남은 일을 골라 적어봐요.',
  },
]
export const legacyReviewDraft: Draft = {
  id: 'storybook-draft',
  revision: 1,
  content_hash: 'a'.repeat(64),
  payload: {
    schema_version: 1,
    student_id: 'example-1',
    student_name: '예시 학생',
    grade: 2,
    topic: '기억에 남는 하루',
    plan: ['correction', 'portfolio', 'parent_message'],
    warnings: [],
    model: { id: 'storybook-fixture', digest: 'storybook-fixture' },
    source: { asset_id: 'example-photo', ocr_text: text, final_transcription: text },
    correction: {
      feedback:
        '친구와 함께한 하루를 순서대로 잘 적었어요. 기억나는 장면을 조금 더 자세히 들려주세요.',
      rubric_version: 'storybook-fixture',
      findings: details.map((detail, index) => {
        const start = text.indexOf(detail.quote)
        const column = lines[index].indexOf(detail.quote)
        return {
          id: `f${index + 1}`,
          ...detail,
          start,
          end: start + detail.quote.length,
          suggestion: '스토리북 내부 데이터',
          reason: detail.improvement,
          decision: 'accept',
          regions: [
            {
              x: (100 + column * 31) / 900,
              y: (120 + index * 100 - 29) / 680,
              width: (detail.quote.length * 31) / 900,
              height: 37 / 680,
            },
          ],
        }
      }),
    },
    portfolio: {
      summary: '이번 달의 글쓰기 기록',
      limitation: '이전에 승인된 원고가 없어 성장 변화는 아직 비교하지 않아요.',
      period_start: '2026-11-01',
      period_end: '2026-11-04',
      source_ids: [],
      samples: [],
      current_draft_quote: text.slice(0, 160),
    },
    message: {
      body: '예시 학생 학부모님, 2026-11-04 글쓰기 소식입니다.\n\n이번 글에서는 친구와 학교에 간 일부터 집에서 하루를 이야기한 일까지 시간의 흐름을 따라 경험을 정리했어요. 특히 넘어진 친구의 손을 잡아주었다는 행동이 담겨 있어, 읽는 사람이 그때의 장면을 떠올릴 수 있습니다. 아이가 직접 고른 경험과 표현을 먼저 인정해 주시면 좋겠습니다.\n\n조금 더 살펴볼 부분은 장소를 나타내는 조사와 장면을 구체적으로 설명하는 방법이에요. 학교에 간 일을 적은 부분에서는 조사를 확인하고, 공을 가지고 논 부분에서는 어떤 행동을 했는지 한 가지를 더 덧붙여볼 수 있습니다. 여러 문장을 한꺼번에 고치기보다 한 부분씩 읽으며 다듬는 연습을 권합니다.\n\n이전의 짧은 글에서는 친구와 놀았다는 경험이 중심이었다면, 이번 글에는 친구를 도운 행동과 그 뒤의 일이 함께 담겨 있어요. 다만 두 글의 주제와 길이가 달라 이것만으로 성장을 단정하기보다는, 경험을 풀어내는 방식이 어떻게 달라졌는지 원문을 나란히 놓고 살펴보면 좋겠습니다.\n\n다음에는 아이가 가장 전하고 싶은 장면을 하나 고르고, 그때 어떤 일이 있었는지 말로 이야기한 뒤 한 문장으로 적어보게 해주세요. 가정에서도 정답 문장을 먼저 알려주시기보다 어떤 모습이 떠오르는지 물어봐 주세요. 아이가 고른 낱말과 생각을 존중하며 소리 내어 읽어보는 시간을 가져보시면 좋겠습니다.',
      sections: {
        strength:
          '이번 글에서는 친구와 학교에 간 일부터 집에서 하루를 이야기한 일까지 시간의 흐름을 따라 경험을 정리했어요. 특히 넘어진 친구의 손을 잡아주었다는 행동이 담겨 있어, 읽는 사람이 그때의 장면을 떠올릴 수 있습니다. 아이가 직접 고른 경험과 표현을 먼저 인정해 주시면 좋겠습니다.',
        improvement:
          '조금 더 살펴볼 부분은 장소를 나타내는 조사와 장면을 구체적으로 설명하는 방법이에요. 학교에 간 일을 적은 부분에서는 조사를 확인하고, 공을 가지고 논 부분에서는 어떤 행동을 했는지 한 가지를 더 덧붙여볼 수 있습니다. 여러 문장을 한꺼번에 고치기보다 한 부분씩 읽으며 다듬는 연습을 권합니다.',
        context:
          '이전의 짧은 글에서는 친구와 놀았다는 경험이 중심이었다면, 이번 글에는 친구를 도운 행동과 그 뒤의 일이 함께 담겨 있어요. 다만 두 글의 주제와 길이가 달라 이것만으로 성장을 단정하기보다는, 경험을 풀어내는 방식이 어떻게 달라졌는지 원문을 나란히 놓고 살펴보면 좋겠습니다.',
        guidance:
          '다음에는 아이가 가장 전하고 싶은 장면을 하나 고르고, 그때 어떤 일이 있었는지 말로 이야기한 뒤 한 문장으로 적어보게 해주세요. 가정에서도 정답 문장을 먼저 알려주시기보다 어떤 모습이 떠오르는지 물어봐 주세요. 아이가 고른 낱말과 생각을 존중하며 소리 내어 읽어보는 시간을 가져보시면 좋겠습니다.',
      },
      session_date: '2026-11-04',
      teacher_notes: '친구와 함께한 하루를 글로 표현했어요.',
    },
  },
}
function drawManuscript(lines: string[], height = 680) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${height}" viewBox="0 0 900 ${height}"><rect width="900" height="${height}" fill="#fff"/><rect x="36" y="35" width="828" height="${height - 70}" rx="8" fill="#fff" stroke="#e5e5e5"/>${lines.map((line, index) => `<line x1="80" x2="820" y1="${132 + index * 100}" y2="${132 + index * 100}" stroke="#e5e5e5"/><text font-family="serif" font-size="30" fill="#111">${[...line].map((character, column) => `<tspan x="${100 + column * 31}" y="${120 + index * 100}">${character}</tspan>`).join('')}</text>`).join('')}</svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
export const manuscriptImage = drawManuscript(lines)
export const strongManuscriptImage = drawManuscript(
  lines.map((line) => line.replace('학교애', '학교에')),
)

// Current examples show one necessary correction and one optional extension.
export const reviewDraft: Draft = {
  ...legacyReviewDraft,
  payload: {
    ...legacyReviewDraft.payload,
    correction: {
      ...legacyReviewDraft.payload.correction!,
      assessment: {
        strength: '친구를 도운 행동과 그 뒤에 이어진 일을 구체적으로 표현했어요.',
        improvement: '장소를 나타내는 조사 표기를 확인해요.',
        teaching_strategy: '장소 표현을 소리 내어 읽으며 조사를 확인해요.',
        grade: 2,
        disposition: 'revise',
      },
      findings: legacyReviewDraft.payload
        .correction!.findings.slice(0, 2)
        .map((finding, index) => ({
          ...finding,
          disposition: index === 0 ? 'revise' : 'optional',
          student_feedback_status: 'ready',
          feedback:
            index === 0
              ? '‘학교애’를 ‘학교에’로 바꾸어 읽어볼까요?'
              : '원한다면 ‘공을 가지고 놀았다’에서 공으로 어떤 놀이를 했는지 더 들려줄까요?',
        })),
    },
  },
}

// All source text below is fictional; these anchors illustrate the document UI.
export const portfolioFixture: NonNullable<Draft['payload']['portfolio']> = {
  summary: '문장에서 관찰한 차이',
  limitation: '두 과제의 요구와 글의 길이가 달라 전반적인 성장으로 단정하지 않습니다.',
  period_start: '2026-11-01',
  period_end: '2026-11-04',
  source_ids: ['past', 'current'],
  current_draft_quote: null,
  samples: [
    {
      record_id: 'past',
      date: '2026-11-01',
      date_kind: 'lesson',
      topic: '친구와 보낸 시간',
      quote: '친구를 도왔다.',
      full_text: '친구를 도왔다.',
      characters: 8,
      excerpted: false,
      strength: '행동을 한 문장으로 표현함',
    },
    {
      record_id: 'current',
      date: '2026-11-04',
      date_kind: 'lesson',
      topic: '도움을 준 하루',
      quote: '친구가 넘어져서 손을 잡아주었다.',
      full_text: '친구가 넘어져서 손을 잡아주었다. 우리는 다시 함께 공을 찼다.',
      characters: 38,
      excerpted: true,
      strength: '도운 이유와 행동을 구체적으로 표현함',
    },
  ],
  evidence: {
    version: 'writing-evidence-v1',
    teacher_verified: false,
    readings: [],
    comparisons: [
      {
        id: 'c1',
        criterion: 'specificity',
        before: {
          run_id: 'past',
          source_hash: 'fixture',
          quote: '친구를 도왔다.',
          start: 0,
          end: 8,
        },
        after: {
          run_id: 'current',
          source_hash: 'fixture',
          quote: '친구가 넘어져서 손을 잡아주었다.',
          start: 0,
          end: 20,
        },
        observation:
          '도움을 주었다는 말에 그친 앞선 문장과 달리, 뒤의 문장에는 넘어진 상황과 손을 잡은 행동이 함께 나타납니다.',
        limitation: '과제 요구가 달라 이 차이만으로 표현 능력의 성장을 판단하지 않습니다.',
        source_confirmed: false,
      },
    ],
  },
}

export const portraitManuscriptImage = drawManuscript(lines, 1240)
export const portraitReviewDraft: Draft = {
  ...legacyReviewDraft,
  payload: {
    ...legacyReviewDraft.payload,
    correction: {
      ...legacyReviewDraft.payload.correction!,
      findings: legacyReviewDraft.payload.correction!.findings.map((f) => ({
        ...f,
        regions: f.regions?.map((r) => ({
          ...r,
          y: (r.y * 680) / 1240,
          height: (r.height * 680) / 1240,
        })),
      })),
    },
  },
}
