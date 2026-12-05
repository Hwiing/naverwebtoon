export interface ResearchStudy {
  title: string;
  condition: string;
  headers: string[];
  rows: string[][];
  note: string;
  source: string;
  bars?: { label: string; value: number; display: string }[];
}
export interface ProjectResearch {
  repository: string;
  revision: string;
  demoTitle: string;
  demoMode: string;
  metrics: { value: string; label: string }[];
  studies: ResearchStudy[];
}
export const research: Record<string, ProjectResearch> = {
  dongne: {
    repository: "https://github.com/Hwiing/dongnecloud",
    revision: "10d75604d32c267da17d144bd04731e8e7ec63ec",
    demoTitle: "자연어로 체험 찾기",
    demoMode: "목업 데이터 · 규칙 기반 검색",
    metrics: [
      { value: "97.0M", label: "사전학습 파라미터" },
      { value: "2.187B", label: "학습한 타깃 토큰" },
      { value: "27.98% ↓", label: "도메인 검증 NLL" },
    ],
    studies: [
      {
        title: "SFT와 replay 실험",
        condition:
          "동일 도메인 검증 108개 · assistant 토큰 평균 NLL · 낮을수록 좋음",
        headers: ["학습 단계", "도메인 NLL", "일반 NLL", "선택"],
        rows: [
          ["기본 SFT", "0.096518", "1.382081", "기준"],
          ["v2 · 추가 학습", "0.145279", "1.389754", "부모 모델 유지"],
          ["v3 · 기존 유형 replay", "0.069513", "1.383686", "최종 선택"],
        ],
        note: "일반 검증은 같은 512개 표본. NLL 감소는 검색 정확도나 독립 템플릿의 일반화 성능을 뜻하지 않습니다.",
        source: "docs/pretraining-sft-followup-20261127.md",
        bars: [
          { label: "기본 SFT", value: 0.096518, display: "0.096518" },
          { label: "v2", value: 0.145279, display: "0.145279" },
          { label: "v3", value: 0.069513, display: "0.069513" },
        ],
      },
      {
        title: "학습 데이터 구성",
        condition:
          "반복 epoch와 replay를 고유 예제 수에 중복 합산하지 않은 기록",
        headers: ["구분", "일반 SFT", "도메인 SFT"],
        rows: [
          ["기본 고유 학습 예제", "69,196", "1,560"],
          ["추가 고유 학습 예제", "7,641", "5,000"],
          ["최종 고유 학습 예제", "76,837", "6,560"],
        ],
        note: "97,014,400 파라미터 · 2,187,000,000 학습 labels. 검증·테스트 원본은 유지했고 테스트를 모델 선택에 사용하지 않았습니다.",
        source: "reports/pretraining-20261127/sft/training-summary.json",
      },
    ],
  },
  nonhee: {
    repository: "https://github.com/Hwiing/nonhee",
    revision: "69ba7ff9a37a06319c603b1d26c8185a3c8fd8b8",
    demoTitle: "전사문을 고치며 CER 비교하기",
    demoMode: "목업 전사 · 브라우저 CER 계산",
    metrics: [
      { value: "8.679 → 7.466%", label: "입력 확대 전후 개발 CER" },
      { value: "17건 · 2,143자", label: "같은 평가 참조" },
      { value: "1.87배", label: "인식 시간 증가" },
    ],
    studies: [
      {
        title: "같은 가중치, 다른 이미지 입력",
        condition: "반복 노출된 개발 초안 17건 · 정답 2,143자 · 공백 포함 CER",
        headers: ["입력 경로", "오류", "CER", "17건 인식 시간"],
        rows: [
          ["전체 페이지 · 기본 픽셀", "186", "8.679%", "48.65초"],
          ["자동 문단", "223", "10.406%", "54.35초"],
          ["표행 · 픽셀 예산 2배", "208", "9.706%", "96.55초"],
          [
            "전체 페이지 · 실제 encoded 픽셀 약 2배",
            "160",
            "7.466%",
            "91.21초",
          ],
        ],
        note: "교사가 확정한 독립 시험셋이 아닌 노출 개발 초안입니다. 동일 가중치의 입력 경로 비교이며 LoRA 단독 효과로 해석하지 않습니다.",
        source: "docs/paddle-targeted-study-20261119.md",
        bars: [
          { label: "기본 픽셀", value: 8.679, display: "8.679%" },
          { label: "자동 문단", value: 10.406, display: "10.406%" },
          { label: "픽셀 예산 2배", value: 9.706, display: "9.706%" },
          { label: "실제 encoded 약 2배", value: 7.466, display: "7.466%" },
        ],
      },
      {
        title: "새 작성자 120명의 별도 평가",
        condition:
          "PP-OCRv5 계열 · 같은 120장·120명 · 정답 10,310자 · 2026-11-13",
        headers: ["모델", "페이지 CER", "기반 대비"],
        rows: [
          ["학습 전 PP-OCRv5", "45.63%", "기준"],
          ["LoRA · step 64", "45.40%", "−0.22%p · 원시 집계 기준"],
          ["추가 학습 선택본 · step 300", "47.91%", "+2.29%p"],
        ],
        note: "위 VLM 입력 실험과 다른 모델·평가셋입니다. step 64 개선 차이의 95% 구간은 −0.45~+0.01%p로 0을 포함합니다.",
        source: "docs/ocr-cer-20261113.md",
      },
    ],
  },
  evidence: {
    repository: "https://github.com/Hwiing/p6-4",
    revision: "28b3f19d82623154533e15b91a91170b6d8fdcf5",
    demoTitle: "주장에 맞는 근거 선택하기",
    demoMode: "합성 사건 · 브라우저 구조화 검색",
    metrics: [
      { value: "2,945건", label: "심결례 사건" },
      { value: "13,540개", label: "구조화한 주장" },
      { value: "69,776개", label: "근거 단위" },
    ],
    studies: [
      {
        title: "심결례 구조화 규모",
        condition: "2026-12-01 자료 반영 문서에 기록된 적재 기준 건수",
        headers: ["테이블", "대상", "건수"],
        rows: [
          ["precedent_v2_cases", "사건", "2,945"],
          ["precedent_v2_claims", "주장", "13,540"],
          ["precedent_v2_units", "근거 단위", "69,776"],
          ["precedent_v2_links", "주장·근거 연결", "28,910"],
        ],
        note: "사건·주장·근거 단위와 연결 관계를 분리한 데이터 적재 기준입니다.",
        source: "backend-spring/docs/corpus-v2-handoff.md",
      },
      {
        title: "기사 자료와 기존 데이터 보존",
        condition: "동일 문서의 로컬 격리 검증 기록",
        headers: ["항목", "건수"],
        rows: [
          ["뉴스 사건", "104"],
          ["출처", "372"],
          ["기존 벡터", "396"],
          ["교체한 뉴스 분류", "10"],
          ["분류 관계", "153"],
        ],
        note: "격리 DB의 검증 스냅샷입니다. 체험의 입력 문자 수는 합성 데이터에서 별도로 계산합니다.",
        source: "backend-spring/docs/corpus-v2-handoff.md",
      },
    ],
  },
  vessel: {
    repository: "https://github.com/kchanis1223/HarborAI",
    revision: "05723b0c6eccc16740219014598603a317d7a27a",
    demoTitle: "불완전한 기록으로 선박 찾기",
    demoMode: "가상 카탈로그 · 음차 매칭 재구현",
    metrics: [
      { value: "0.717179", label: "combined 서버 Public 점수" },
      { value: "0.844896", label: "both82 선박 분리 검증" },
      { value: "19초", label: "combined 서버 실행" },
    ],
    studies: [
      {
        title: "서버 제출 결과",
        condition:
          "2026-10-19 제출 · Public 가중점수 = 한글 정확도 × 0.7 + 비한글 정확도 × 0.3",
        headers: ["변형", "Public 점수", "서버 실행"],
        rows: [
          ["literal · 문자·톤수", "0.388959", "13초"],
          ["memory · 재등장 조회", "0.388875", "13초"],
          ["phonetic · 음역 검색", "0.710768", "19초"],
          ["combined · 조회 + 음역", "0.717179", "19초"],
        ],
        note: "팀 저장소의 제출 기록이며 Private 성능은 아닙니다. 초기 제출 엔진에는 해시 순서 의존성이 있어 후속 코드에서 정렬을 고정했습니다.",
        source: "experiments/20261019_phonetic/results/server_results.csv",
        bars: [
          { label: "literal", value: 0.3889588742, display: "0.388959" },
          { label: "memory", value: 0.3888747935, display: "0.388875" },
          { label: "phonetic", value: 0.7107682322, display: "0.710768" },
          { label: "combined", value: 0.7171790182, display: "0.717179" },
        ],
      },
      {
        title: "정렬 고정 후 로컬 재현",
        condition:
          "2026-10-21 · 선박 단위 단일 holdout · 서버 결과와 별도 집계",
        headers: ["변형", "한글 정확도", "비한글 정확도", "가중점수"],
        rows: [
          ["original", "0.747573", "0.981994", "0.817899"],
          ["h82", "0.783172", "0.981994", "0.842818"],
          ["both82", "0.783172", "0.988920", "0.844896"],
        ],
        note: "후속 후보의 서버 점수는 보고되지 않았습니다. 이번 브라우저 체험은 음차·이름·톤수 점수를 재구현하며 RF·LightGBM 모델을 실행하지 않습니다.",
        source:
          "experiments/20261019_phonetic/results/import_local_metrics.csv",
      },
    ],
  },
};
