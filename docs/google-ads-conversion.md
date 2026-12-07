# Google Ads 구매 전환 운영 기준

2026-12-07 사용자 요청("구매 (2)" 신규 구매 전환 액션 적용 및 운영 검증)에 따라 정리했다.

## 현재 값

| 항목 | 값 | 위치 |
|---|---|---|
| Google 태그(전환 ID) | `AW-18408125908` | `app/layout.tsx`(공통 태그 1회), `lib/analytics/ga.ts` |
| 구매 전환 라벨 | `8QAaCN7_lMUdENTr1slE` ("구매 (2)" 스니펫의 `send_to`와 동일) | 빌드 공개 설정 `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL` |
| 라벨 보호 | `next.config.ts`(운영 빌드 차단), `scripts/cloudflare-deploy.py`(번들 확인), `test/google-ads-conversion-regression.test.mjs` | |
| GA4 | `G-26W9V3JG3E` (같은 gtag.js가 대상 컨테이너를 추가로 불러온다. 중복 설치 아님) | |

Git 기록상 이 저장소에서 사용한 구매 전환 라벨은 이것 하나다. 2026-12-04 이전 운영 빌드는 라벨 환경변수가 비어 있어 Google Ads 구매 전환이 한 건도 전송되지 않았다(`docs/HANDOFF.md` 2026-12-04 감사). 같은 날 `dded24c`·`3daef06`에서 라벨과 결제 검증 조건을 적용했다.

## 전송 조건

`trackGoogleAdsPurchaseConversionOnce`(`lib/analytics/ga.ts`)는 결제 완료 화면(`app/payment/success/page.tsx`, 수용자교육 완료 화면도 같은 컴포넌트)에서만 호출된다.

- 서버 결제 확인 API가 PortOne 승인과 금액을 검증한 응답이 `paid`(일반 과정은 `accessStatus: active`)이고, 응답 결제번호가 URL 결제번호와 같고, `totalAmount`가 양의 정수일 때만 보낸다.
- `value`: 서버 응답 `totalAmount`(할인·제휴코드 적용 후 주문 금액, 서버가 PortOne 승인 금액과 대조). `currency`: `KRW`.
- `transaction_id`: PortOne 결제번호의 SHA-256. 결제 건마다 고유하고 Google이 같은 값을 중복 전환으로 제거한다. 결제번호 원문에 회원 식별자가 들어갈 수 있어 원문은 보내지 않는다.
- 보내지 않는 경우: 결제 신청·결제창 진입, 실패·취소 복귀, 미입금 가상계좌(`awaiting_deposit`), 결제번호 없는 직접 접속, 금액 누락, 다른 결제번호 응답.
- 중복 방지: 브라우저 `localStorage`의 `resetedu:ga:ads_purchase_conversion:<결제번호>`(태그 콜백 후 기록), 같은 화면 내 진행 중 집합, Google의 `transaction_id` 중복 제거. 키는 결제번호별이라 라벨을 바꿔도 새 결제의 전환을 막지 않는다.
- 네이버 구매 전환은 별도 모듈(`lib/analytics/naver.ts`)이며 변경하지 않았다.

## 라벨 변경과 롤백

1. Google Ads에서 새 액션의 스니펫 `send_to`를 확인한다. 같은 결제가 두 액션에 잡히지 않도록 이전 액션은 삭제하지 말고 "보조 전환"으로 바꾼다.
2. `next.config.ts`의 `APPROVED_ADS_LABEL`, `scripts/cloudflare-deploy.py`의 승인 라벨, `.env.local`/빌드 설정, `test/google-ads-conversion-regression.test.mjs`와 `tests/browser/google-ads-purchase.spec.ts`의 기대값을 함께 바꾼다.
3. 일반 Pages와 수용자교육 Pages를 릴리스 절차대로 새로 빌드·배포한다. 결제 완료 화면은 일반 고정 원본과 수용자교육 원본 두 곳에서 제공된다.
4. 롤백: 위 값을 이전 라벨로 되돌려 다시 빌드하거나, 라우터·Pages를 이전 버전으로 되돌린다. 과거 결제를 일괄 재전송하지 않는다.

## 운영 검증

`scripts/verify-live-ads-conversion.mjs`는 운영 HTML·JS와 실제 Google 태그를 불러오고, 로그인과 결제 확인 API만 모의한다. Google 전환 요청은 브라우저 안에서 가로채 로컬로 응답하므로 Google Ads 통계에 반영되지 않는다. 네이버 수집 요청도 차단한다.

```sh
FIREBASE_API_KEY=<lib/firebase/client.ts의 공개 웹 키> RESETEDU_CHROMIUM=<chromium 경로> FONTCONFIG_FILE=<글꼴 설정> \
  node scripts/verify-live-ads-conversion.mjs
```

2026-12-07 결과(PC·모바일 × 일반 결제·미입금 가상계좌·수용자교육 결제): 모든 경로 200, Ads 태그 1회. 결제 완료는 전환 이벤트 1건, 요청 2건(`/pagead/conversion/`, `/pagead/1p-conversion/`)에 라벨·금액·KRW·SHA-256 거래 ID 일치, 새로고침·재방문 추가 요청 0. 미입금 가상계좌는 전환 0. 네이버 구매 신호는 결제 완료에서 1회, 미입금 0.

## 남은 한계

- 가상계좌는 입금이 나중에 확인되면 사용자가 완료 화면에 없으므로 브라우저 전환이 전송되지 않는다. 서버는 결제 기록에 `google_gclid`·`google_gbraid`·`google_wbraid`를 보관하므로 Google Ads 오프라인 전환 가져오기(수동 업로드 또는 API)로 보완할 수 있다. API 연동에는 Google Ads 개발자 토큰과 OAuth가 필요하다.
- 사용자가 결제 확인 응답 전에 완료 화면을 닫으면 전환이 전송되지 않는다.
- Google 동의 모드(Consent Mode) 기본값은 설정되어 있지 않다. 사이트의 동의 선택은 네이버 측정에만 적용된다.
- 실결제와 Google Ads 관리자 화면의 실제 집계는 이 검증 범위 밖이다.
