# HWIING 포트폴리오

네이버웹툰의 헤더, 탐색 메뉴, 작품 카드 구성에서 영감을 받은 AI·ML 포트폴리오 뼈대입니다. 기존 날씨 서비스 코드를 교체했습니다.

## 페이지

| 페이지                             | 경로                   |
| ---------------------------------- | ---------------------- |
| 메인 / 프로젝트 검색               | `/#/`                  |
| 자연어 파서 모델 학습 및 검색 개선 | `/#/projects/dongne`   |
| 초등학생 손글씨 인식 모델 파인튜닝 | `/#/projects/nonhee`   |
| 공정위 심결례 및 기사 정보 구조화  | `/#/projects/evidence` |
| 선박 식별 AI 모델 설계             | `/#/projects/vessel`   |

배포 URL: <https://hwiing.github.io/naverwebtoon/>

GitHub Pages에서 상세 URL 직접 접속과 새로고침이 가능하도록 hash 라우터를 사용합니다. 저장소 하위 경로는 `vite.config.ts`의 `/naverwebtoon/`입니다.

## 로컬 실행

Node.js 22.18 이상(24 권장).

```sh
npm ci
npm run dev
```

출력된 로컬 주소의 `/naverwebtoon/` 경로에 접속합니다.

```sh
npm run build
npm run preview
```

`build`는 Vue·TypeScript 타입 검사, 프로덕션 빌드와 Pages 보조 파일 생성을 수행합니다.

## 내용 수정

- `src/data/projects.ts`: 4개 프로젝트의 제목, 소개, 기술, 지표, 접근 과정, 결과, 추가 예정 자료.
- `src/views/HomeView.vue`: 메인 페이지 및 분류 필터.
- `src/views/ProjectView.vue`: 공통 상세 템플릿. 데이터와 경로는 프로젝트별로 분리되어 있습니다.
- `src/components/ProjectCover.vue`: 외부 이미지 없이 HTML·CSS·SVG로 만든 프로젝트 표지.
- `src/style.css`: 레이아웃과 반응형 스타일.

사용자가 제공한 경험과 수치만 반영했습니다. 상세 페이지의 **이어서 정리할 자료**는 실제 자료를 넣기 위한 자리이며 아직 첨부되지 않았습니다. 기간, 팀 규모, 검증되지 않은 성과 수치는 넣지 않았습니다.

## GitHub Pages 배포

`main`에 푸시하면 `.github/workflows/deploy-pages.yml`이 빌드하고 배포합니다.

처음 사용하는 경우 저장소의 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 선택합니다. 자동 배포가 실행되지 않으면 **Actions → Deploy portfolio to GitHub Pages → Run workflow**로 실행할 수 있습니다.

## 글꼴

네이버 마루부리 Regular·Bold 원본 WOFF2를 `public/fonts/`에서 직접 제공합니다. 폰트 다운로드를 위한 외부 CDN 요청이 필요하지 않습니다. [원 배포처](https://hangeul.naver.com/font), [네이버 라이선스 안내](https://help.naver.com/service/11029/contents/18088?lang=ko&osType=PC), [라이선스 전문](public/fonts/OFL.txt).

작업 폴더에 있던 `maruburi.zip`은 그대로 보존하고 Git에서 제외했습니다.
