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
  context?: string;
  thumbnail?: string;
  thumbnailAlt?: string;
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
    thumbnail: "covers/dongne.png",
    thumbnailAlt: "동네클라우드 웹툰형 프로젝트 포스터",
    url: "https://dongne.cloud",
    tags: ["Decoder-only", "Pre-training", "SFT", "Replay"],
    metric: "60M · 100M 모델 직접 사전학습",
    summary:
      "무료 체험 정보를 자연어로 찾는 챗봇. 직접 사전학습한 모델을 검색 서비스에 연결했습니다.",
    role: "데이터 설계 · 사전학습 · SFT · 검색 연동",
    overview:
      "무료 체험 정보 검색을 위해 자연어를 구조화된 검색 조건으로 해석하는 Decoder-only 모델을 직접 학습했습니다.",
    problem:
      "지역, 비용, 활동, 이용 조건을 각각 선택하는 대신 일상적인 문장으로 원하는 무료 체험을 찾게 하고 싶었습니다. 제한된 파라미터의 모델이 검색 의도를 해석하도록 자연어를 기계가 처리할 수 있는 조건으로 바꾸는 과제를 설계했습니다.",
    steps: [
      {
        title: "60M·100M Decoder-only 모델 사전학습",
        body: "일반 말뭉치와 자연어를 검색 조건으로 변환하는 데이터를 사전학습 단계부터 함께 구성했습니다. 100M 계열의 97,014,400 파라미터 모델에는 2.187B 타깃 토큰을 학습했습니다.",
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
    thumbnail: "covers/nonhee.png",
    thumbnailAlt: "논희 웹툰형 프로젝트 포스터",
    url: "https://nonhee.com",
    tags: ["Paddle VLM", "LoRA", "OCR", "CER"],
    metric: "문자 오류율 CER 43% → 7%",
    summary:
      "논술 강사의 원고 전사와 맞춤법 교정을 자동화해, 실제 업무에 활용할 수 있도록 제공했습니다.",
    role: "학습 데이터 · LoRA 파인튜닝 · 입력 경로 비교 · CER 평가",
    overview:
      "초등학생 논술 원고의 전사와 맞춤법 교정을 위해 Paddle 계열 OCR과 VLM을 평가하고 입력 경로와 LoRA 학습을 실험했습니다.",
    problem:
      "논술 강사인 친구의 원고지 첨삭, 학생별 개선 기록, 학부모 문자 작성에 드는 시간을 줄이고자 시작했습니다. 비용을 낮추기 위해 Mac을 로컬 서버로 사용했지만, 부정확한 손글씨 전사가 후속 작업의 병목이 되었습니다. CER 5% 미만을 목표로 작은 PaddleOCR-VL을 초등학생 필체에 특화했습니다.",
    steps: [
      {
        title: "3.7만 원본을 17만 학습 단위로 구성",
        body: "AI Hub 손글씨 원본 약 3.7만 건을 단어·행·문단 약 17만 개로 구조화했습니다. 부족한 장문은 직접 수집·전사하고 문장 읽기 순서를 반영했습니다.",
      },
      {
        title: "B300 학습과 Apple MLX 학습기 구현",
        body: "NVIDIA B300에서 PaddleOCR-VL-1.6의 290개 선형층에 LoRA를 적용해 1 Epoch 학습했습니다. 이후 Apple MLX 기반 LoRA 학습기를 직접 구현해 데이터 배합, 학습 레이어, 입력 해상도와 촬영 증강을 반복 비교했습니다.",
      },
      {
        title: "전사·맞춤법 교정을 실제 업무에 제공",
        body: "사전에 분리한 테스트셋에서 CER 약 7%를 얻었습니다. 목표한 5% 미만과 종합 첨삭 완성에는 이르지 못했지만, 원고 전사와 맞춤법 교정 기능을 제공해 친구가 실제 업무에 활용하고 있습니다.",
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
    thumbnail: "covers/evidence.png",
    thumbnailAlt: "애드체키 웹툰형 프로젝트 포스터",
    tags: ["Information Extraction", "PostgreSQL", "Evidence Retrieval"],
    metric: "BM25 · Vector · RRF · Top 3",
    summary:
      "광고의 주장과 관련 근거를 연결하는 애드체키. PM으로 서비스 구조 설계, 코드 통합과 QA를 담당했습니다.",
    context: "SKALA · 2026.07–2026.12 · 5명 · PM",
    role: "심결례 구조화 · 기사 DB · 근거 선택 · 출처 연결",
    overview:
      "표시광고 검토 AI Agent에 필요한 심결례·기사 정보를 구조화하고 주장·근거·원문을 연결하는 DB와 검색 계약을 구성했습니다.",
    problem:
      "마케팅 담당자의 빠른 배포와 법무 담당자의 꼼꼼한 검토 사이에서 발생하는 비효율을 줄이고자 했습니다. 광고와 과거 사례의 표현뿐 아니라 법적 쟁점, 주요 사실과 판단 근거가 유사한 사건을 찾아야 했고, 법률 검토만으로 놓치기 쉬운 사회문화적 위험도 함께 다루고자 했습니다.",
    steps: [
      {
        title: "광고 주장과 근거를 구조화",
        body: "OCR·VLM으로 광고 이미지와 문구의 핵심 주장·쟁점을 추출합니다. 공정위 심결례와 기사 정보를 주장, 위반 유형, 제품, 맥락, 판단 근거, 조치로 나눠 필요한 근거만 선택하도록 DB를 구성했습니다.",
      },
      {
        title: "하이브리드 검색과 RRF 재정렬",
        body: "BM25 키워드 검색과 임베딩 기반 벡터 검색을 병행하고 RRF로 결과를 재정렬합니다. 상위 3개 후보는 Agent가 다시 검토해 광고의 문제점과 수정 방향을 제시하는 데 활용합니다.",
      },
      {
        title: "실험과 개발 비용을 고려한 팀 의사결정",
        body: "관련도 평가 데이터로 LightGBM 랭커를 학습하는 방식을 제안했지만, 비교에서 추가 개발에 상응하는 개선이 확인되지 않아 기존 구조를 유지했습니다. 이후 사회문화적 위험 검토로 범위를 넓히고 PM으로 코드 통합, 테스트 케이스 작성과 QA를 진행했습니다.",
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
    thumbnail: "covers/vessel.png",
    thumbnailAlt: "선박 식별 AI 모델 웹툰형 프로젝트 포스터",
    tags: ["Phonetic Matching", "Ranking", "Recall", "LightGBM"],
    metric: "Public 최고 0.95231",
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
        title: "후보 검색과 LightGBM 랭커 설계",
        body: "EDA와 다중회귀분석으로 피처의 유효성을 탐색하고 후보 검색기와 랭커를 분리했습니다. LightGBM으로 랭커를 학습하고 Recall로 검색 단계의 정답 누락과 랭킹 단계의 선택 오류를 분석했습니다.",
      },
      {
        title: "Public 최고 점수 0.95231",
        body: "최종 Public 최고 점수는 0.95231입니다. 후보 검색의 정답 누락과 랭커의 선택 오류를 단계별로 분석하고, 식별에 유효한 피처를 개선했습니다.",
      },
    ],
  },
];
