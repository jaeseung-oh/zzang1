# CHANGELOG

기능 추가, 수정, 오류 해결 이력을 기록한다.
운영 배포 단위로 항목을 추가한다. Git 커밋 이력도 함께 참조한다.

형식: `[날짜] [유형] 제목` — 유형: `추가`, `수정`, `오류수정`, `배포`, `내부`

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

### [내부] 개발 관리 체계 구축
- `CLAUDE.md` → `@AGENTS.md` 참조 구조로 변경
- `AGENTS.md`에 세션 시작 절차, 보호 기능 목록, 완료 절차 추가
- `docs/HANDOFF.md`, `docs/ARCHITECTURE.md`, `docs/CHANGELOG.md`, `docs/DECISIONS.md`, `docs/REGRESSION_CHECKLIST.md` 신규 작성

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
