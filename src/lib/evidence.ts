export const evidenceFields = [
  { key: "claim", label: "주장" },
  { key: "type", label: "유형" },
  { key: "product", label: "제품" },
  { key: "context", label: "맥락" },
  { key: "reason", label: "판단 근거" },
  { key: "action", label: "조치" },
] as const;
export type EvidenceField = (typeof evidenceFields)[number]["key"];
export interface EvidenceCase {
  id: string;
  title: string;
  fields: Record<EvidenceField, string>;
  keywords: string[];
}
export const evidenceCases: EvidenceCase[] = [
  {
    id: "DEMO-E01",
    title: "조건이 빠진 할인 광고",
    keywords: ["할인", "가격", "최저가", "반값", "50%", "쿠폰"],
    fields: {
      claim: "누구나 전 상품 50% 할인",
      type: "가격·할인 조건의 생략",
      product: "온라인 생활용품 구독",
      context:
        "신규 회원의 첫 주문에만 적용되는 쿠폰을 전체 고객 대상의 할인처럼 표시했다.",
      reason:
        "광고의 대상 범위와 실제 쿠폰 적용 대상이 다르며, 첫 주문이라는 제한 조건이 본문에 표시되지 않았다.",
      action:
        "광고 문구에 신규 회원·첫 주문·할인 상한 조건을 함께 표시하도록 수정했다.",
    },
  },
  {
    id: "DEMO-E02",
    title: "제품 전체로 확장된 친환경 표현",
    keywords: ["친환경", "환경", "재활용", "포장", "탄소", "분해"],
    fields: {
      claim: "지구를 위한 100% 친환경 제품",
      type: "환경성 표현의 범위 확대",
      product: "리필형 세제",
      context:
        "재활용 플라스틱을 사용한 포장 용기의 특성을 제품 전체의 환경성으로 표현했다.",
      reason:
        "확인된 자료는 포장 용기의 재질에 한정되며, 내용물과 제조·사용·폐기의 전 과정까지 설명하지 않는다.",
      action:
        "포장 용기에 사용한 재활용 플라스틱 비율과 적용 부위를 명시하는 문구로 변경했다.",
    },
  },
  {
    id: "DEMO-E03",
    title: "시험 범위가 생략된 효과 표현",
    keywords: ["효과", "효능", "개선", "시험", "보습", "임상", "피부"],
    fields: {
      claim: "누구에게나 하루 만에 피부가 개선됩니다",
      type: "시험 결과의 적용 범위 확대",
      product: "보습 크림",
      context:
        "한정된 조건의 보습 시험 결과를 모든 사람의 피부 개선 효과로 일반화했다.",
      reason:
        "시험에서 확인한 측정 항목은 수분량이며, 대상자·측정 시점·사용 조건의 범위가 광고 문구와 일치하지 않는다.",
      action:
        "측정 항목과 시험 조건을 함께 제시하고, 확인하지 않은 효과에 관한 표현을 삭제했다.",
    },
  },
];

export function evidenceDocument(item: EvidenceCase) {
  return `${item.title}\n\n${evidenceFields.map((field) => `${field.label}: ${item.fields[field.key]}`).join("\n\n")}`;
}

export function findEvidence(query: string) {
  const input = query.normalize("NFC").toLowerCase();
  return evidenceCases
    .map((item) => ({
      item,
      matches: item.keywords.filter((word) => input.includes(word)),
    }))
    .filter((result) => result.matches.length)
    .sort(
      (a, b) =>
        b.matches.length - a.matches.length ||
        a.item.id.localeCompare(b.item.id),
    );
}

export function evidencePayload(
  item: EvidenceCase,
  fields: readonly EvidenceField[],
) {
  return JSON.stringify(
    {
      caseId: item.id,
      ...Object.fromEntries(
        evidenceFields
          .filter((field) => fields.includes(field.key))
          .map((field) => [field.key, item.fields[field.key]]),
      ),
    },
    null,
    2,
  );
}
