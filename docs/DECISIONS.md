# 개발 의사결정 기록 (DECISIONS)

주요 아키텍처 결정, 기술적 선택의 이유, 변경 금지 사항을 기록한다.
새로운 개발자(또는 AI 세션)가 왜 이렇게 구현되었는지 이해하기 위한 문서다.

---

## 2026-12-15 세부 사건유형 전용 랜딩페이지를 만들지 않음

강제추행·강간·불법촬영 등은 기존 사건유형 과정의 범위다. 전용 페이지는 같은 과정·서류·신청 버튼을 반복하는 복제 페이지가 되므로 만들지 않고, 과정 페이지에 그 과정 고유의 재발방지 장 내용과 상세내역서 장 제목을 추가했다. '이수증'은 실제 발급 명칭(인지행동기반 재발방지교육 이수증, 심화이수과정)으로만 안내하고 시험평가결과서·QR코드는 쓰지 않는다.

## 구글 애즈 소재는 과정 페이지 하나에 연결하고, 공유 이미지는 덮어쓰지 않는다 (2026-12-14)

- 구글은 광고그룹당 RSA 2개와 RSA별 고유 최종 URL을 권장하지만, 과정마다 실제 랜딩은 그 과정 페이지 하나다. 광고 효력만을 위해 같은 내용의 페이지나 의미 없는 URL 파라미터를 만들지 않는다(도착 페이지 정책의 브리지·중복 위험, 네이버 연관지수는 연결 URL 하나만 봄). 두 RSA는 경로와 메시지로만 나눈다.
- 소재 문구는 `scripts/google-ads/ad-copy-data.mjs` 한곳에서 관리하고, `test/google-ads-copy.test.mjs`가 구글 폭 계산(한글 2자)과 금지 표현을 검사한다. 결과물을 손으로 고치지 말고 생성기를 다시 실행한다.
- 원본 이미지(`/images/*.png`)는 이전 고정 빌드와 라우터가 같은 경로로 참조하므로 내용을 바꾸지 않는다. 가벼운 사본은 `/images/thumbs/`에 새 이름으로 추가하고 화면만 그 경로를 쓴다. 문서·수료증 워터마크는 원본을 쓴다.
- Google 태그의 개인 맞춤 광고 신호·맞춤 이벤트 전송 범위를 바꾸는 일(보고서 3절)은 전환 학습과 정책에 영향을 주므로 사용자 승인 후에만 한다.

## 강의 완료 기준 80%

사용자 지시(2026-12-13)로 강의별 완료 기준을 영상 95% 시청에서 80% 시청으로 낮췄다. 기준은 `app/course-room/page.tsx`, `lib/course/progress-service.ts`, `firebase-functions/src/index.ts` 세 곳의 `80`이며, API Worker는 강의별 완료 여부(완료 강의 수)만 센다. 공개 문구(FAQ, 과정 페이지 수료증 안내)도 80%로 쓴다. `test/home-ad-relevance.test.mjs`가 세 곳과 문구를 함께 검사한다.

## 과정 상세페이지는 "○○ 재범방지교육"과 "수료증"을 함께 받는다

네이버 광고 연관지수는 키워드와 연결 URL 한 개의 텍스트로 매겨지고 하위 페이지는 보지 않는다(ads.naver.com faq/1429, notice/22719). 그래서 수료증 키워드도 별도 페이지 없이 각 과정 URL로 연결하고, 과정 페이지에 "○○ 수료증 발급 안내" 섹션(H2)과 title "○○ 재범방지교육·수료증"을 둔다. "○○예방교육"은 광고 최적화 대상에서 뺐다(FAQ 답변은 유지). 사건별 수료증 전용 페이지 21개는 같은 절차를 반복하는 중복 문서가 되므로 만들지 않는다. 검토 조건은 `docs/investigations/2026-12-13-naver-powerlink-certificate-relevance.md` 6절.


## 수용자교육 직접 등록 건의 이수 승인

사용자 지시(2026-12-06)로 관리자 직접 등록 건은 등록 시 이수 승인한다. 직접 등록 판정은 `registration=admin`, 결제 ID 없음, 또는 출처가 "온라인"이 아닌 경우다. 온라인 결제 신청은 처음부터 항상 출처 "온라인"과 결제 ID를 저장했고 관리자 정보 수정으로 바뀌지 않는다. 기존 레코드는 일괄 수정하지 않고 판정으로 처리하며, 저장된 진행상태는 업무 단계로 두고 화면 표시만 "교육 이수 승인 · 단계"로 한다. 결제 완료·교육기간 경과 확인은 유지한다.

## 수용자교육 문서 자동 문구의 우선순위와 롤백 호환

우선순위는 (1) 배정된 확정 교재 버전의 검토 양식, (2) `lib/prison/course-content.js`에 원문 그대로 등록한 수용자 교재 문구(재산범죄, 마약중독 수료증), (3) 온라인 과정 공식 문서(`certificate-body.ts`, `completion-detail-content.ts`)에서 전달 방식 표현만 바꾼 문구다. 사용자가 나머지 과정은 임의 구성 또는 공란을 허용했고(2026-12-06), 과정별 교재 문구가 오면 (2)에 추가한다. 구 API Worker는 초안을 6개 항목으로만 다시 쓰고 Supabase는 최상위 키를 병합하므로, 새 API는 `officialDraftBackups`에 전체 초안을 따로 두고 빠진 키(없는 키만, 빈 문자열은 의도적 삭제로 유지)를 백업 또는 과정 자동 문구로 채운다.

## 수용자교육 관리자 전용 고정 원본

수용자교육 관리자 문서만 `PRISON_ADMIN_PAGES_ORIGIN`으로 옮기고 수용자교육 공개 경로·결제와 다른 관리자 경로는 기존 고정 원본에 둔다. 두 빌드는 `/__prison-release` 자산 경로를 공유하므로 라우터는 기존 원본을 먼저, `PRISON_ASSET_ORIGINS`를 다음으로 찾는다(내용 해시 파일명). 두 관리자 빌드가 공존하는 동안 관리자 RSC는 전체 문서 로드로 전환한다. 공식 문서 자동 초안은 배정된 확정 교재 버전의 검토 양식만 사용하며, 원문이 확인되지 않은 과정은 양식 등록 필요 상태로 둔다.

---

## 공개 SEO 피드의 원본

과정 상세의 빌드 경로와 사이트맵은 동일한 공개 과정 목록을 사용한다. 칼럼 상세, 사이트맵과 RSS는 기존 공개 칼럼 카탈로그를 공유한다. 정적 빌드의 공개 상태가 운영에 반영되려면 고정 배포의 승격까지 완료해야 한다. 게시 자동화는 공개 칼럼 저장소, 미리보기의 발행·수정·비공개 검증, HTML·RSC·자산 호환성 검사와 롤백 기록을 갖춘 뒤 연결한다.

---

## [ARCH-001] Next.js 정적 Export 사용

**결정**: `output: "export"` — SSR 없이 정적 HTML/JS 파일로 빌드

**이유**:
- Cloudflare Pages에 단순 파일 업로드 방식으로 배포 가능
- Edge 런타임 없이도 전 세계 CDN 배포
- 서버 비용 없음

**제약사항**:
- 서버사이드 렌더링 불가 → 동적 데이터는 클라이언트에서 fetch
- `NEXT_PUBLIC_` 환경 변수는 빌드 타임에 번들에 인라인됨 → 환경 변수 변경 시 반드시 재빌드 필요
- Next.js Image Optimization 미사용 (`unoptimized: true`)

---

## [ARCH-002] 2단계 Cloudflare 아키텍처 (라우팅 Worker + Pages)

**결정**: 모든 `resetedu.kr` 요청을 라우팅 Worker가 가로챈 후 Pages로 패스스루

**이유**:
- 홈페이지를 Pages 운영 배포와 분리하여 고정 배포에서 서빙 가능 (기능 테스트 목적)
- account bar 마크업을 모든 페이지에 일관되게 주입
- 교도소 교육을 별도 Pages 배포에서 서빙 가능 (별도 asset prefix 필요)

**주의**:
- 문서, RSC, 런타임과 정적 파일은 문서별 호환 빌드에서 제공한다. 기존 URL을 참조하는 탭과 롤백을 위해 이전 원본과 청크를 보존한다.
- 일반 고정 원본을 갱신할 때는 활성 일반·수용자·결제 경로를 프리뷰에서 확인한 뒤 라우터 버전을 별도로 승격한다.
- 운영 별칭이 고정 일반 원본과 다를 수 있다. 현재 관리자 HTML과 RSC의 출처 차이 및 준비·승격 조건은 [운영 릴리스 절차](release-runbook.md)에 기록한다.

---

## [ARCH-003] Firebase Auth를 주 인증 시스템으로 사용

**결정**: Supabase Auth 대신 Firebase Auth 사용

**이유**:
- Kakao OAuth 커스텀 토큰 흐름이 Firebase Custom Token과 연동
- 기존 Firestore 데이터와 uid 기반 연동
- Supabase는 결제 귀속 원장 전용으로만 사용

**변경 금지**: Firebase uid와 Supabase 레코드의 `firebase_uid` 연결 구조. 이를 변경하면 과거 결제 기록 조회 불가.

---

## [ARCH-004] Supabase를 결제 귀속 원장으로 분리

**결정**: 광고 귀속(GCLID, Naver 키워드 등) 정보를 Firestore가 아닌 Supabase `payments` 테이블에 저장

**이유**:
- Supabase는 SQL 쿼리로 광고 귀속 분석에 적합 (GROUP BY, WHERE 등)
- Firestore는 집계 쿼리에 부적합
- 결제 원장 데이터는 운영 Firestore와 분리하여 분석 목적으로 사용

**변경 금지**: `payments` 테이블의 기존 컬럼 타입 및 `order_id`/`firebase_uid` 기본키 구조.

---

## [ARCH-005] PortOne을 결제 게이트웨이로 사용

**결정**: Toss Payments 직접 연동 대신 PortOne(포트원, 구 아임포트) 사용

**이유**:
- KCP, KakaoPay 등 복수 채널 단일 SDK로 처리
- 웹훅 표준화

**변경 금지**: `paymentId` 기반 주문 흐름. PortOne의 `paymentId`가 Firestore `purchases`의 key이며 Supabase `order_id`와 연결됨.

---

## [ARCH-006] 광고 귀속 정보를 localStorage에 저장

**결정**: GCLID, UTM, Naver 파라미터를 `localStorage`에 저장하고 결제 시 서버에 전송

**이유**:
- 사용자가 광고 클릭 후 여러 페이지를 탐색해도 귀속 정보 유지
- 쿠키 대신 localStorage → SameSite 정책 무관

**제약사항**:
- 사용자가 다른 기기에서 결제하면 귀속 정보 없음
- incognito 모드에서 탭을 닫으면 localStorage 초기화
- 기존 광고 귀속이 있으면 직접 방문으로 덮어쓰지 않음 (last-click attribution이 아닌 first-click 유지)
- 2026-12-06 [ATTR-002]로 대체: 최초·최근·마지막 광고 유입을 따로 보관한다.

---

## [FEAT-001] account bar 2단계 구조

**결정**: React 컴포넌트(`site-account-bar`)와 Worker 주입 account bar가 공존

**이유**:
- React account bar: Pages 프런트엔드에서 렌더링 (동적 인증 상태 표시)
- Worker 주입: 라우팅 Worker가 HTML에 직접 삽입 (기존 호환성 유지)

**핵심 셀렉터** (`account-bar-legacy.txt`):
```css
nav[aria-label="계정 메뉴"]:not([data-account-bar-release]):not(.site-account-bar)
```
- `.site-account-bar` 예외가 없으면 React account bar가 Worker CSS로 숨겨짐
- 이 `:not(.site-account-bar)` 예외를 절대 삭제하지 않는다

---

## [FEAT-002] Google Ads 전환 레이블 환경 변수

**결정**: Google Ads 전환 레이블을 `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL` 환경 변수로 관리

**현재 상태**: 미설정 → 모든 전환 이벤트 미발송 (오류 — CHANGELOG 2026-12-04 참조)

**수정 절차**:
1. Google Ads 계정에서 전환 액션 레이블 확인
2. Cloudflare Pages `zzang1` 환경 변수에 추가
3. `npm run build` 재실행 → `npm run cf:deploy:pages` 재배포
4. `.env.example`에 항목 추가 (값은 placeholder)

**향상된 전환(Enhanced Conversions) 미활성화**: 사용자 요청에 따라 의도적으로 비활성화 상태 유지.

---

## [FEAT-003] 가상계좌 전환 처리 의도적 미처리

**결정**: 가상계좌 발급 직후(`awaiting_deposit` 상태)에는 Google Ads 전환 이벤트를 발송하지 않음

**이유**:
- 아직 실제 입금이 완료되지 않은 상태에서 전환으로 계산하는 것은 부정확
- 입금 완료 후 사용자가 성공 페이지를 재방문하면 그때 전환 발송 (localStorage dedup으로 중복 방지)

**한계**: 사용자가 재방문하지 않으면 전환 미집계. 서버사이드 Google Ads Conversion API 미구현.

---

## [OPS-001] 단일 토큰 대신 스코프별 2개 토큰 사용

**결정**: Worker 배포용 토큰과 Pages 배포용 토큰을 분리

**이유**:
- 최소 권한 원칙
- 하나의 토큰 유출 시 피해 범위 제한

**토큰 위치**: `~/.config/resetedu/cloudflare/deploy.json` (mode 600, 디렉터리 mode 700)
**등록 방법**: `python3 scripts/cloudflare-deploy.py register`

---

## [OPS-002] 교도소 교육 별도 asset prefix

**결정**: 교도소 교육 빌드는 `RESETEDU_RELEASE_ASSET_PREFIX=/__prison-release`로 별도 빌드

**이유**:
- 교도소 교육 페이지는 별도 Pages 배포에서 서빙
- 일반 Pages와 동일한 `/_next/` 경로를 사용하면 라우팅 Worker에서 혼용 위험

---

## [SEC-001] 관리자 페이지 보안

**결정**: 관리자 페이지는 클라이언트사이드 Firebase Auth + UID 화이트리스트로 접근 제한

**변경 금지**: `app/admin/layout.tsx`의 UID 체크 로직. 우회 시 전체 운영 데이터 노출.

---

## [SEC-002] PII 필터링

**결정**: Google Ads / GA4 이벤트 전송 시 `sanitizeParams()`로 PII(이메일, 이름, 전화번호, uid) 자동 제거

**변경 금지**: `lib/analytics/ga.ts`의 `sanitizeParams()` 함수 및 PII 키 목록.


## Google Ads 구매 전환의 서버 확인과 중복 제거

- 온라인 결제 신규 및 재확인 응답은 서버가 검증한 활성 수강권과 동일 결제 ID를 사용한다. 수용자교육 응답은 명시적인 결제 완료 상태를 사용한다. 모두 서버 확인 금액이 양의 정수일 때만 Google 구매 측정을 실행한다.
- PortOne 결제 ID에 회원 식별자 일부가 포함될 수 있어 SHA-256 거래번호를 사용한다. 동일 주문은 새로고침하거나 SDK 차단 후 다시 방문해도 같은 해시를 사용한다. 기존 로컬 중복 방지 키를 유지한다.
- Google 태그 처리 콜백 시 로컬 중복 표식을 저장한다. 강제로 콜백을 호출하는 타임아웃은 제거했다. 태그 처리와 실제 계정 집계는 별개의 확인 단계다.
- 결제 확인 응답은 Playwright에서 대체한다. Google의 실제 태그 JS가 보내려는 요청은 모두 브라우저에서 가로챈다. 수용자교육 전용 빌드는 별도 API 및 자산 경로를 같은 방식으로 검증한다.


## 고정 홈페이지와 일반 Pages의 공용 자산 보호

- 일반 Pages와 홈페이지 HTML의 배포 ID가 달라도 새 일반 Pages 배포가 홈페이지에 영향을 줄 수 있다. 운영 홈페이지가 참조하는 경로 중 일반 Pages에서 제공 중인 JS/CSS는 일반 Pages 후보에도 같은 바이트로 존재해야 한다.
- `7b34baa`에서 빌드한 결제 후보는 기존 일반 기준 재빌드와 PC·모바일 홈페이지 HTML 구조 및 스크린샷이 일치했으나, 실제 공개 홈페이지가 참조하며 현행 일반 Pages에서 확인된 자산 다섯 개가 후보에서 누락됐다. 두 고정 원본 소스의 정합성과 별개로 이 조건 때문에 바로 일반 배포할 수 없다.
- 원본이 확보되면 확인된 자산과 라우팅 의존성을 기준으로 범위를 다시 분리한다. 다른 선택지는 결제 완료 전용 주소만 새 원본으로 보내는 제한적 라우팅 변경이며, 이 경우 활성 Worker 원본과 별도 승인 및 회귀 검증이 필요하다.
- 검증용 산출물에는 배포 준비 영수증을 부여하지 않는다. 운영 승인을 위한 산출물은 깨끗한 커밋, 체크섬, 실제 브라우저 테스트 결과와 함께 별도 디렉터리에 보존한다.

## 결제 성공 문서의 빌드 경계

일반 구매 전환을 위해 공용 정적 자산을 교체할 필요가 없는 독립 문서 방식을 선택했다. 기존 공개 오리진에서 인증과 광고 유입 상태를 이용한다. 전용 청크 prefix와 native navigation으로 다른 Next.js 빌드 간 RSC 병합을 피한다. 운영 올바른 경로와 ID를 확인한 후에만 연결할 수 있다.

방법 비교, 자산 목록, 배포와 복구 계획은 [독립 릴리스 기록](google-ads-isolated-release.md)에 있다.

---

## [OPS-003] www.resetedu.kr은 apex로 301 리디렉션

**결정**: 대표 도메인은 `https://resetedu.kr`이다. 라우팅 Worker가 `www.resetedu.kr`의 GET·HEAD만 같은 경로와 쿼리로 301 응답한다. 다른 메서드는 리디렉션하지 않는다.

**이유**: www는 Pages 커스텀 도메인으로 `zzang1` 운영 별칭(수용자교육 빌드)을 직접 받아 apex와 다른 첫 화면을 보여 줬다. www에 의존하는 결제·인증·광고 경로는 없다. 301 응답은 POST를 GET으로 바꿀 수 있으므로 GET·HEAD만 옮긴다.

**제약사항**: Worker 경로 `www.resetedu.kr/*` 등록에는 Workers Routes 편집 권한이 필요하다([운영 릴리스 절차](release-runbook.md)의 "www 리디렉션").

---

## [ATTR-002] 유입경로 10개 분류와 최초·최근·마지막 광고 유입 분리 (2026-12-06)

**결정**:
- 유입경로는 `lib/marketing/attribution-model.js` 한 곳에서 판정한다. 네이버 파워링크, 구글 검색광고, 네이버·구글 자연검색, 네이버 블로그·카페, 카카오톡, 기타 외부 사이트, 직접유입, 출처 확인 불가의 10개다. 광고 클릭 ID(gclid·gbraid·wbraid), 네이버 광고 파라미터(NaPm·n_*), UTM, 리퍼러 호스트, 카카오톡 인앱 브라우저만 근거로 쓴다. 도메인만으로 광고로 판정하지 않는다.
- 브라우저는 최초·최근·마지막 광고·마지막 비직접 유입을 새 키 `resetedu:attribution:v2`에 보관한다. 사이트 내부, 결제대행사, 로그인 제공자 리퍼러와 30분 안의 재로딩은 새 유입이 아니다.
- 공유 키 `resetedu:attribution`은 기존 형식을 유지하고 압축한 이력(`touches`, 1.8KB 이하)을 덧붙인다. 기존 결제 화면(`9a7abc3b`)이 이 객체를 그대로 결제 요청에 싣는다. `params`는 비워 내부 URL로 광고 파라미터가 복사되지 않게 했다.
- Worker는 클라이언트 분류값을 믿지 않고 근거에서 다시 판정한다. 이력은 기존 jsonb 컬럼 `activity_logs.metadata.attribution`(payment_completed, event_key 중복 무시)에 한 번만 기록한다. `payments` 컬럼과 기존 값은 바꾸지 않는다. 과거 행은 관리자 화면에서 읽을 때만 재분류한다.
- 관리자 원장 페이지 `/admin/supabase-ledger/`만 라우터 `GENERAL_ADMIN_PAGES`로 일반 릴리스에서 제공한다. 다른 관리자 화면은 수용자교육 원본에 그대로 둔다.
- 내부 유입 수집은 네이버 광고 측정 동의(네이버로 전송)와 별개로 유지하고, 결제 시점의 동의 상태를 원장에 함께 기록한다.

**이유**: 기존 코드는 NaPm을 수집하지 않아 네이버 파워링크 결제 81건이 외부유입으로 표시됐다. 첫 기록 이후에는 광고 파라미터가 있을 때만 덮어써서 최초 직접유입이 이후 외부 유입을 가렸다. 체크아웃 URL에 복사된 광고 파라미터 때문에 기존 결제 화면이 자기 자신을 새 진입으로 기록하기도 했다.

**제약사항**: 다른 기기·브라우저에서 결제하거나 저장소가 차단되면 이력이 없다. 과거 결제는 단일 기록뿐이라 최초·최근 유입을 확정할 수 없다. 기존 결제 화면이나 수용자교육 화면에 광고 파라미터로 직접 들어오면 공유 키가 기존 형식으로 덮어써지며, 다음 일반 페이지 방문 때 이력에 합쳐진다. 결제 직전에 그렇게 되면 그 결제는 단일 기록으로 남는다.

---

## [OPS-004] Codex · Claude Code 공통 협업 런타임 (2026-12-06)

**결정**: 두 AI의 Hook(`.claude/settings.json`, `.codex/hooks.json`)이 같은 스크립트 `scripts/ai-collab/collab.mjs`를 호출한다. 실시간 소유권 잠금은 작업 트리별 `.ai-collab/lock.json`(gitignore)에 두고, 세션 ID·에이전트 프로세스·heartbeat로 활성/유휴(15분)/종료/비정상 종료를 판단한다. `docs/SESSION_LOCK.md`는 커밋되는 이력으로만 남긴다. 상호 위임은 같은 스크립트의 `delegate`(깊이 1, 횟수·시간·재시도 한도)로 하고, Claude Code는 공식 `codex-plugin-cc`도 쓸 수 있다.

**이유**: 커밋해야 하는 잠금 파일은 Codex 샌드박스에서 `.git`이 읽기 전용이라 기록할 수 없었고(2026-12-05 Codex 세션 중단), 비정상 종료 뒤에는 사람이 지워야 했다. 프로세스 생존과 heartbeat를 쓰면 순차 사용은 자동으로 인계되고, 실제 동시 수정만 막는다. 대화 원문·인증정보·고객정보는 저장하지 않고 요청 요약만 개인정보를 지워 로컬에 둔다.

**제약사항**: Codex Hook은 사용자가 Codex의 `/hooks`에서 한 번 신뢰해야 실행된다. 그 전에는 AGENTS.md 지시에 따른 수동 `status` 확인만 된다. Codex 샌드박스 안에서는 다른 PID 네임스페이스라 상대 프로세스 생존을 볼 수 없어 활동 시각으로 판단한다. 명령 차단은 정규식 기반 안전망이며 권한 체계를 대신하지 않는다.

