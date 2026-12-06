# 서비스 프론트 체험

원 서비스의 React 프론트 컴포넌트를 별도의 정적 entry로 빌드한다. 포트폴리오의 마루부리 폰트를 사용하고, 외부 인증·모델·DB 요청을 브라우저 내 예시 응답으로 대체한다. 학생 원문·운영 DB·학습 가중치·비밀 값은 포함하지 않는다.

| entry                 | 가져온 프론트        | 기준 커밋                                  | 주요 컴포넌트                                                                |
| --------------------- | -------------------- | ------------------------------------------ | ---------------------------------------------------------------------------- |
| `dongne/index.html`   | `Hwiing/dongnecloud` | `10d75604d32c267da17d144bd04731e8e7ec63ec` | `ExperienceChatPanel`, `ExperienceCards`, 체험 스타일                        |
| `nonhee/index.html`   | `Hwiing/nonhee`      | `69ba7ff9a37a06319c603b1d26c8185a3c8fd8b8` | `Header`, `ReviewResult`, `SpellingPanel`, `SpellingText`, 예시 원고         |
| `evidence/index.html` | `Hwiing/p6-4`        | `28b3f19d82623154533e15b91a91170b6d8fdcf5` | `ReviewWorkspace`, `EvidencePanel`, `DetailHeader`, `Layout`, 디자인 fixture |

동네클라우드는 예시 카탈로그와 규칙 검색을 연결하고 지도는 외부 API를 사용하지 않는 위치 예시로 제공한다. 논희의 원고는 저장소의 가상 원고이며, 교정 제안은 체험용 표기 규칙으로 만든다. 미완성 종합 첨삭 기능은 원 프론트의 준비 중 상태를 유지한다. 애드체키는 원 프론트의 디자인 예시를 사용하며 doc_id를 현재 심결례 분류 계약에 맞춘 `ftc-demo-*`로 정리했다.

`native/`에는 화면이 참조하는 프론트 부분을 보관한다. 논희의 API 조회용 `RunReview`는 제외하고 순수 화면 `ReviewResult`와 내부 문장 표시 helper를 유지했다. Supabase 초기화는 비활성화했고, 모든 프리뷰 요청은 예시 응답만 사용한다.

현재 상세페이지에서는 기능 체험을 제거했다. 이 디렉터리의 소스는 이전 구현 참고용으로 보관한다. `public/screenshots/`의 동네클라우드 1장과 논희 2장은 사용자가 제공한 운영 화면 캡처이며, 애드체키와 선박 썸네일은 이전 브라우저 캡처를 유지한다.
