export interface ModelStage {
  title: string;
  description: string;
  parts?: string[];
  badge?: string;
  emphasis?: boolean;
}
export interface ModelStructure {
  name: string;
  input: { title: string; description: string; example?: string };
  stages: ModelStage[];
  output: { title: string; description: string; example?: string };
  details: { label: string; value: string }[];
}
export const modelStructures: Record<string, ModelStructure> = {
  dongne: {
    name: "Decoder-only Transformer",
    input: {
      title: "자연어 질의",
      description: "토크나이저로 문장을 토큰 ID로 변환",
      example: "서울에서 무료 요가 찾아줘",
    },
    stages: [
      { title: "Token Embedding", description: "토큰 ID → 학습된 벡터" },
      {
        title: "Decoder Blocks",
        emphasis: true,
        description: "이전 토큰을 참조해 문맥 해석",
        parts: [
          "Causal Self-Attention",
          "Feed-Forward Network",
          "Residual · Normalization",
        ],
        badge: "블록 반복",
      },
      { title: "LM Head", description: "다음 토큰을 순차적으로 예측" },
    ],
    output: {
      title: "검색 조건",
      description: "질의를 기계가 처리할 수 있는 조건으로 구조화",
      example: "지역  서울\n활동  요가\n비용  무료",
    },
    details: [
      { label: "모델 규모", value: "60M · 100M 계열 직접 사전학습" },
      { label: "학습 데이터", value: "일반 말뭉치 + 자연어 → 검색 조건" },
      {
        label: "후속 학습",
        value: "지도 미세조정 · 이전 예제를 섞어 기존 유형 유지",
      },
    ],
  },
  nonhee: {
    name: "PaddleOCR-VL-1.6 + LoRA",
    input: {
      title: "손글씨 이미지",
      description: "원고를 페이지·행·문단 단위로 구성",
      example: "이미지 패치 + 전사 지시문",
    },
    stages: [
      {
        title: "Vision Encoder",
        description: "글씨의 획과 시각적 특징 추출",
        parts: ["Patch Embedding", "Attention · MLP"],
        badge: "LoRA · 선형층 162개",
      },
      {
        title: "Projector",
        description: "이미지 특징을 언어 모델의 입력 공간으로 연결",
        parts: ["Linear Projection"],
        badge: "LoRA · 선형층 2개",
      },
      {
        title: "Text Decoder",
        description: "시각 특징과 문맥으로 원문 생성",
        parts: ["Causal Attention", "MLP · Output Head"],
        badge: "LoRA · 선형층 126개",
      },
    ],
    output: {
      title: "전사 텍스트",
      description: "문장 읽기 순서에 맞춘 원문을 맞춤법 교정에 전달",
      example: "이미지 → 아이가 쓴 문장",
    },
    details: [
      { label: "학습 방식", value: "기반 가중치 고정 · LoRA 잔차 학습" },
      {
        label: "학습 대상",
        value: "비전 162 + 연결 2 + 언어 126 = 선형층 290개",
      },
      {
        label: "실험 항목",
        value: "입력 해상도 · 증강 · 학습 레이어·데이터 배합",
      },
    ],
  },
  evidence: {
    name: "Hybrid Retrieval + LLM",
    input: {
      title: "광고 이미지·문구",
      description: "검토할 표현과 제품·사용 맥락",
      example: "이미지 + 광고 문장",
    },
    stages: [
      {
        title: "주장 추출",
        description: "OCR·VLM으로 광고의 핵심 주장과 쟁점 추출",
      },
      {
        title: "병렬 근거 검색",
        description: "구조화한 심결례·기사에서 관련 근거 검색",
        parts: ["BM25 키워드 검색", "Embedding 벡터 검색"],
        badge: "두 검색 결과 통합",
      },
      {
        title: "RRF",
        emphasis: true,
        description: "검색 순위를 융합해 상위 후보 선별",
        parts: ["Top 3 근거 후보"],
      },
      {
        title: "LLM 검토",
        description: "주장과 근거를 대조해 위험과 수정 방향 판단",
        parts: ["법적 쟁점", "사회문화적 위험"],
      },
    ],
    output: {
      title: "근거 기반 검토",
      description: "광고의 문제점·인용 근거·수정 제안",
      example: "주장 ↔ 판단 근거 ↔ 원문",
    },
    details: [
      { label: "검색 단위", value: "사건 · 주장 · 맥락 · 판단 근거" },
      { label: "모델 입력", value: "원문 전체 대신 관련 근거 선별" },
      {
        label: "선택한 구조",
        value: "BM25 + 벡터 + RRF · 학습형 랭커 추가 보류",
      },
    ],
  },
  vessel: {
    name: "Candidate Retrieval + LightGBM Ranker",
    input: {
      title: "불완전한 선박 기록",
      description: "선박명·톤수·국적·선종과 공식 제원 카탈로그",
      example: "한글·영문 표기 차이 + 결측·오차",
    },
    stages: [
      {
        title: "후보 검색기",
        description: "전체 카탈로그에서 비교할 선박 후보 축소",
        parts: ["이름·음차 n-gram", "근접 톤수"],
      },
      {
        title: "피처 구성",
        description: "입출항 기록과 각 후보의 일치 정도 계산",
        parts: ["문자·음차 유사도", "톤수 차이·결측", "국적·선종"],
      },
      {
        title: "LightGBM 랭커",
        emphasis: true,
        description: "후보별 피처를 학습해 매칭 점수와 순위 산출",
        parts: ["후보별 점수", "최상위 후보 선택"],
      },
    ],
    output: {
      title: "선박 ID",
      description: "입출항 기록 한 건에 카탈로그의 선박 한 척 연결",
      example: "target_vessel_id",
    },
    details: [
      { label: "피처 탐색", value: "EDA · 다중회귀분석" },
      { label: "검색 평가", value: "후보에 정답이 포함되는지 Recall 확인" },
      {
        label: "랭킹 평가",
        value: "후보 내 순위 오류와 정답 누락을 분리 분석",
      },
    ],
  },
};
