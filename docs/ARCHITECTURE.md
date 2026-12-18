# 프로젝트 아키텍처

리셋 재범방지교육센터(resetedu.kr) 시스템 전체 구조를 기록한다.
소스코드에 근거하여 작성되었으며, 구조가 변경되면 함께 갱신한다.

현재 배포 ID, 응답 유형별 예외 경로, 검증 및 롤백 명령은 [운영 릴리스 절차](release-runbook.md)를 따른다. 일반 Pages 고정 원본과 `zzang1.pages.dev` 운영 별칭은 별도로 관리된다. 2026-12-05 조회에서 운영 별칭은 수용자교육 빌드였으며, 공개 일반 결제 완료 URL은 일반 고정 빌드에서 제공됐다.

---

## 전체 구조 개요

```
사용자 브라우저
    ↓ HTTPS
resetedu.kr  ←── Cloudflare (DNS + CDN)
    ↓
[라우팅 Worker: resetedu-home-card-release]
    ├── 홈페이지 (/) ───────────→ COURSE_GUIDE_PAGES_ORIGIN (Pages 고정 배포)
    ├── 교도소 교육 (/prison-*) → PRISON_PAGES_ORIGIN (Pages 고정 배포)
    ├── 일반 문서와 자산 ──────→ COURSE_GUIDE_PAGES_ORIGIN (Pages 고정 배포)
    └── 관리자 HTML 등 예외 ────→ Cloudflare Pages (zzang1 운영 별칭)
                                      (fetch(request) 패스스루)

[공통] 라우팅 Worker는 모든 HTML 응답에 account bar CSS/마크업 주입
```

---

## 레이어별 상세

### 1. 프런트엔드 (Next.js)

| 항목 | 내용 |
|------|------|
| 프레임워크 | Next.js (App Router), TypeScript |
| 렌더링 방식 | Static Export (`output: "export"`) → `out/` 디렉터리 |
| 배포 대상 | Cloudflare Pages 프로젝트 `zzang1` |
| 빌드 명령 | `npm run build` |
| Pages 배포 | `npm run cf:deploy:pages` |
| Asset prefix | 일반: 없음 / 교도소 교육: `RESETEDU_RELEASE_ASSET_PREFIX=/__prison-release` |

**주요 디렉터리**
- `app/` — Next.js App Router 페이지 및 레이아웃
- `app/components/` — 공유 컴포넌트 (헤더, 인증, 결제 UI 등)
- `app/admin/` — 관리자 페이지
- `lib/` — 비즈니스 로직, 외부 서비스 연동
- `public/` — 정적 자산 (이미지, PDF 등)
- `test/` — Node.js 단위/회귀 테스트 (`npm test`)

**페이지 목록 (주요)**

| 경로 | 역할 |
|------|------|
| `/` | 홈페이지 (라우팅 Worker가 고정 배포에서 서빙) |
| `/courses/` | 교육과정 목록 |
| `/courses/[slug]/` | 교육과정 상세 |
| `/course-application/` | 교육과정 신청 |
| `/checkout/` | 결제 |
| `/payment/success/` | 결제 완료 |
| `/payment/fail/` | 결제 실패 |
| `/course-room/` | 수강 공간 |
| `/dashboard/` | 마이페이지 |
| `/certificate/` | 수료증 발급 |
| `/prevention-documents/` | 예방 서류 |
| `/verify-document/` | 서류 진위확인 |
| `/admin/` | 관리자 (서버사이드 인증 필수) |
| `/prison-education/` | 교도소 교육 (별도 Pages 배포) |

---

### 2. 라우팅 Worker (`resetedu-home-card-release`)

| 항목 | 내용 |
|------|------|
| 위치 | `releases/home-cards/worker.js` |
| 설정 파일 | `releases/home-cards/wrangler.toml` |
| 배포 명령 | `npm run cf:deploy`에 추적된 라우터 config, 릴리스 디렉터리 및 롤백 버전을 전달. 프리뷰 및 승격 절차는 운영 릴리스 문서 참조 |
| 담당 도메인 | `resetedu.kr/*` 전체 |

**동작 방식**
1. 모든 `resetedu.kr` 요청을 가로챔
2. 홈페이지(`/`, `/?*`)는 `COURSE_GUIDE_PAGES_ORIGIN`에서 HTML을 fetch → HTMLRewriter로 account bar 삽입 후 반환
3. 교도소 교육 경로는 `PRISON_PAGES_ORIGIN`에서 fetch
4. 일반 `/_next/` 자산과 일반 RSC는 일반 고정 원본에서 응답하고, `/__prison-release/` 자산은 수용자교육 고정 원본에서 응답
5. 관리자 HTML과 네이버 추적 프레임은 예외적으로 Pages 운영 별칭에 위임

**주의**: HTML, Flight, 브라우저가 참조하는 JavaScript 및 CSS는 해당 문서와 호환되는 빌드에 속해야 한다. 현재 관리자 HTML과 RSC가 서로 다른 원본을 사용하므로 운영 별칭을 일반 홈페이지 배포만으로 교체하기 전에 이 경계를 검증해야 한다.

**account bar 삽입 방식**
- `account-bar-legacy.txt` → `<head>` 에 `<style>` 태그로 삽입
- `account-bar-markup.txt` → `<body>` 끝에 마크업 추가
- `install-account-bar.txt` → 설치 스크립트
- `.site-account-bar` 클래스가 이미 있으면 삽입 스킵 (React 계정 띠와 충돌 방지)

---

### 3. API Worker (`reset-edu-kakao-auth`)

| 항목 | 내용 |
|------|------|
| 위치 | `worker.js` (루트) |
| 설정 파일 | `wrangler.worker.toml` |
| 배포 명령 | `npm run cf:deploy` |
| 엔드포인트 | `reset-edu-kakao-auth.cfv47.workers.dev` |

**담당 기능**
- Kakao OAuth 처리 (`/api/auth/kakao/...`)
- Firebase Custom Token 발급
- PortOne 결제 확인 (`/api/payments/confirm`)
- PortOne 웹훅 처리 (Cloudflare Queue 경유)
- 수강권 부여 로직
- 수료증 발급 (`/api/certificate/...`)
- 서류 발급 및 로그
- Supabase 결제 귀속 원장 (`/api/admin/supabase/payment-attribution`)
- 관리자 API 전반 (`/api/admin/...`)
- Naver 전환 추적 (`/naver-tracking/`)

**PortOne 웹훅 처리 흐름**
```
PortOne 웹훅 → Worker HTTP 엔드포인트
    → Cloudflare Queue (`resetedu-portone-webhooks`)에 enqueue
    → Queue Consumer에서 처리 (재시도 10회, DLQ 있음)
    → Firestore 업데이트 + Supabase 기록
```

---

### 4. Firebase

| 서비스 | 역할 |
|--------|------|
| Firebase Auth | 사용자 인증 (이메일/비밀번호, Kakao OAuth) |
| Firestore | purchases, enrollments, certificates, course-progress, users 컬렉션 |
| Firebase Functions | 추가 서버사이드 로직 (`firebase-functions/src/index.ts`) |

**주요 Firestore 컬렉션**

| 컬렉션 | 역할 |
|--------|------|
| `users/{uid}` | 사용자 프로필 |
| `purchases/{id}` | 결제 기록 |
| `enrollments/{id}` | 수강권 (access 상태 관리) |
| `certificates/{id}` | 수료증 발급 기록 |
| `course-progress/{id}` | 강의 진도 |

**Firestore 보안 규칙** → `firestore.rules`

---

### 5. Supabase

| 역할 | 테이블 |
|------|--------|
| 결제 귀속 원장 | `payments` |
| 회원 프로필 | `member_profiles` |
| 진도 원장 | (progress 관련 테이블) |

Supabase는 Firestore와 별도로 운영된다. Worker가 결제 완료 시 `payments` 테이블에 `traffic_source`, `google_gclid`, `naver_keyword` 등 광고 귀속 정보를 저장한다.

---

### 6. 결제 흐름 (PortOne)

```
사용자: checkout 페이지에서 결제 시작
    → Worker /api/payments/confirm 호출 (사전 주문 등록)
    → PortOne SDK로 결제창 열기
    → 결제 완료 → payment/success?paymentId=... 로 리다이렉트
    → success 페이지에서 Worker /api/payments/confirm 호출 (결제 확인)
    → Worker: PortOne API로 결제 검증 → Firestore 수강권 부여
    → Worker: Supabase payments 테이블에 귀속 기록
    → success 페이지: GA4 purchase 이벤트, Google Ads 전환 이벤트 발송
```

가상계좌 흐름:
```
사용자: 가상계좌 발급 → success 페이지 (awaiting_deposit 상태, 전환 이벤트 미발송)
    → 입금 완료 → PortOne 웹훅 → Worker Queue 처리 → Firestore 수강권 부여
    (서버사이드 처리이므로 사용자 재방문 없이는 클라이언트 전환 이벤트 미발송)
```

---

### 7. 광고 전환 추적

**Google Ads**
- 픽셀 ID: `AW-18408125908` (`app/layout.tsx` 하드코딩)
- 전환 함수: `lib/analytics/ga.ts` → `trackGoogleAdsPurchaseConversionOnce()`
- 전환 레이블: `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL` 환경 변수
- **현재 상태**: 전환 레이블 미설정 → 전환 이벤트 미발송 (오류)

**Naver 파워링크**
- `lib/analytics/naver.ts` → `queueNaverPurchase()`
- 방문자가 '네이버 광고 측정'을 허용한 뒤에만 `wcslog.js`를 본 페이지에 로드한다(`window.wcs`). 허용 전에는 스크립트와 요청이 없다.
- 전환: `sign_up`(`trackNaverSignup`), `begin_checkout`(`trackNaverBeginCheckout`), `purchase`(`queueNaverPurchase`, 주문당 1회)
- SDK 호출 순간에만 주소·리퍼러·제목을 정제값으로 바꿨다가 복원한다(`withSafePage`). 과정명과 결제번호를 보내지 않기 위한 처리이므로 SDK를 직접 호출하지 않는다.
- 숨은 iframe `/naver-tracking/`은 이전 고정 빌드(수용자교육)만 사용한다.
- 점검: `scripts/verify-live-naver-conversion.mjs`

**GA4**
- 측정 ID: `NEXT_PUBLIC_GA_MEASUREMENT_ID` 환경 변수
- `trackPurchaseOnce()` → GA4 `purchase` 이벤트 (정상 작동)

**광고 귀속 흐름**
```
방문 → captureCurrentAttribution() (lib/marketing/attribution.ts)
    → attribution-model.js가 근거(클릭 ID, NaPm·n_*, UTM, 리퍼러)로 유입 판정
    → localStorage: resetedu:attribution:v2 (최초·최근·마지막 광고 이력)
                    resetedu:attribution (기존 형식 + 압축 이력, 결제 화면이 그대로 전송)
    → Worker normalizePaymentAttribution(): payments 컬럼(traffic_source 등, 기존과 동일)
      + activity_logs.metadata.attribution (이력, 최초 1회 기록)
    → 관리자 /api/admin/supabase/payment-attribution: 읽을 때 재분류, 기준별 통계
```
결정 배경은 DECISIONS `ATTR-002`.

(개발 환경) Codex·Claude Code 협업 런타임은 `docs/AI_COLLABORATION.md`와 DECISIONS `OPS-004`를 참조한다. 운영 코드와는 무관하다.

---

### 8. 인증 흐름

```
Firebase Auth (클라이언트 SDK)
    ├── 이메일/비밀번호 직접 로그인
    └── Kakao OAuth → Worker /api/auth/kakao/ → Firebase Custom Token 발급
                    → signInWithCustomToken()
```

관리자 페이지: `app/admin/layout.tsx`에서 `requireAuthenticatedUser()` + 관리자 UID 확인

---

### 9. 테스트 체계

```
npm test  →  node --test test/*.mjs
```

- 287개 테스트 (2026-12-04 기준)
- 모두 소스코드 정적 분석 기반 (실제 결제/DB 접근 없음)
- 커버 영역: Worker 로직, 결제 UX, 헤더, Naver 추적, 보안, 인증, 수강권, 수료증 등
- Google Ads 전환 이벤트 테스트 없음 (추가 필요)

---

### 10. 로컬 개발 환경

```bash
npm run dev          # Next.js 개발 서버 (localhost:3000)
npm run cf:dev       # Worker 개발 (wrangler dev)
npm test             # 전체 테스트
npm run build        # 정적 빌드 → out/
```

환경 변수: `.env.local` (`.env.example` 참조, 실제 값은 별도 보안 경로에서 취득)

---

### 11. 배포 스크립트

| 명령 | 대상 |
|------|------|
| `npm run cf:deploy` | `reset-edu-kakao-auth` Worker (`wrangler.worker.toml`) |
| `npm run cf:deploy:pages` | Cloudflare Pages `zzang1` (`out/` 디렉터리) |
| `releases/home-cards/`에서 직접 wrangler | `resetedu-home-card-release` Worker |

배포 인증: `~/.config/resetedu/cloudflare/deploy.json` (두 개의 스코프별 토큰)
등록: `python3 scripts/cloudflare-deploy.py register`

---

### 12. 관련 외부 서비스

| 서비스 | 역할 | 비고 |
|--------|------|------|
| Cloudflare Pages | 프런트엔드 호스팅 | 프로젝트명 `zzang1` |
| Cloudflare Workers | API 서버, 라우팅 | 2개 Worker |
| Cloudflare Queues | 웹훅 처리 큐 | `resetedu-portone-webhooks` |
| Firebase Auth | 사용자 인증 | |
| Firestore | 주요 데이터베이스 | |
| Supabase | 결제 귀속 원장 | |
| PortOne | 결제 게이트웨이 | KCP, KakaoPay 채널 |
| Google Analytics 4 | 사이트 분석 | |
| Google Ads | 광고 전환 추적 | 현재 오류 — 레이블 미설정 |
| Naver 파워링크 | 광고 전환 추적 | 정상 |
| Cloudflare Stream | 강의 동영상 | 환경 변수로 UID 관리 |
