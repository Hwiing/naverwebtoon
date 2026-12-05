export interface Project {
  id: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  coverTitle: string[];
  coverEnglish: string;
  category: string;
  service: string;
  url?: string;
  tags: string[];
  summary: string;
  metric: string;
  metricLabel: string;
  role: string;
  overview: string;
  problem: string;
  steps: { title: string; body: string }[];
  result: string;
  pipeline: string[];
  notes: string[];
}

export const projects: Project[] = [
  {
    id: "dongne",
    shortTitle: "자연어 검색",
    title: "자연어 파서 모델 학습 및 검색 개선",
    subtitle: "작은 모델이 사용자의 검색 의도를 이해하기까지",
    coverTitle: ["의도를 읽는", "작은 언어모델"],
    coverEnglish: "SMALL MODEL, BIG INTENT",
    category: "자연어 처리",
    service: "dongne.cloud",
    url: "https://dongne.cloud",
    tags: ["Decoder-only", "Pre-training", "SFT"],
    summary:
      "60M·100M 모델을 직접 사전학습하고, 자연어를 검색 조건으로 연결했습니다.",
    metric: "60M · 100M",
    metricLabel: "직접 사전학습한 모델 규모",
    role: "데이터셋 설계 · 모델 사전학습 · SFT · 검색 연동",
    overview:
      "무료 체험 정보를 제공하는 웹사이트에 자연어 검색 챗봇을 개발했습니다. 사용자의 일상적인 표현을 서비스에서 처리할 수 있는 검색 조건으로 바꾸는 자연어 파서 모델을 학습했습니다.",
    problem:
      "제한된 파라미터로도 검색 의도를 해석해야 했습니다. 일반적인 문장 이해와 검색 조건 변환을 함께 학습할 수 있도록 사전학습 단계부터 데이터 구성을 설계했습니다.",
    steps: [
      {
        title: "검색을 위한 데이터셋 설계",
        body: "일반 말뭉치와 자연어를 기계가 처리할 수 있는 검색 조건으로 변환하는 데이터를 함께 구성했습니다.",
      },
      {
        title: "Decoder-only 모델 직접 사전학습",
        body: "60M·100M 규모의 모델을 직접 사전학습하며, 작은 모델이 검색 의도를 표현하도록 학습했습니다.",
      },
      {
        title: "SFT와 복합 조건 검색",
        body: "이후 SFT를 진행하고 검색 서비스와 연결해 복합 조건 검색을 일부 구현했습니다.",
      },
    ],
    result:
      "자연어를 검색 조건으로 변환하는 흐름을 서비스에 연결했습니다. SFT 이후 복합 조건 검색을 일부 구현했으며, 데이터 설계부터 모델 학습과 서비스 연동까지 경험했습니다.",
    pipeline: ["자연어 질문", "파서 모델", "검색 조건", "정보 검색"],
    notes: [
      "데이터셋 구성과 검색 조건 스키마",
      "사전학습 및 SFT 실험 비교",
      "복합 조건 검색 사례와 한계",
    ],
  },
  {
    id: "nonhee",
    shortTitle: "손글씨 인식",
    title: "초등학생 손글씨 인식 모델 파인튜닝",
    subtitle: "아이의 글씨를, 아이의 생각 그대로 읽기 위해",
    coverTitle: ["아이의 생각을", "온전히 읽다"],
    coverEnglish: "READ BETWEEN THE LINES",
    category: "비전 · 멀티모달",
    service: "nonhee.com",
    url: "https://nonhee.com",
    tags: ["Paddle VLM", "LoRA", "OCR"],
    summary:
      "손글씨에 맞춘 학습 실험으로 문자 오류율을 43%에서 10%로 낮췄습니다.",
    metric: "43% → 10%",
    metricLabel: "문자 오류율(CER) 개선",
    role: "학습 데이터 구성 · LoRA 파인튜닝 · 인식 성능 평가",
    overview:
      "초등학생의 논술 원고를 전사하고 맞춤법을 교정하는 서비스를 개발했습니다. 범용 모델이 읽기 어려워하는 학생 손글씨의 인식 성능을 개선하는 데 집중했습니다.",
    problem:
      "자유로운 글자 형태와 문장 배치 때문에 범용 모델의 전사 결과에 오류가 발생했습니다. 이미지 입력과 학습 데이터 구성을 함께 조정하며 인식 성능을 실험했습니다.",
    steps: [
      {
        title: "Paddle VLM에 LoRA 적용",
        body: "범용 모델을 초등학생 손글씨에 맞추기 위해 LoRA를 적용해 파인튜닝했습니다.",
      },
      {
        title: "이미지 해상도와 데이터 증강 실험",
        body: "인코더 입력 이미지의 해상도를 확대하고 데이터 증강을 적용하며 인식 결과를 비교했습니다.",
      },
      {
        title: "읽기 순서를 반영한 학습",
        body: "문장 읽기 순서를 반영해 학습 데이터를 구성하고 문자 오류율(CER)로 개선 효과를 확인했습니다.",
      },
    ],
    result:
      "문자 오류율(CER)을 43%에서 10%로 낮췄습니다. 모델 파인튜닝과 함께 입력 해상도, 데이터 증강, 읽기 순서 등 데이터 표현 방식을 실험했습니다.",
    pipeline: ["손글씨 원고", "이미지 전처리", "VLM + LoRA", "전사 · 교정"],
    notes: [
      "익명화된 원고와 전사 결과 예시",
      "해상도·증강·읽기 순서 실험",
      "CER 평가 기준과 오류 분석",
    ],
  },
  {
    id: "evidence",
    shortTitle: "정보 구조화",
    title: "공정위 심결례 및 기사 정보 구조화",
    subtitle: "흩어진 문서에서, 인용할 수 있는 근거로",
    coverTitle: ["흩어진 근거를", "명확한 구조로"],
    coverEnglish: "FROM DOCUMENTS TO EVIDENCE",
    category: "데이터 · 검색",
    service: "표시광고 검토 AI Agent",
    tags: ["Information Extraction", "Database", "LLM"],
    summary:
      "비정형 문서를 구조화해 근거 검색과 인용 신뢰도를 개선하고자 했습니다.",
    metric: "문서 → DB",
    metricLabel: "검색에 필요한 근거 중심으로 구조화",
    role: "정보 추출 · DB 구조화 · 검색 및 토큰 사용량 비교",
    overview:
      "표시광고 검토 AI Agent의 근거 검색과 인용 신뢰도를 개선하고자 공정위 심결례와 기사 정보를 구조화했습니다. 비정형 문서에서 검토에 필요한 정보를 분리해 DB로 구성했습니다.",
    problem:
      "원문 전체를 LLM에 전달하면 필요한 근거가 아닌 부분까지 입력하게 되고 인용 오류가 발생할 수 있습니다. 필요한 정보를 선별해 전달하는 구조를 만들고자 했습니다.",
    steps: [
      {
        title: "심결례의 의미 단위 분해",
        body: "주장, 위반 유형, 제품, 맥락, 판단 근거, 조치 등 검색과 검토에 필요한 필드를 정의했습니다.",
      },
      {
        title: "비정형 정보를 DB로 구조화",
        body: "문서에 흩어져 있는 정보를 필드별로 나누고, 필요한 근거를 선별할 수 있도록 DB로 구성했습니다.",
      },
      {
        title: "구조화 전후 비교",
        body: "원문 전체를 전달하는 방식과 구조화된 정보를 선별하는 방식을 비교해 검색 시간과 토큰 사용량을 확인했습니다.",
      },
    ],
    result:
      "구조화 전후를 비교해 검색 시간과 토큰 사용량이 감소했음을 확인했습니다. 필요한 근거를 중심으로 LLM에 전달해 원문 전체 입력 시 발생하는 인용 오류를 줄이고자 했습니다.",
    pipeline: ["심결례 · 기사", "정보 추출", "구조화 DB", "근거 검색"],
    notes: [
      "필드 정의와 구조화된 문서 예시",
      "검색 시간·토큰 사용량 비교",
      "근거 검색 및 인용 검증 사례",
    ],
  },
  {
    id: "vessel",
    shortTitle: "선박 식별",
    title: "선박 식별 AI 모델 설계",
    subtitle: "불완전한 기록에서, 같은 선박의 단서를 찾다",
    coverTitle: ["단서로 찾는", "단 하나의 선박"],
    coverEnglish: "FIND THE RIGHT VESSEL",
    category: "머신러닝 · 랭킹",
    service: "선박 식별 모델",
    tags: ["LightGBM", "Feature Engineering", "Ranking"],
    summary:
      "후보 검색기와 랭커를 분리하고, 선박 식별에 유효한 피처를 탐색했습니다.",
    metric: "검색 + 랭킹",
    metricLabel: "단계별 Recall로 오류 원인 분석",
    role: "EDA · 피처 엔지니어링 · 후보 검색 및 랭커 설계",
    overview:
      "불완전한 입출항 기록을 바탕으로 표준 선박 제원 카탈로그에서 해당 선박을 식별하는 모델을 설계했습니다. 후보를 찾는 단계와 후보의 순위를 정하는 단계를 분리해 접근했습니다.",
    problem:
      "기록의 누락과 표현 차이로 인해 단순한 일치 여부만으로 선박을 찾기 어려웠습니다. 피처의 유효성을 탐색하고, 검색 및 랭킹 단계별로 오류 원인을 구분할 필요가 있었습니다.",
    steps: [
      {
        title: "EDA와 피처 유효성 탐색",
        body: "EDA와 다중회귀분석으로 피처의 유효성을 탐색했습니다. 선박명의 음차 유사도 등 식별에 유의미한 피처를 발굴했습니다.",
      },
      {
        title: "후보 검색기와 랭커 분리",
        body: "카탈로그에서 후보를 검색하는 단계와 후보 간 순위를 매기는 단계를 분리하고 LightGBM으로 랭커를 학습했습니다.",
      },
      {
        title: "Recall을 활용한 오류 분석",
        body: "검색 및 랭킹 단계별 Recall을 활용해 정답 후보가 누락되는 지점과 순위 오류의 원인을 분석했습니다.",
      },
    ],
    result:
      "후보 검색과 랭킹을 분리한 식별 모델을 설계하고 LightGBM 랭커를 학습했습니다. 선박명의 음차 유사도 등 유의미한 피처를 발굴하고 단계별 오류 원인을 분석했습니다.",
    pipeline: ["입출항 기록", "후보 검색", "LightGBM 랭커", "선박 식별"],
    notes: [
      "입출항 데이터 EDA와 피처 정의",
      "후보 검색 및 랭킹 구조",
      "단계별 Recall과 오류 유형",
    ],
  },
];
