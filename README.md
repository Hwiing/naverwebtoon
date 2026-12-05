# HWIING 포트폴리오

네이버웹툰의 작품 목록을 참고한 Vue·TypeScript 포트폴리오. 마루부리 폰트를 직접 제공하며 GitHub Pages에 배포합니다.

| 페이지      | 체험                            | 경로                   |
| ----------- | ------------------------------- | ---------------------- |
| 메인        | 프로젝트 검색·분류              | `/#/`                  |
| 자연어 검색 | 복합 조건·후속 검색             | `/#/projects/dongne`   |
| 손글씨 인식 | 전사 편집·문자별 차이·CER 계산  | `/#/projects/nonhee`   |
| 정보 구조화 | 근거 검색·필드 선택·입력량 비교 | `/#/projects/evidence` |
| 선박 식별   | 음차·톤수 매칭·가중치 비교      | `/#/projects/vessel`   |

<https://hwiing.github.io/naverwebtoon/>

## 실행

Node.js 24 권장. 테스트는 Node의 TypeScript type stripping을 사용합니다.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

로컬 주소의 `/naverwebtoon/`에 접속합니다. Hash 라우터로 상세 URL 직접 접속·새로고침을 지원합니다. `main` 푸시 후 `.github/workflows/deploy-pages.yml`이 타입 검사·빌드·GitHub Pages 배포를 실행합니다.

## 수정 위치

- `src/data/projects.ts`: 프로젝트 소개와 구현 과정.
- `src/data/research.ts`: 실제 연구 지표·평가 조건·원문 링크.
- `src/lib/`: 브라우저에서 실행되는 검색·CER·근거 선택·선박 매칭.
- `src/components/demos/`: 4개 체험 UI.
- `src/components/ResearchResults.vue`: 공통 실험표·막대그래프.
- `src/style.css`: 공통 레이아웃·프로젝트 표지.
- `src/experience.css`: 체험과 지표 화면.

체험에는 승인된 목업 데이터를 사용하며 모델 API를 호출하지 않습니다. [지표 출처와 체험 범위](docs/research-sources.md)에 저장소 커밋·파일·평가셋·한계를 기록했습니다. 실제 지표와 목업 데이터의 계산 결과는 서로 분리합니다.

## 글꼴

네이버 마루부리 Regular·Bold 원본 WOFF2를 `public/fonts/`에서 제공합니다. [원 배포처](https://hangeul.naver.com/font), [라이선스](public/fonts/OFL.txt). 기존 `maruburi.zip`은 보존하고 Git에서 제외했습니다.
