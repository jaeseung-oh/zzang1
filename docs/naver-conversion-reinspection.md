# 리셋재범방지교육센터 네이버 검색광고 전환 재검수

## 2026-12-22 현재 상태 (dec22all, 이 절이 최신)

공식 가이드([개발자 가이드](https://naver.github.io/conversion-tracking/), [NHN DATA 가이드](https://navercts.gitbook.io/guide)) 기준 점검 결과:

| 가이드 항목 | 운영 상태 |
|---|---|
| 공통 스크립트(wcslog.js, `wcs_add.wa`, `wcs.inflow("resetedu.kr")`, `wcs_do`)가 모든 페이지에서 실행 | 54개 페이지 전부 실행, 클릭·동의 불필요 |
| 공통키 1개, 구버전 `cnv`/`_nasa` 중복 없음 | 확인 |
| 페이지당 로그 1건(전환 페이지 2건) | 확인(로그인 화면으로 넘어가는 3개 페이지는 화면 전환으로 2건) |
| NaPm 원형 유지, 리디렉션(www, http, 끝 슬래시, index.html) 후에도 변형 없음 | 확인 |
| 광고 쿠키 3~4개(NA_SA·NA_SAS·NVADID·NA_CO) 생성·유지 | 실제 wcslog.js로 확인 |
| 전환 코드 `purchase`(value 문자열, id), `sign_up`, `begin_checkout`, 공통 스크립트 다음 실행 | 확인(일반·수용자 모두) |
| 수용자교육 KCP 결제 완료 → purchase | 확인(모의 결제) |

실제 결제는 NHN DATA가 직접 테스트할 수 없으므로 자가 테스트 자료를 보낸다([자가 테스트 가이드](https://navercts.gitbook.io/guide/self_test)).

1. Chrome에 「네이버 전환 스크립트 어시스턴트」 확장을 설치한다.
2. 네이버에서 광고 키워드를 검색해 광고를 클릭한다(시각·키워드 기록).
3. 회원가입 → 결제(소액 과정, 카드) → 결제완료까지 진행한다. 각 화면에서 어시스턴트 아이콘이 초록색인지 보고 「전체 다운로드」를 받는다.
4. NHN DATA(`navercts@nhndata.com`, 1877-7035)에 재검수 요청: 공통키 `s_282e28d6411b`, 광고 클릭 시각·키워드, 결제 시각·금액, 어시스턴트 다운로드 파일을 첨부. 허용 버튼 등 별도 조작 없이 측정된다고 적는다.

---

진단 도메인은 `resetedu.kr`, 공통키는 `s_282e28d6411b`, 광고매체는 SA입니다. NHN DATA의 검수 결과는 실패이며 재검수는 아직 요청하지 않았습니다.

## 운영에서 확인한 내용

- 2026-12-04 데스크톱 Chromium으로 광고 클릭 없이 홈페이지에 직접 접속했습니다. `wcslog.js`는 HTTP 200이었고 추적 프레임에서 `wcs.inflow`, `wcs_do`, `wcs.trans`가 함수로 로드됐습니다. `wcs_add.wa`와 `b` Payload의 `wa`가 공통키와 일치했습니다.
- 홈페이지의 `POST /b`는 HTTP 204였습니다. Payload에 `trans`가 없었고 `e`는 비어 있었습니다. 이 요청은 페이지뷰입니다. 직접 방문에서 `NA_SA`는 관찰되지 않았습니다.
- 모바일 사용자 에이전트의 Chromium 직접 방문은 도메인 도달을 확인했습니다. 해당 관찰에서 SDK와 `b` 패킷을 확인하지 못했습니다. 실기기 및 다른 브라우저는 미검증입니다.
- 홈페이지는 `/__course-guide-release/_next/…`, 일반 완료 페이지는 `/_next/…` 자산을 참조했습니다. 홈페이지 번들은 `NEXT_PUBLIC_NAVER_PURCHASE_MODE`를 빌드 시 상수로 치환하지 않았고 브라우저의 기본 process 폴리필 환경은 비어 있었습니다. 일반 완료 번들에서는 `purchase`가 상수였지만 주문번호를 보내지 않았으며, 응답에서 `accessStatus === "active"`인 경우만 추적했습니다.
- 수용자교육 홈페이지는 응답했습니다. 결제번호 없는 수용자 완료 URL은 라우터의 조건에 따라 HTTP 400을 반환했습니다. 수용자 주문으로 승인 응답과 구매 패킷을 확인하는 작업은 남아 있습니다.

## 코드 검토 결과

| 경로 | 서버와 추적 조건 | 실제 구매 검증 |
| --- | --- | --- |
| 일반 기본·심화·심리상담 종합 및 공용 체크아웃을 쓰는 가족교육 | 일반 Worker가 PortOne 조회와 주문 검증을 처리합니다. 기존 추적 응답이 제외하던 심리상담 종합을 포함합니다. | 미검증 |
| 수용자 기본·심화 | 별도 API 설정 시 수용자 Worker의 확인 경로를 사용합니다. Supabase `prison_records`의 주문·신청을 연결하고 `paid`로 확정한 후 공용 완료 컴포넌트에서 추적합니다. 별도 완료 URL의 추적용 경로는 일반 완료 경로로 정규화합니다. | 미검증 |
| 신용카드·실시간 계좌이체·카카오페이 | 체크아웃의 `CARD`, `TRANSFER`, `EASY_PAY` 분기를 검토했습니다. 각 채널의 실제 운영 활성 상태와 승인 전환은 미검증입니다. | 미검증 |
| 가상계좌 | 발급·입금 대기 동안 전환이 없습니다. 입금 후 원래 브라우저에서 완료 경로를 다시 열고 서버가 `PAID`를 확인하면 전환 대상입니다. | 미검증 |
| 수기 입금·관리자 처리 | 자동 네이버 전환을 실행하는 브라우저 완료 흐름이 없습니다. 검토한 SA 웹 가이드에서 이탈 이후 입금을 전송하는 공개 서버 연동 방법은 확인되지 않았습니다. | 자동 추적 범위 밖 |

광고 랜딩 검증식에 NHN DATA 예시의 `et`, `ba`, `aa`를 허용했습니다. 유효한 `NaPm`의 인코딩을 보존하고, SDK가 늦게 로드되는 경우 탭의 세션 저장소에서 정제된 랜딩을 복원합니다. Firebase 로그인 코드는 이메일·비밀번호 인증을 사용하고 결제 과정의 동일 사이트 이동에서는 상위 도메인 쿠키를 재사용할 수 있습니다. 광고 클릭부터 로그인, PG 이동, 결제 완료까지 실제 쿠키가 유지되는지는 별도 검증이 필요합니다. [정상수집 필요조건](https://navercts.gitbook.io/guide/gather_description)

신규 전환은 PortOne 실연동 채널의 `PAID`, 승인 응답의 주문 ID 일치, 양의 정수 실결제액을 확인한 후 보냅니다. `wcs.trans()`에는 `type: "purchase"`, PortOne `amount.paid`를 담은 `value`, 주문별 SHA-256 식별자 `id`를 넘깁니다. 원본 결제번호에 Firebase UID 일부가 들어갈 수 있어 전송용 주문 ID를 별도로 계산합니다. 상품 배열을 생략하고 추적 프레임의 URL, referrer, 광고 쿠키에 포함된 기존 URL을 검사합니다. [구매완료 설치 가이드](https://navercts.gitbook.io/guide/script_guide) · [네이버 개발자 가이드](https://naver.github.io/conversion-tracking/pages/01_script_guide_wcstrans/) · [PortOne 결제금액 필드](https://portone-io.github.io/server-sdk/js/types/Payment.PaymentAmount.html)

같은 브라우저에서 시작한 체크아웃을 20일간 등록합니다. 전송 승인 후 주문 단위 로컬 기록을 저장하고, Web Locks가 제공되는 브라우저에서 동시 탭을 직렬화합니다. 체크아웃 등록이 없으면 기존 주문 조회에서 신규 전환을 시작하지 않습니다. SDK가 전송을 거부하면 완료 기록을 남기지 않습니다. SDK가 전송을 접수한 뒤의 네트워크 실패는 SDK 반환값으로 구분할 수 없으므로 수집 성공은 Network와 NHN DATA에서 확인해야 합니다. 구버전 `cnv`와 신규 `trans`의 보고서 필터링 이력은 NHN DATA 확인 대상입니다. [정상설치 확인방법](https://navercts.gitbook.io/guide/gather_monitor) · [cnv 전환 가이드](https://naver.github.io/conversion-tracking/pages/05_cnv_to_trans_guide/)

## 승인 후 운영 배포 확인

2026-12-04 배포 승인을 받은 후 아래 운영 버전을 조회했습니다. 로컬 후보에 현재 일반 결제 Worker의 함수 목록과 다른 수강권 복구 및 관리자 원장 코드가 들어 있고, 정적 후보에서도 일반 체크아웃과 완료 페이지의 공개 문구 차이를 확인했습니다. 이번 승인 범위 내에서 교체할 수 있도록 운영 버전과 일치하는 소스가 필요합니다. 운영 배포는 보류했고 다음은 복원 기준으로 기록한 기존 버전입니다.

| 대상 | 운영 배포 또는 버전 |
| --- | --- |
| Pages `zzang1` 기본 운영 배포 | `c8c2e078-6eb8-4971-b73e-16a43874252f` |
| 홈페이지·과정 안내용 고정 Pages 배포 | `668d1ce1-c231-4b97-be94-fe8ed561cb91` |
| 수용자교육용 고정 Pages 배포 | `b24556ec-1de0-45ad-a297-c1184cc62776` |
| 일반 결제 Worker `reset-edu-kakao-auth` | `4847cbac-394f-44ae-a103-1b0f735636fc` |
| 위 Worker의 `prison-scoped-release` 별칭 | 버전 목록의 최신 별칭 등록 `d04883d8-ea8c-4ebe-85b6-58b991080aa7` |
| 도메인 라우팅 Worker `resetedu-home-card-release` | `9212283d-0ce4-43ad-b32e-752c48119619` |

일반 Pages는 이전 운영 배포로 롤백합니다. 고정 Pages 배포는 라우팅 Worker의 이전 번들과 원본 주소를 복구합니다. 일반 결제 Worker는 기존 운영 버전으로 롤백하고, 수용자 별칭 변경 시에는 별칭의 이전 매핑을 별도로 복구해야 합니다. [Cloudflare Pages 롤백](https://developers.cloudflare.com/pages/configuration/rollbacks/) · [Workers 롤백](https://developers.cloudflare.com/workers/configuration/versions-and-deployments/rollbacks/)

인계 소스에 이번 추적 변경만 복사해 홈페이지, 일반, 수용자 총 세 가지 새 정적 후보를 격리 경로에서 생성했습니다. 세 후보의 추적 청크 SHA-256 앞 12자리는 `dd8682a4f0f3`이며 신규 체크아웃 추적 키와 공통키를 검사했습니다. 홈페이지와 표본 과정 상세의 공개 문구는 운영과 일치했습니다. 일반 체크아웃·완료 페이지는 차이가 있어 업로드 대상에서 보류했습니다.

네이버 개발자 가이드는 `trans.id`를 광고주 사이트에서 생성하는 문자열로 정의합니다. 64자리 16진수 SHA-256 식별자는 공개된 형식에 부합합니다. 길이 제한과 NHN DATA의 최종 수집 판정은 실제 검수에서 확인해야 합니다. 운영에서 조사한 번들과 이번 추적 코드에는 `cnv` 호출이 확인되지 않았습니다. [네이버 개발자 가이드](https://naver.github.io/conversion-tracking/pages/01_script_guide_wcstrans/) · [cnv 전환 가이드](https://naver.github.io/conversion-tracking/pages/05_cnv_to_trans_guide/)

운영 모바일 및 PC Chromium 재현에서 Next.js JS 청크 다운로드가 `ERR_INSUFFICIENT_RESOURCES`로 실패했고 SDK 요청은 시작되지 않았습니다. HTTP/2를 끄고 캐시를 유지한 모바일 재시도에서는 청크가 HTTP 200을 반환했고 추적 프레임 문서까지 요청됐으나, 페이지뷰는 관찰되지 않았습니다. 추적 프레임의 운영 응답은 동일 출처 프레임을 허용합니다. 별도 외부 차단 Chromium에서는 실제 SDK 파일을 사용해 동일 출처 추적 프레임에서 NaPm의 원래 인코딩, `NA_SA` 생성, 완료 경로까지 쿠키 지속, 빈 페이지뷰 리퍼러를 확인했습니다. 브라우저 쿠키 동작을 확인한 결과이며 실제 광고 귀속과 구매 패킷은 미검증입니다.

1. 기존 `out`과 운영 HTML의 JS 경로 및 해시를 대조하고 교체 대상 빌드 출력을 확정합니다. 일반 Pages `zzang1`, 홈페이지·과정 가이드의 고정 Pages 배포, 수용자교육의 고정 Pages 배포를 각각 확인합니다. 라우팅 Worker의 `COURSE_GUIDE_PAGES_ORIGIN`과 `PRISON_PAGES_ORIGIN`이 가리키는 버전을 함께 확인합니다.
2. 일반 결제 Worker와 수용자 전용 API Worker의 설정과 토큰 범위를 확인합니다. 서버 응답에 `naverVerifiedPurchase.orderId`가 먼저 제공되어야 새 브라우저 코드가 전환을 실행합니다. `AGENTS.md`의 래퍼 절차에 따라 승인된 대상에 코드만 반영합니다.
3. 배포 후 공개 랜딩, 일반 완료, 수용자 완료 경로에 사용되는 JS에서 신규 추적기가 서빙되는지 확인합니다.

## 실제 구매 증빙 수집

1. 승인된 실제 검색광고 테스트에 사용할 키워드와 결제수단을 정합니다. Chrome 새 프로필에서 DevTools의 **Network → Preserve log**를 켜고 `wcs`로 필터링합니다. 모바일 실기기는 원격 디버깅을 사용합니다.
2. 실제 광고 클릭 시각(KST)과 키워드를 기록합니다. 최초 URL과 최종 랜딩 URL에서 `NaPm`의 원 인코딩이 유지되는지 비교합니다. **Application → Storage → Cookies**에서 `NA_SA`의 생성, 도메인, 경로를 기록하고 로그인과 PG 복귀 후 유지 여부를 확인합니다. 쿠키 값과 광고 클릭 식별값은 제출본에서 가립니다.
3. 실제 주문을 완료하고 승인 시각(KST), 결제수단, 실제 최종 결제금액을 기록합니다. 완료 URL은 일반 `https://resetedu.kr/payment/success/`, 수용자 `https://resetedu.kr/prison-education/payment/success/`이며 제출본에서는 URL 쿼리를 가립니다. 가상계좌는 발급 직후 `purchase`가 0건임을 먼저 기록하고, 입금 후 같은 브라우저에서 완료 경로를 다시 열어 확인합니다.
4. 완료 페이지에서 발생한 **모든 `b` 요청**에 대해 Network 목록, Headers의 요청 URL·응답 상태, Payload를 캡처합니다. `wa`, `trans.type`, `trans.value`, `trans.id`가 보이도록 하고 `u`, `e`, `trans.ai`에 개인정보가 포함되는지 점검합니다. 서버 확인 응답에서 승인 금액 및 전송용 주문 식별자를 대조한 뒤 구매 패킷과 페이지뷰를 구분합니다.
5. 로그를 유지한 채 새로고침, 뒤로가기 후 복귀, 같은 완료 URL 재접속을 각각 실행합니다. 동일 `trans.id`의 추가 `purchase` 건수를 기록합니다. 별도 구매를 진행한 경우 새 주문 식별자와 별도 구매 전환을 확인합니다.
6. 완료 페이지 소스는 Elements에서 복사한 뒤 개인정보를 제거하거나, 관련 소스인 `app/payment/success/page.tsx`와 `lib/analytics/naver.ts`의 전환 부분을 발췌합니다. 인증 헤더, 세션·쿠키 값, 원본 주문번호, 카드·계좌정보, 이름, 연락처, 상담정보와 수용 관련 정보를 삭제합니다. 전체 HAR 대신 마스킹된 캡처를 첨부합니다. [NHN DATA 자가 테스트 제출 가이드](https://navercts.gitbook.io/guide/self_test)
7. 패킷 분석을 맡기려면 브라우저에서 저장한 HAR을 로컬에서 다음 명령으로 요약하고, 생성한 JSON과 마스킹한 캡처만 전달합니다. 요약에는 `b` 패킷 일시·상태·공통키·종류·금액·전송용 주문 식별자와 주문별 전환 건수가 포함됩니다. 광고 키워드와 `NA_SA` 쿠키 캡처는 별도로 준비합니다.

   ```sh
   node scripts/summarize-naver-har.mjs /path/to/chrome-export.har > naver-review-packets.json
   ```

| 첨부 | 수집 상태 |
| --- | --- |
| 완료 페이지 URL 및 관련 소스 | URL 경로와 저장소 소스 준비, 운영 발췌는 배포 후 |
| 전체 `b` 패킷 Payload 및 응답 캡처 | 실제 구매 테스트 후 |
| `purchase` 유형, 실제 금액, 전송용 주문 식별자 | 실제 구매 테스트 후 |
| 광고 클릭 및 결제 시각(KST), 광고 키워드 | 실제 광고 테스트 후 |
| `NA_SA` 생성 및 유지, 재방문 시 추가 구매 요청 건수 | 실제 광고·구매 테스트 후 |

## NHN DATA 재검수 요청 이메일 초안

받는 곳 `navercts@nhndata.com`  
제목 **[재검수 요청] resetedu.kr 네이버 검색광고 구매완료 전환 s_282e28d6411b**

안녕하세요. 리셋재범방지교육센터입니다.

`resetedu.kr`의 검색광고(SA) 전환 추적 재검수를 요청드립니다. 공통키는 `s_282e28d6411b`입니다.

PortOne 승인 후 서버에서 결제 완료와 실제 결제금액을 확인한 시점에 `wcs.trans()`로 `purchase` 전환을 전송하도록 수정했습니다. 가상계좌 발급 및 입금 대기 단계에서는 구매 전환을 실행하지 않습니다.

- 테스트 키워드 및 광고 유입 시각(KST) — [기입]
- 결제수단, 승인 시각(KST) 및 실제 구매금액 — [기입]
- 전환 발생 페이지 URL 및 전송용 주문 식별자 — [기입]
- 동일 완료 페이지 재방문 후 추가 구매 전환 건수 — [기입]

완료 페이지의 모든 `b` 요청 Payload와 응답, 광고 랜딩 및 `NA_SA` 확인 자료, 전환 관련 스크립트를 첨부합니다. 구매완료 전환 수집과 SA 광고 귀속 여부를 확인해 주시기 바랍니다. 고객이 이탈한 뒤 가상계좌 입금이 완료되는 경우에 사용할 수 있는 공식 SA 연동 방식이 있다면 함께 안내 부탁드립니다.

감사합니다.  
리셋재범방지교육센터
