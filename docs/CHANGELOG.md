# CHANGELOG

기능 추가, 수정, 오류 해결 이력을 기록한다.
운영 배포 단위로 항목을 추가한다. Git 커밋 이력도 함께 참조한다.

형식: `[날짜] [유형] 제목` — 유형: `추가`, `수정`, `오류수정`, `배포`, `내부`

---

## 2026-12-15 [배포] 재범방지교육·재발방지교육·수료증·이수증 검색 의도 보강 (dec15intent)

- 메인 교육과정 아이콘을 '○○ 재범방지교육/재발방지교육' 두 줄로(실제 과정명), 섹션 제목 '사건유형별 온라인 재범방지교육', 4가지 의도 안내 섹션 추가.
- 과정 페이지 21개에 '재발방지교육 내용과 실천방법'(교육이수 상세내역서의 실제 장 내용), '교육 이수증·이수 증빙서류 안내' 섹션 추가.
- 공개 페이지 `/education-certificates/` 신설(사이트맵·푸터). 키워드 DB 704개, 네이버 이수증형·재발방지교육형 소재, 보고서 `docs/investigations/2026-12-15-keyword-intent-optimization.md`.

## 2026-12-14 [수정] 네이버 간편로그인 중복가입 방지 (미배포)

- 네이버 회원 이메일로 일반 가입·이메일 로그인 시 "네이버 간편로그인으로 이미 가입" 안내, 이메일 회원 주소로 네이버 첫 가입 시 거절하고 이메일 로그인 안내. 계정 병합·삭제 없음. API `/api/account/signup-check` 추가.

## 2026-12-14 [수정] 구글 애즈 소재·랜딩페이지 개선 (미배포)

- 6개 과정(기업범죄·가정폭력·도박장개설·공무집행방해·재산범죄·학교폭력) 상세페이지에 실제 강의 주제로 "주요 학습내용" 섹션 추가(`lib/course/public-curriculum.ts`).
- 헤더 로고 96px 사본, 메인 아이콘 144px 사본·배경 워터마크 WebP 사용(원본 파일 유지). 메인 이미지 약 11.2MB→0.78MB, 과정 페이지 약 2.2MB→0.11MB.
- 라우터가 `/courses/`에 넣는 문구에서 없는 서비스 "시험평가결과서" 삭제(`releases/home-cards/course-premium-content.txt`).
- 구글 애즈 RSA 84개·사이트링크·콜아웃·스니펫·가격 애셋 생성기와 결과물(`scripts/google-ads/`, `docs/google-ads/`), 보고서 `docs/investigations/2026-12-14-google-ads-quality-landing.md`.
- 기존 title·description·canonical·H1·FAQ·수료증 안내·전환 추적 코드는 변경 없음.

- [2026-12-13] [배포] 네이버 서치어드바이저 진단 대응(dec13seo, 라우터 `faef5e51`): 보조·비공개 페이지 고유 title과 noindex, 로그인·가입·수강신청 H1 1개, http→https 301, 수용자 결제완료 400에 noindex, `seo:check` 전 페이지 검사와 `seo:render` 추가. 보고서 `docs/investigations/2026-12-13-naver-search-advisor-seo-audit.md`.

## 2026-12-13 [수정] 과정 페이지 수료증 발급 안내·제목 개선, 강의 완료 기준 80%

- 21개 과정 상세페이지에 "○○ 수료증 발급 안내" 섹션 추가(발급 대상, 수료요건, 발급 시점, 출력 방법, 기재 항목, 발급번호 진위확인, 과정별 제공 증빙, 제출 시 참고, 견본 이미지).
- 과정 title·description을 "○○ 재범방지교육·수료증" 중심으로 변경. Course 구조화 데이터에 수료증명(`educationalCredentialAwarded`) 추가.
- 강의 완료 기준을 영상 95% → 80% 시청으로 변경, FAQ 문구 동일하게 수정.
- 네이버 광고 소재 기초자료 `docs/seo/naver-ad-copy-2026-12-13.md`.


## 2026-12-06 [수정] 수용자교육 직접 등록 간소화 (dec07reg)

- 직접 등록은 교육과정, 교육생 성명·생년월일, 교육기간만 있으면 저장된다. 형식이 맞지 않는 이메일·날짜(예: "모름")는 비우고 기타 요청사항에 원문을 남긴다. 빠진 항목을 오류 문구로 알려 준다.
- 문서 발급은 성명·생년월일을 확인하고, 수용번호·수용기관은 입력된 경우에만 문서에 찍는다.

## 2026-12-06 [추가] 전문가 칼럼 「음주운전 재발방지계획서, 어떤 내용이 들어가야 할까요?」 (dec07col)

- 비교표·통계 그래프·5단계 그림·작성 예시·관련 교육과정·참고자료·관련 칼럼을 갖춘 칼럼과 SEO(구조화 데이터, 사이트맵, RSS). 칼럼 데이터에 부제목·카테고리·관련 과정 등 선택 항목 추가.

## 2026-12-06 [수정] 수용자교육 문서 발급기관명 리셋에듀센터 (dec07issuer)

- 수용자교육 수료증·상세내역서의 발급기관명(직인 옆)과 상세내역서 교육기관 항목을 직인과 같은 "리셋에듀센터"로 바꿨다.

## 2026-12-06 [오류수정] 수용자교육 관리 페이지 클라이언트 오류 (dec07fix)

- 문서 항목(`documents`)이 없는 신청 기록이 있으면 수용자교육 관리 목록이 "Application error"로 멈추던 문제를 고쳤다. 빈 항목으로 읽고 저장 기록은 바꾸지 않는다.

## 2026-12-06 [수정] 수용자교육 문서 하단 연락처 제거 (dec07footer)

- 수용자교육 수료증·상세내역서 하단에 사업자등록번호와 진위확인 주소만 표시한다(기관 휴대폰 번호·이메일 제거).

## 2026-12-06 [수정] 발급번호에서 과정·범죄 영문 제거 (issue-number)

- 새로 발급하는 번호는 `발급일-숫자`만 쓴다(온라인 수료증 10자리, 수용자교육 12자리). 기존 발급번호는 바꾸지 않고 계속 진위확인된다.
- Firebase Functions의 수강실 자동 발급(`CERT-DUI-…`)은 이번 배포에 포함하지 않았다.

## 2026-12-06 [수정] 수용자교육 직접 등록 건 등록 즉시 이수 승인 (dec07manual)

- 관리자가 직접 등록한 교육생은 등록과 동시에 교육 이수 승인으로 처리한다. 이전에 직접 등록한 건도 데이터 변경 없이 승인으로 본다. 작성자료 검토 없이 발급되며, 결제 완료와 교육 종료일 경과는 계속 확인한다. 온라인 결제 신청은 기존 승인 절차를 유지한다.
- 상세내역서의 "필수 작성자료 제출 및 검토 완료 확인" 문구는 자료가 실제로 제출·검토된 경우에만 표시한다.

## 2026-12-06 [배포] 수용자교육 문서 자동 생성·롤백 안전장치 (dec07auto)

- 재산범죄(수료증 본문·8개 교육영역)와 마약중독(수료증 본문) 수용자 교재 문구를 원문 그대로 등록해 신청 건을 열면 수료증·상세내역서가 자동 구성된다. 나머지 19개 과정은 온라인 과정 공식 문서 문구로 자동 구성되며, 교재 버전에 검토 양식을 등록하면 그 양식이 우선한다.
- 수료증 제목·간격을 온라인 수료증과 같게 하고, 긴 문구에서만 간격을 줄이며 표가 잘리지 않게 했다. 미리보기에 SAMPLE 번호·직인 위치·진위확인 줄을 표시한다.
- 교육 종료일이 지나지 않았거나 기간이 뒤바뀐 신청은 정식 발급을 막고, 발급일은 한국 날짜를 쓴다.
- API Worker가 초안을 `officialDraftBackups`에 따로 보관해 이전 버전으로 롤백한 뒤 저장해도 신규 항목이 복원된다. 신규 화면은 구 API에 공식 초안을 저장하지 않는다.

## 2026-12-06 [배포] 수용자교육 관리자 공식 문서 (dec06docs)

- 수용자교육 관리자에 공식 수료증·교육이수상세내역서 카드, 배정 교재 양식 기반 자동 초안, 수용번호·수용기관 반영, 선택 발급, 통합 PDF·ZIP을 반영했다.
- 발급 PDF 캡처 경쟁조건과 발급번호 줄바꿈, 자동 초안 정정 불가, 구 관리자 저장 시 v2 항목 삭제를 수정했다.
- 라우터가 수용자교육 관리자 문서만 새 고정 원본 `f9c7a1ed`에서 제공한다. API Worker `17210794`, 라우터 `62ca0751`.

---

## 2026-12-06 [수정] 공개 검색 피드 및 협업 상태 기록

- 정적 사이트맵이 공개 과정 목록에서 상세 URL을 생성한다. 칼럼 RSS 및 자동 발견 링크를 추가하고 공개 페이지의 대표 URL을 보완했다.
- 공개 상태 필터와 RSS 인코딩을 정적 테스트에서, 실제 정적 산출물과 상세 URL을 브라우저 테스트에서 검증한다.
- 위임받은 세션의 프롬프트는 사용자의 최근 요청 기록을 덮어쓰지 않는다.

---

## 2026-12-06 [내부] Codex · Claude Code 자동 협업 환경

- 두 AI의 Hook이 세션 시작 상태 요약, 안전한 fast-forward 동기화, 작업 트리 소유권, 체크포인트, 위험 명령 차단, 반복 실패 시 위임 안내를 자동으로 처리한다(`scripts/ai-collab/`, `docs/AI_COLLABORATION.md`).
- `collab.mjs delegate`로 Claude Code ↔ Codex 작업 위임(깊이 1, 횟수·시간 제한). 병렬 작업용 `worktree add`.
- Codex 샌드박스 복구: bubblewrap 설치와 ambient capability 제거 래퍼, 손상된 Codex 승인 규칙 정리. 운영 홈페이지 변경 없음.

---

## 2026-12-06 [배포] 광고 결제 원장 유입경로 세분화 (API Worker c4d5914b, 일반 Pages dec06a, 라우터 251200e2)

- 유입경로를 10개로 나누고 판정 근거를 함께 보여 준다. 네이버 광고 파라미터 NaPm을 수집한다.
- 최초·최근·마지막 광고 유입을 따로 보관해 직접 재방문이 광고 유입을 지우지 않고, 최초 직접유입이 이후 유입을 가리지 않는다.
- 관리자 광고 결제 원장: 기준별(마지막 광고·최초·최근) 매체 통계, 간결한 목록, 결제별 상세보기.
- 과거 결제 원본은 바꾸지 않고 화면에서만 재분류한다. DB 스키마 변경 없음.

---

## 2026-12-05 [오류수정] 헤더 교육 검색 노출 (일반 Pages dec05d)

- PC 1280~1439px에서 검색 버튼, 모든 너비에서 지우기 버튼이 라우터의 기존 계정 띠 CSS 때문에 숨겨져 있었다. PC(1280px 이상)는 검색창을 항상 표시한다.
- 모바일·태블릿 검색 버튼에 "교육 검색" 글자를 넣었다. 헤더 높이는 그대로다. 라우터 `f5f3d244` 운영 반영.

---

## 2026-12-05 [배포] 모바일 이용방법 2단계 링크, www 리디렉션 준비 (일반 Pages dec05c)

- 모바일 이용방법 2단계가 숨겨진 `#courses` 대신 화면에 보이는 사건유형 영역으로 헤더 아래에 맞춰 이동한다. 링크 주소와 PC 동작은 그대로다.
- 라우터에 www → apex 301(GET·HEAD, 경로·쿼리 유지)을 추가했다. Worker 경로 `www.resetedu.kr/*` 등록은 토큰 권한 부족으로 운영자 대시보드 작업이 남았다.
- 일반 Pages `f5fa12ec`, 라우터 `18b5bb9d` 운영 반영. GitHub `main`과 `release/general-dec05b-router` 동기화.

---

## 2026-12-05 [배포] 모바일 이용방법 개편 + 헤더 교육과정 검색 (일반 Pages dec05b)

- 모바일 홈 이용방법을 4단계 가로 배치로 바꾸고 “약 1시간 이내 교육 수료 및 즉시 발급 (기본과정 기준)”을 추가했다.
- PC·모바일 헤더에 교육명·사건유형 검색창을 추가했다. 입력값은 저장·전송하지 않는다([헤더 검색](header-course-search.md)).
- 일반 Pages를 `/__general-dec05b/` 자산 경로의 격리 릴리스로 배포하고 라우팅 Worker `aae45977`로 승격했다(04:16 UTC). 결제·진위확인은 기존 일반 원본, 관리자·수용자교육은 수용자 원본을 유지한다. 세부 기록은 [운영 릴리스 기록](production-releases.md).

---

## 2026-12-05 운영 릴리스 사전 검증

- 일반 Pages 준비 단계에 공용 자산 검사와 파일 경로 진단을 추가했다. 이전 배포 보호 검사는 계속 적용된다.
- 준비 영수증에 Node·Next.js 버전, lockfile 해시, 공개 빌드 입력 지문을 기록한다. 운영 자산 해시와 PC·모바일 브라우저의 정적 응답을 반복 확인할 명령을 추가했다.
- 일반·수용자·독립 결제 원본과 롤백 절차를 [운영 릴리스 절차](release-runbook.md)에 기록했다. 운영 승격은 공용 자산과 경로별 빌드 정합성 검증 대기 상태다.

---

## 2026-12-04 (Google Ads 구매 전환 추적 운영 배포 완료)

### [배포] Google Ads 구매 전환 레이블 운영 반영
- 전환 레이블 `8QAaCN7_lMUdENTr1slE` 번들에 포함 확인 후 `zzang1` Pages 운영 배포 (`9a7abc3b`)
- `resetedu-home-card-release` Worker `COURSE_GUIDE_PAGES_ORIGIN` → `9a7abc3b.zzang1.pages.dev` (버전 `31a1d8b6`)
- 소스 커밋: `3978841c` / 테스트 336/336 통과

---

## 2026-12-04 (Google Ads 일반 결제 완료 독립 후보)

- 기존 일반 추적 후보에서 성공 문서와 정적 자산만 독립 배포할 수 있도록 빌드 및 라우팅 모듈을 만들었다.
- 활성 Worker 소스 대조 및 전용 Pages 검증이 남아 있어 운영에 반영하지 않았다. 현재 일반·홈페이지·수용자교육 배포를 유지한다.

---

## 2026-12-04 (운영 소스 정합성 및 릴리스 차단)

- 일반 Pages 기준 `7b34baa`에서 Google 결제 측정만 이식한 별도 로컬 브랜치를 검증했다. 기존 네이버 호출과 결제·수강권 처리를 유지했다.
- 배포 래퍼에서 변경된 Git 소스, 검증되지 않은 산출물, 누락된 운영 홈페이지 공용 자산, 실제 운영 상태와 다른 롤백 ID, 실패 또는 건너뛴 브라우저 검증을 차단한다. 배포 시작 전후의 확인 가능한 운영 ID를 저장소 외부에 기록한다.
- 일반 Pages 후보에 운영 홈페이지가 의존하는 공용 자산이 없고 수용자교육 및 홈페이지의 정확한 원본은 미확보다. 운영 배포 및 원격 반영은 보류했다.

---

## 2026-12-04 (Google Ads 구매 전환 재검증)

### [오류수정] PortOne 승인 응답 기준으로 구매 전환 발동
- 온라인 및 수용자교육 결제에서 서버가 확인한 동일 결제 ID와 실제 원화 결제금액을 사용한다.
- 실패, 취소, 미입금, 금액 누락 및 결제 ID 불일치 응답을 전환에서 제외한다.
- Google 측정에 해시 거래번호, 고정 결제 URL 및 일반화된 구매 항목을 전달한다. 결제 복귀 화면의 Google 자동 페이지 측정과 광고 개인 최적화를 끄고, GA4 결제 이벤트를 GA4 목적지로만 전달한다.
- SDK와 태그 초기화 지연, SDK 차단 후 재방문, 새로고침을 PC·모바일 Chromium의 격리된 Google 요청으로 검증했다.
- 소스 커밋은 `3daef06`이며 운영 적용은 별도 승인 대기 상태다.

---

## 2026-12-04 (Google Ads 전환 추적 수정)

### [수정] Google Ads 구매 전환 추적 — event_callback 패턴 적용
- `lib/analytics/ga.ts`: `trackGoogleAdsPurchaseConversionOnce()` 개선
  - 모듈 수준 `_conversionInProgress: Set<string>` 추가 (세션 내 중복 큐잉 차단)
  - `event_callback` 추가 (전송 완료 후 `markTracked()` 호출, 콜백 전 재로드 시 재시도 허용)
  - `event_timeout: 3000` 추가 (SDK 블록 상황 처리)
- `app/payment/success/page.tsx`: GA4 `purchase` 이벤트 items 익명화
  - `item_id`: `productId` → `course-{tier}` (범죄유형 제거)
  - `item_name`: `courseTitle` → 수료유형 명칭 (범죄유형 제거)
- `.env.example`: `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL=8QAaCN7_lMUdENTr1slE` 추가
- `test/google-ads-conversion-regression.test.mjs`: 6개 테스트 추가
- **운영 배포 미완료** — 별도 승인 후 `.env.local` 설정 + 빌드 + 배포 필요

---

## 2026-12-04

### [배포] 홈페이지 레이아웃 복구
- **오류**: 라우팅 Worker `COURSE_GUIDE_PAGES_ORIGIN`이 구 Pages 배포를 가리켜 홈페이지 레이아웃 깨짐
- **수정**: 최신 워크스페이스 빌드(`fc3385a4`)를 Cloudflare Pages에 배포 후 routing Worker 갱신
- Worker 버전: `211357c7`
- 커밋: `398f353`

### [오류수정] 최상단 계정 띠 미표시
- **오류**: `account-bar-legacy.txt` CSS가 React account bar(`.site-account-bar`)를 `display: none`으로 숨김
- **수정**: 셀렉터에 `:not(.site-account-bar)` 예외 추가
- Worker 버전: `bcae41a2`
- 커밋: `a00a1e3`

### [내부] 검증 체계 강화
- `docs/SESSION_LOCK.md`: 세션 잠금 컨벤션 파일 신규 작성
- Playwright 브라우저 테스트 54개 추가 (`tests/browser/structural-regression.spec.ts`)
  - desktop-chrome + mobile-chrome 두 프로젝트에서 27개 항목 검증
  - 홈 구조, 계정 띠, 추적 스크립트, PC/모바일 헤더, 주요 페이지, 관리자 인증 가드
- 정적 HTML 출력 테스트 25개 추가 (`test/html-output-regression.test.mjs`)
- `scripts/cloudflare-deploy.py` 신규 작성: 배포 전 자동 검증
  - 테스트 실패 시 Pages 배포 자동 차단
  - `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL` 미설정 감지 및 사용자 확인 프롬프트
  - `--skip-checks` 긴급 배포 플래그
- `package.json` 수정: `test:browser` 스크립트 추가

### [내부] 개발 관리 체계 구축 (커밋 `7b34baa`)
- `CLAUDE.md` → `@AGENTS.md` 참조 구조로 변경
- `AGENTS.md`에 세션 시작 절차, 보호 기능 목록, 완료 절차 추가
- `docs/HANDOFF.md`, `docs/ARCHITECTURE.md`, `docs/CHANGELOG.md`, `docs/DECISIONS.md`, `docs/REGRESSION_CHECKLIST.md` 신규 작성
- Google Ads 전환 회귀 테스트 17개 추가 (`test/google-ads-conversion-regression.test.mjs`)

### [내부] Google Ads 전환 추적 감사
- 감사 완료: `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL` 환경 변수 미설정 오류 발견
- 수정 미적용 (별도 승인 대기)

---

## 2026-12-04 (Naver 파워링크 전환 추적 배포)

### [추가] Naver 파워링크 구매 전환 추적
- Worker Naver 전환 처리 추가 (`/naver-tracking/` 엔드포인트)
- `lib/analytics/naver.ts` 추가
- Naver consent 동의 흐름 추가
- 커밋: `891ac70`

### [추가] 결제 귀속 원장 (Supabase Ledger)
- Supabase `payments` 테이블에 `traffic_source`, `google_gclid`, Naver 파라미터 등 귀속 컬럼 추가
- Worker `normalizePaymentAttribution()` 함수 추가
- 관리자 Supabase Ledger 뷰 추가
- 커밋: `6f0f8ea`

---

## 2026-12 이전 (주요 이력)

### [추가] 수용자교육 별도 배포 구조
- 교도소 교육을 별도 Pages 배포(`PRISON_PAGES_ORIGIN`)에서 서빙
- 별도 asset prefix(`/__prison-release`) 적용

### [추가] 헤더 회귀 테스트
- `test/header-regression.test.mjs` 추가 (22개 테스트)
- account bar, AuthNav, 모바일 메뉴 등 헤더 구조 검증
- 커밋: `ebd3c03`

### [오류수정] 수강권 조회 성능 개선
- 커밋: `bd4586b`

### [오류수정] 모바일 PDF 색상 파싱
- 커밋: `273ca64`

---

## 이 문서 갱신 방법

새 기능을 추가하거나 오류를 수정한 후 커밋 전에 이 문서를 갱신한다.
작은 내부 수정은 커밋 메시지로 대신할 수 있다.
운영 배포가 완료된 항목은 Worker/Pages 버전 ID를 함께 기록한다.
