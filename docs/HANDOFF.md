# 작업 인수인계 (HANDOFF)

이 문서는 세션이 바뀔 때마다 갱신한다. 새 세션을 시작하는 AI는 반드시 이 문서를 가장 먼저 읽는다.

---

## 현재 상태 (2026-12-04)

| 항목 | 내용 |
|------|------|
| 마지막 작업 AI | Claude Code (claude-sonnet-4-6) |
| 작업 완료 일시 | 2026-12-04 (UTC) |
| 현재 브랜치 | `main` |
| 최신 커밋 | `398f353` — docs: record 2026-12-04 homepage layout recovery |
| 원격 저장소 | github.com/jaeseung-oh/zzang1.git |
| 운영 배포 여부 | 이번 세션에서 운영 배포 없음 (문서 작업만) |

---

## 직전 세션에서 완료한 작업

### 1. 홈페이지 레이아웃 복구 (운영 배포 완료)
- 라우팅 Worker `resetedu-home-card-release`의 `COURSE_GUIDE_PAGES_ORIGIN`을 `fc3385a4.zzang1.pages.dev`(최신 워크스페이스 빌드)로 변경
- Cloudflare Pages에 최신 빌드(`fc3385a4`) 배포 완료
- Worker 버전 `211357c7` 활성화

### 2. 최상단 계정 띠 표시 오류 수정 (운영 배포 완료)
- `releases/home-cards/account-bar-legacy.txt` CSS 셀렉터 수정
- `nav[aria-label="계정 메뉴"]:not([data-account-bar-release])` → `:not(.site-account-bar)` 예외 추가
- Worker 버전 `bcae41a2` 활성화

### 3. Google Ads 구매 전환 추적 감사 완료
- 감사 보고서 작성 완료 (상세 내용은 사용자와의 대화에 포함)
- **핵심 오류 발견**: `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL` 환경 변수 미설정
  - 모든 프로덕션 빌드에서 전환 레이블이 빈 문자열(`""`)로 번들링됨
  - `trackGoogleAdsPurchaseConversionOnce()` 함수가 즉시 `return false`로 종료
  - Google Ads 전환 이벤트가 단 한 건도 전송되지 않음
  - 수정 방안 제시 완료, **별도 승인 후 수정 예정**

### 4. 개발 관리 체계 구축 (이번 세션)
- `CLAUDE.md` → `@AGENTS.md` 참조 구조로 변경
- `AGENTS.md`에 세션 시작 절차, 보호 기능 목록, 완료 절차, 동시 작업 방지 규칙 추가
- `docs/HANDOFF.md` (이 파일) 신규 작성
- `docs/ARCHITECTURE.md` 신규 작성
- `docs/CHANGELOG.md` 신규 작성
- `docs/DECISIONS.md` 신규 작성
- `docs/REGRESSION_CHECKLIST.md` 신규 작성

---

## 미완료 작업 / 다음 세션에서 수행할 사항

### 우선순위 높음

1. **Google Ads 전환 레이블 설정 및 배포** (별도 사용자 승인 필요)
   - 작업: Cloudflare Pages `zzang1` 프로젝트 환경 변수에 `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL = [레이블]` 추가
   - Google Ads 계정에서 전환 액션 레이블 값을 먼저 확인해야 함
   - 환경 변수 추가 후 재빌드·재배포 필수 (`NEXT_PUBLIC_` 변수는 빌드 타임 번들링)
   - `.env.example`에 항목 추가 필요

2. **12월 3일 2건 Supabase DB 직접 조회** (사용자 직접 확인 또는 별도 승인 필요)
   - `google_gclid` 컬럼 값 확인 → 실제 Google Ads 유료 클릭 여부 판단
   - 현재 관리자 "Google 2건"이 유료 광고 클릭인지 오가닉인지 미확인

### 우선순위 보통

3. **가상계좌 전환 처리 개선** (옵션)
   - 현재: 가상계좌 입금 완료 후 사용자 재방문 없이는 Google Ads 전환 집계 불가
   - 해결책: Google Ads Conversion API(서버사이드) 구현 — 복잡도 높음

4. **관리자 Google/Google Ads 집계 구분** (옵션)
   - `google_gclid IS NOT NULL` 조건으로 Google Ads 유료 클릭 별도 집계

---

## 현재 운영 버전 현황

| 대상 | 버전/ID | 비고 |
|------|---------|------|
| Cloudflare Pages `zzang1` (production) | `fc3385a4-...` | 2026-12-04 배포 |
| Worker `reset-edu-kakao-auth` | `355ce878-...` | 2026-12-04 Naver 배포 시 갱신 |
| Worker `resetedu-home-card-release` | `211357c7-...` | 2026-12-04 배포 |
| Pages 고정 (prison origin) | `b24556ec-...` | 변경 없음 |

자세한 배포 이력 → `docs/production-releases.md`

---

## 주의 사항

- **워크스페이스에 대량의 미커밋 변경사항이 존재한다.** `git status`로 확인 필수. 임의 초기화 금지.
- Pages `fc3385a4` 빌드와 routing Worker의 `COURSE_GUIDE_PAGES_ORIGIN`이 동일한 webpack 해시를 공유하고 있어야 한다. 새 Pages 배포 시 routing Worker도 함께 갱신해야 한다.
- Worker `account-bar-legacy.txt`의 `.site-account-bar` 예외 셀렉터가 현재 최신 계정 띠 표시의 핵심이다. 이 CSS를 수정할 경우 반드시 띠 표시 여부를 직접 확인한다.
- `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL`이 Cloudflare Pages 환경 변수에 설정되어 있지 않다. 설정 없이 빌드하면 Google Ads 전환 이벤트가 발송되지 않는다.

---

## 테스트 결과

| 실행 일시 | 명령 | 결과 |
|-----------|------|------|
| 2026-12-04 | `npm test` | 287/287 통과 |

---

## 이 문서 갱신 방법

새 세션에서 작업을 완료한 후:
1. "현재 상태" 테이블을 갱신한다.
2. "완료한 작업" 섹션에 이번 세션 작업을 추가한다.
3. "미완료 작업" 섹션을 최신 상태로 갱신한다.
4. "테스트 결과" 테이블에 실행 결과를 추가한다.
5. 커밋에 HANDOFF.md 갱신을 포함한다.
