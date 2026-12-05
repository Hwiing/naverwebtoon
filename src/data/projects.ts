export interface Project {
  id: string;
  shortTitle: string;
  title: string;
  coverTitle: string[];
  category: string;
  service: string;
  url?: string;
  tags: string[];
  summary: string;
  metric: string;
  role: string;
  overview: string;
  problem: string;
  steps: { title: string; body: string }[];
}

export const projects: Project[] = [
  {
    id: "dongne",
    shortTitle: "자연어 검색",
    title: "자연어 파서 모델 학습 및 검색 개선",
    coverTitle: ["의도를 읽는", "작은 언어모델"],
    category: "자연어 처리",
    service: "dongne.cloud",
    url: "https://dongne.cloud",
    tags: ["Decoder-only", "Pre-training", "SFT", "Replay"],
    metric: "검증 NLL 27.98% 감소",
    summary:
      "97M 모델의 사전학습과 SFT. 자연어를 검색 조건으로 바꾸는 과정을 체험합니다.",
    role: "데이터 설계 · 사전학습 · SFT · 검색 연동",
    overview:
      "무료 체험 정보 검색을 위해 자연어를 구조화된 검색 조건으로 해석하는 Decoder-only 모델을 직접 학습했습니다.",
    problem:
      "작은 모델이 복합 검색 조건을 해석하도록 일반 말뭉치와 조건 변환 데이터를 함께 구성했습니다. 추가 학습에서 기존 유형의 손실이 커지자 기존 도메인 예제를 replay하고 학습률을 낮춰 비교했습니다.",
    steps: [
      {
        title: "97M 모델 직접 사전학습",
        body: "24,576 어휘의 고정 토크나이저를 사용해 97,014,400 파라미터 모델에 2.187B 타깃 토큰을 학습했습니다.",
      },
      {
        title: "일반·도메인 SFT와 replay",
        body: "일반 76,837개와 도메인 6,560개의 고유 학습 예제를 구성했습니다. assistant 토큰에만 loss를 적용하고, v3에서는 기존 도메인 유형을 약 24% replay했습니다.",
      },
      {
        title: "상태와 검색 조건 분리",
        body: "지역·활동·비용·카드 조건을 구조화하고 후속 발화로 조건을 변경합니다. 체험에서는 이 계약의 일부를 규칙 기반으로 재구현했습니다.",
      },
    ],
  },
  {
    id: "nonhee",
    shortTitle: "손글씨 인식",
    title: "초등학생 손글씨 인식 모델 파인튜닝",
    coverTitle: ["아이의 생각을", "온전히 읽다"],
    category: "비전 · 멀티모달",
    service: "nonhee.com",
    url: "https://nonhee.com",
    tags: ["Paddle VLM", "LoRA", "OCR", "CER"],
    metric: "개발 CER 8.679 → 7.466%",
    summary:
      "LoRA·입력 해상도·읽기 순서를 실험했습니다. 전사문을 수정하며 문자 오류율을 비교합니다.",
    role: "학습 데이터 · LoRA 파인튜닝 · 입력 경로 비교 · CER 평가",
    overview:
      "초등학생 논술 원고의 전사와 맞춤법 교정을 위해 Paddle 계열 OCR과 VLM을 평가하고 입력 경로와 LoRA 학습을 실험했습니다.",
    problem:
      "손글씨의 획, 읽기 순서와 과잉 출력이 전사 오류를 만들었습니다. 같은 참조에서 입력 경로를 비교하고, 학습 효과와 입력 해상도의 효과를 분리해 평가했습니다.",
    steps: [
      {
        title: "읽기 순서를 반영한 학습 데이터",
        body: "원고의 행·문단을 구성하고 원본·작성자·본문 중복을 점검했습니다. 개발셋과 새로운 작성자의 별도 평가를 구분했습니다.",
      },
      {
        title: "LoRA와 입력 해상도 대조",
        body: "Paddle VLM의 LoRA를 학습하고 전체 페이지·문단·표행·encoded 픽셀 확대 경로를 비교했습니다. 픽셀 예산만 높이는 것과 실제 입력 픽셀을 늘리는 것도 분리했습니다.",
      },
      {
        title: "오류 종류와 평가 분모 추적",
        body: "Unicode NFC와 공백 정규화 후 치환·삭제·삽입을 집계했습니다. 종료 실패와 100%를 넘는 과잉 출력을 포함하며, 전사 오류와 맞춤법 오류를 분리했습니다.",
      },
    ],
  },
  {
    id: "evidence",
    shortTitle: "정보 구조화",
    title: "공정위 심결례 및 기사 정보 구조화",
    coverTitle: ["흩어진 근거를", "명확한 구조로"],
    category: "데이터 · 검색",
    service: "표시광고 검토 AI Agent",
    tags: ["Information Extraction", "PostgreSQL", "Evidence Retrieval"],
    metric: "심결례 2,945건 구조화",
    summary:
      "주장과 판단 근거를 연결했습니다. 필요한 필드를 고르며 전달할 입력을 구성합니다.",
    role: "심결례 구조화 · 기사 DB · 근거 선택 · 출처 연결",
    overview:
      "표시광고 검토 AI Agent에 필요한 심결례·기사 정보를 구조화하고 주장·근거·원문을 연결하는 DB와 검색 계약을 구성했습니다.",
    problem:
      "문서 전체를 전달하는 대신 주장·맥락·근거를 선별할 수 있는 구조가 필요했습니다. 사건과 주장, 근거 단위와 연결 관계를 나누고 원문 식별자와 검증 상태를 보존했습니다.",
    steps: [
      {
        title: "사건·주장·근거 분리",
        body: "심결례를 사건 2,945건, 주장 13,540개, 근거 단위 69,776개와 연결 28,910개로 나눠 적재 기준과 관계를 정의했습니다.",
      },
      {
        title: "출처와 검증 상태 보존",
        body: "원문 ID·해시·출처 연결을 보존합니다. DB에서 읽은 사실, 모델의 비교 표현, 실제 원문 검증을 같은 상태로 취급하지 않습니다.",
      },
      {
        title: "필요한 정보만 전달",
        body: "검색된 사건에서 관련 주장과 맥락·판단 근거를 선택합니다. 체험에서는 합성 사건을 사용해 필드 선택에 따른 실제 입력 문자 수를 계산합니다.",
      },
    ],
  },
  {
    id: "vessel",
    shortTitle: "선박 식별",
    title: "선박 식별 AI 모델 설계",
    coverTitle: ["단서로 찾는", "단 하나의 선박"],
    category: "머신러닝 · 랭킹",
    service: "HarborAI",
    tags: ["Phonetic Matching", "Ranking", "Recall", "LightGBM"],
    metric: "서버 Public 0.717179",
    summary:
      "후보 검색과 랭킹을 분리했습니다. 한글 선박명과 톤수로 매칭 점수의 변화를 확인합니다.",
    role: "EDA · 피처 엔지니어링 · 후보 검색 · 랭커 설계",
    overview:
      "불완전한 입출항 기록을 공식 카탈로그의 선박 ID와 연결하는 프로젝트입니다. EDA와 회귀분석으로 피처를 탐색하고 후보 검색·랭킹 단계의 Recall을 분석했습니다.",
    problem:
      "한글 표기와 영문 카탈로그의 이름이 다르고 톤수가 불완전해 단순 문자열 일치로 식별하기 어려웠습니다. 검색 후보의 누락과 순위 오류를 나누고 선박명의 음차 유사도를 피처로 탐색했습니다.",
    steps: [
      {
        title: "음차 검색 피처",
        body: "한글을 초성·중성·종성으로 분해해 로마자로 바꾸고 비슷한 발음을 정규화했습니다. 이름·음차의 n-gram과 가까운 톤수를 후보 검색에 사용합니다.",
      },
      {
        title: "검색과 순위 평가 분리",
        body: "후보에 정답이 포함되는지와 랭커가 정답을 선택하는지를 구분합니다. 브라우저 체험에서는 공개된 매칭 함수의 이름·톤수 점수를 가상 카탈로그에 적용합니다.",
      },
      {
        title: "서버·로컬 결과 구분",
        body: "HarborAI 팀 제출의 Public 기록과 정렬 고정 후 로컬 선박 분리 검증을 따로 표시했습니다. 초기 해시 순서 의존성과 후속 후보의 미측정 서버 결과도 구분합니다.",
      },
    ],
  },
];
