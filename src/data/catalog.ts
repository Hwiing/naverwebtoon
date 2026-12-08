export interface CatalogEntry {
  category: string;
  description: string;
}

export const catalog: Record<string, CatalogEntry> = {
  dongne: {
    category: "Language Model",
    description: "검색 의도를 구조화하는 소형 언어 모델과 자연어 검색 챗봇.",
  },
  nonhee: {
    category: "Vision AI",
    description: "초등학생 손글씨에 특화한 OCR 파인튜닝과 맞춤법 교정.",
  },
  evidence: {
    category: "Data Search",
    description:
      "광고의 주장과 심결례·기사의 판단 근거를 연결하는 검색 파이프라인.",
  },
  vessel: {
    category: "Machine Learning",
    description: "이름·음차·제원으로 후보를 찾고 학습 기반 랭커로 선박을 식별.",
  },
};
