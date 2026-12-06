# 체험과 실험 지표의 출처

현재 상세페이지는 문제 정의·구현 과정·실험 결과와 화면 캡처로 구성하며 기능 체험은 제거했다. 동네클라우드 1장과 논희 2장은 사용자가 제공한 실제 서비스 캡처를 사용한다. 아래 체험 설명은 보관된 이전 구현을 기록한다.

실험 선택 탭과 비교표는 화면에서 제거하고 핵심 지표 및 모델 구조도를 표시한다. 과거 실험 원본은 아래 기록과 데이터 파일에 보존한다. 서비스 인프라·사용자 흐름도는 추가하지 않았다.

모델 구조도 확인 파일:

- 동네클라우드: `docs/experience-assistant.md`, `docker/model/serve_97m.py`, `reports/pretraining-20261127/sft/training-summary.json`. Decoder-only 파서의 토큰 임베딩·인과적 디코더·다음 토큰 출력 구조를 요약하며, 확인하지 않은 블록 수나 attention head 수는 표시하지 않는다.
- 논희: `src/nonhee/paddle_vl_mlx.py`, `src/nonhee/paddle_vl_adapter.py`, `configs/paddle-mac-main-lora.json`. 비전 인코더·projector·언어 디코더를 연결하고, 잔차 어댑터의 선형층 범위인 비전 162·projector 2·언어 126개를 표시한다. 이 수는 Transformer 블록 수가 아니다.
- 애드체키: `README.md`, `ai_review/adchecky_agents/graph.py`, `ai_review/adchecky_agents/agents/precedent_research/retrieval.py`. 주장 추출·BM25/벡터 병렬 검색·RRF·LLM 근거 검토를 요약한다. 채택하지 않은 학습형 랭커를 현재 구조에 포함하지 않는다.
- 선박: `TEAM_CONTEXT.md`, `experiments/20261019_phonetic/src/candidate_engine.py`, `experiments/20261020/EXPERIMENT_NOTES.md`의 후보 검색·이름/톤수/국적/선종 피처와 제공된 프로젝트 설명의 LightGBM 랭커 설계를 반영한다. 초기 RF 진단 모델을 LightGBM으로 바꾸어 기록하거나 최고점 제출의 미확인 hyperparameter를 추가하지 않는다.

체험은 사용자가 승인한 목업 데이터를 브라우저에서 처리한다. 학습 모델 API, 비공개 가중치, 학생 원문, 대회 원본 데이터, 실제 기사·심결례 DB를 배포하지 않는다. 체험 수치와 저장소의 연구 실측을 별도 섹션으로 구분한다.

## 자연어 검색

- 저장소: `Hwiing/dongnecloud`
- 확인 커밋: `10d75604d32c267da17d144bd04731e8e7ec63ec`
- `reports/pretraining-20261127/sft/training-summary.json`: 97,014,400 파라미터, 2,187,000,000 trained labels, 고유 학습 예제와 고정 검증 표본, v3 최종 NLL.
- `docs/pretraining-sft-followup-20261127.md`: v2의 도메인 NLL 악화와 부모 유지, v3의 replay·학습률 조정, 같은 validation에서의 비교.
- `src/contracts/experienceAssistant.js`, `server/experiences/assistantInterpretation.js`: v2 검색 조건 계약과 제한된 오프라인 규칙 해석기.

기본 SFT와 v3 도메인 검증 NLL은 각각 `0.09651847208221825`, `0.06951309514437995`이며 상대 감소는 27.97949%다. 같은 도메인 검증 108개와 일반 검증 512개다. 일반 NLL은 `1.3820814174335596 → 1.383685670688352`로 0.11608% 증가한다. 이 수치를 검색 정확도나 완전히 독립된 문법의 일반화 성능으로 해석하지 않는다.

체험은 합성 체험 12개를 대상으로 조건을 해석·필터링하는 규칙 코드다. 모델 추론을 모사한 지연이나 가짜 모델 응답을 사용하지 않는다. 필드 간 AND, 활동 간 OR, 제외 조건, 후속 상태를 처리하며 지원하지 않는 요구는 오류로 반환한다.

## 손글씨

- 저장소: `Hwiing/nonhee`
- 확인 커밋: `69ba7ff9a37a06319c603b1d26c8185a3c8fd8b8`
- `docs/paddle-targeted-study-20261119.md`: 같은 가중치의 입력 경로와 실제 encoded 픽셀 확대 결과. 반복 노출된 개발 초안 17건·2,143자를 같은 참조로 비교했다. 부모 186오류/8.679%, 실제 픽셀 약 2배 160오류/7.466%. 인식 시간은 전체 17건 합계 48.65초와 91.21초다. 약 1.87배이며 페이지당 시간이 아니다.
- `docs/ocr-cer-20261113.md`: 위 VLM 실험과 다른 PP-OCRv5 기반 모델의 별도 120장·120명 평가. 45.63%, 45.40%, 47.91%. 원시 오류 수로 계산한 step64 개선은 −0.22%p이며 표시된 반올림 CER의 단순 차이 −0.23%p와 다르다. 개선 차이의 95% 구간은 −0.45~+0.01%p다.

2026-12-06 갱신: 프로젝트 대표 성과는 사용자가 최종 정정한 **CER 43% → 7%**로 반영했다. 원본 약 3.7만 건·학습 단위 약 17만 개·LoRA 적용 선형층 290개·B300 1 Epoch 및 도입 시 Qwen/PaddleOCR/Apple Vision 약 13%/45%/30%는 제공된 프로젝트 설명을 반영한다. 위 17건 입력 경로 실험의 원래 값과 분모는 별도 표에서 그대로 유지한다. 해당 개발 실험을 독립 시험으로 바꾸거나 원본 보고서의 수치를 수정하지 않는다.

체험의 원고 그림과 전사 예시는 새로 작성한 가상 자료다. 비교문을 수정하면 NFC와 공백 정규화 뒤 Levenshtein 최단 편집 경로로 치환·삭제·삽입과 CER를 실제 계산한다. OCR 모델 실행은 없다. 동률 최단 경로의 편집 종류 배분은 정렬의 동률 처리 방식에 따라 달라질 수 있지만 전체 편집 거리와 CER는 유지된다. 빈 기준 전사는 분모가 없어 `—`로 표시하며 과잉 출력 CER는 100%로 제한하지 않는다.

## 정보 구조화

- 저장소: `Hwiing/p6-4`
- 확인 커밋: `28b3f19d82623154533e15b91a91170b6d8fdcf5`
- `backend-spring/docs/corpus-v2-handoff.md`: 2026-12-01 적재 기준 사건/주장/단위/연결 2,945/13,540/69,776/28,910건. 로컬 격리 검증의 뉴스 사건104·출처372·기존벡터396건과 뉴스 분류10·관계153건.
- `backend-spring/docs/legal-corpus-db.md`: 원문·쟁점·근거의 관계, 출처와 인용 가능 상태의 분리.
- `ai_review/adchecky_agents/agents/controversy_research/evidence-analysis.md`: 원문 검증·DB 연결·모델 비교의 서로 다른 확인 수준.

건수는 문서의 특정 스냅샷·적재 기준이다. 운영의 검색 속도·토큰 절감률·법적 인용 정확도를 나타내지 않는다. 확인 가능한 전후 속도·토큰 실측표는 찾지 못했으므로 임의로 추가하지 않았다.

체험 사건 3개와 문구·판단·조치는 모두 합성이다. 법률 판단을 제공하지 않고 키워드 검색·6필드 선택과 payload 구성을 보여준다. 원문/선택 입력 문자 수는 브라우저에서 Unicode 코드포인트로 계산하며 토큰 수로 바꾸어 표시하지 않는다.

## 선박 식별

2026-12-06 갱신: 프로젝트의 최종 Public 최고 점수는 사용자가 확인한 **0.95231**로 반영했다. 메인 카드·상세 대표 지표·최고 제출 성과에 동일하게 표시한다. 아래 `0.7171790182`는 초기 combined 실험 점수이며 프로젝트 최고점으로 표시하지 않는다. 최고점 제출의 실행 시간이나 제출 ID는 추정해 추가하지 않는다.

- 저장소: `kchanis1223/HarborAI`
- 확인 커밋: `05723b0c6eccc16740219014598603a317d7a27a`
- `experiments/20261019_phonetic/results/server_results.csv`: literal `0.3889588742`, memory `0.3888747935`, phonetic `0.7107682322`, combined `0.7171790182`. 서버 실행13/13/19/19초. Public 가중점수는 한글 정확도×0.7 + 비한글 정확도×0.3이며 전체 정확도나 Private 결과가 아니다.
- `experiments/20261019_phonetic/results/import_local_metrics.csv`: 정렬 고정 후 선박 분리 단일 holdout, both82 가중점수 `0.844896`. 후속 후보의 서버 점수가 아니다.
- `experiments/20261019_phonetic/src/candidate_engine.py`: 초성·중성·종성 로마자 변환, 순서가 있는 발음 치환, SequenceMatcher, `exp(-18 * 상대 톤수 차이)`와 이름/톤수 결합 점수, 동일 톤수 보너스0.015.
- `docs/WORK_PROVENANCE.md`, `README.md`: 팀의 작업 출처·초기 해시 순서 의존성과 재현 제약. 팀 기록을 개인의 단독 작성 성과로 표시하지 않는다.

체험은 가상 선박8척을 사용하고 짧은 이름에 대한 매칭 블록 유사도와 음차·톤수 결합을 TypeScript로 재구현했다. 카탈로그가 작아 전체 후보를 비교하며 학습된 별칭·호출부호 조회, RF·LightGBM을 실행하지 않는다. 음차를 끈 한글 모드의 이름 가중치는 원 코드와 같은0.15다. 종합점수는 정답 확률이 아니며 동일 톤수 보너스로1을 넘을 수 있다.
