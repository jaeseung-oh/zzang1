# 회귀 오류 방지 체크리스트 (REGRESSION_CHECKLIST)

새로운 기능을 추가하거나 기존 코드를 수정한 후, 아래 항목을 단계별로 확인한다.
모든 항목을 직접 확인하지 못한 경우 "미확인"으로 명시하고 배포를 보류한다.

---

## 단계 1: 자동 테스트 (필수)

```bash
npm test
```

- [ ] 모든 테스트 통과 (현재 기준 287개)
- [ ] 새로 추가한 기능에 대한 테스트가 포함되어 있거나, 추가할 수 없는 이유를 기록함

**실패 시 절대 배포 금지.**

---

## 단계 2: 빌드 검증 (배포 전 필수)

```bash
npm run build
```

- [ ] 빌드 성공 (`out/` 디렉터리 생성)
- [ ] TypeScript 오류 없음
- [ ] 빌드 출력의 webpack hash 확인 (라우팅 Worker `COURSE_GUIDE_PAGES_ORIGIN`과 일치 여부)

---

## 단계 3: 핵심 기능 소스코드 존재 확인

변경 범위에 따라 해당 항목만 체크. 공유 레이아웃 파일(`app/layout.tsx`, `app/components/global-site-header.tsx`, `app/globals.css`) 변경 시 전체 체크.

### 헤더 및 계정 띠

- [ ] `global-site-header.tsx`에 `site-account-bar` 클래스 존재
- [ ] `global-site-header.tsx`에 `site-account-bar-inner` 클래스 존재
- [ ] `global-site-header.tsx`에 `온라인 재범방지교육 전문기관` 문구 존재
- [ ] `auth-nav.tsx`에 `variant="accountBar"` 지원 존재
- [ ] `account-bar-legacy.txt`에 `:not(.site-account-bar)` 예외 셀렉터 존재
- [ ] 모바일 햄버거 메뉴 관련 컴포넌트 존재

### 인증

- [ ] 로그인 페이지 (`/login/`) 존재
- [ ] 회원가입 페이지 (`/signup/`) 존재
- [ ] 마이페이지 링크 (`/dashboard/`) 헤더에 존재
- [ ] Firebase Auth import 및 사용 코드 존재

### 결제 흐름

- [ ] `checkout-content.tsx`에 `readStoredAttribution()` 호출 존재
- [ ] `checkout-content.tsx`에 PortOne SDK 사용 존재
- [ ] `payment/success/page.tsx`에 `trackGoogleAdsPurchaseConversionOnce` 호출 존재
- [ ] `payment/success/page.tsx`에 `trackPurchaseOnce` 호출 존재
- [ ] `payment/success/page.tsx`에 `queueNaverPurchase` 호출 존재
- [ ] `isDepositWaiting` 조건이 전환 이벤트를 감싸고 있음

### 광고 추적

- [ ] `app/layout.tsx`에 `AW-18408125908` Google Ads ID 존재
- [ ] `app/layout.tsx`에 `gaMeasurementId` gtag 설정 존재
- [ ] `lib/analytics/ga.ts`에 `sanitizeParams()` PII 필터 존재
- [ ] `lib/analytics/ga.ts`에 `isProductionAnalyticsHost()` 가드 존재
- [ ] `lib/analytics/naver.ts` 파일 존재
- [ ] `app/components/conversion-tools.tsx`에 `AttributionCapture` 컴포넌트 존재
- [ ] `app/layout.tsx`에 `<AttributionCapture />` 사용 존재

### 수강 및 수료증

- [ ] `course-room` 페이지 존재
- [ ] 수료증 페이지 (`/certificate/`) 존재
- [ ] 서류진위확인 링크 (`/verify-document/`) 헤더에 존재

### 관리자

- [ ] `app/admin/layout.tsx`에 관리자 UID 인증 로직 존재
- [ ] `.admin-area` CSS 클래스 스타일 존재 (`globals.css`)

### 보안

- [ ] `firestore.rules` 파일 존재 및 비어 있지 않음
- [ ] `storage.rules` 파일 존재 및 비어 있지 않음
- [ ] Worker의 관리자 API에 `ADMIN_API_KEY` 검증 존재

---

## 단계 4: 라우팅 Worker 호환성 (Pages 배포 시)

Pages 배포(Cloudflare Pages `zzang1`) 갱신 시:

- [ ] 새 Pages 배포의 webpack hash 확인
- [ ] `releases/home-cards/wrangler.toml`의 `COURSE_GUIDE_PAGES_ORIGIN`을 새 배포 ID로 갱신
- [ ] routing Worker 재배포
- [ ] `resetedu.kr/`에서 홈페이지 로드 확인 (Application error 없음)
- [ ] 계정 띠 표시 확인

---

## 단계 5: 프로덕션 확인 (배포 완료 후)

```bash
curl -s https://resetedu.kr/ | grep -c "site-account-bar"
```

- [ ] `site-account-bar` 존재
- [ ] `온라인 재범방지교육 전문기관` 문구 존재
- [ ] `gtag` 존재
- [ ] `AW-` 존재 (Google Ads ID)
- [ ] Application error 없음 (페이지 정상 로드)
- [ ] 모바일 화면에서 햄버거 메뉴 작동 (브라우저 직접 확인)
- [ ] 로그인/로그아웃 버튼 작동 (브라우저 직접 확인)

---

## 단계 6: 변경 이전 버전 롤백 준비

- [ ] 이전 Pages 배포 ID 기록 (`docs/production-releases.md`)
- [ ] 이전 Worker 버전 ID 기록
- [ ] 롤백 절차 확인 (`COURSE_GUIDE_PAGES_ORIGIN` 복구 포함)

---

## 자동 테스트가 커버하지 않는 항목 (수동 확인 필요)

다음 항목은 자동 테스트가 없으므로 해당 기능 변경 시 반드시 수동으로 확인한다:

| 항목 | 확인 방법 |
|------|-----------|
| 실제 결제 완료 흐름 | 테스트 계정 + 테스트 환경에서 소액 결제 |
| 가상계좌 발급 및 입금 처리 | 테스트 환경 가상계좌 테스트 |
| Google Ads 전환 이벤트 발송 | 브라우저 DevTools Network 탭 → `googleadservices.com` 요청 확인 |
| Naver 전환 이벤트 발송 | 브라우저 DevTools Network 탭 → `wcslog.js` 요청 확인 |
| Firebase Auth Kakao 로그인 | 실제 카카오 계정으로 로그인 테스트 |
| 수료증 PDF 생성 | 완료된 과정에서 수료증 발급 테스트 |
| 관리자 페이지 접근 제한 | 비관리자 계정으로 `/admin/` 접근 → 차단 확인 |
| 모바일 PDF 다운로드 | iOS Safari, Android Chrome에서 직접 확인 |

---

## 이 체크리스트 갱신 방법

새로운 핵심 기능이 추가되면 이 체크리스트에 항목을 추가한다.
자동 테스트로 커버된 항목은 "자동 테스트" 섹션에 명시한다.
테스트가 필요하지만 없는 항목은 "자동 테스트가 커버하지 않는 항목"에 추가한다.
