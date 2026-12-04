# ResetEdu 운영 소스 대조 및 네이버 전환 릴리스

운영 변경은 보류했습니다. 홈페이지·과정 안내 인계 소스로 네이버 변경만 담은 프런트엔드 후보를 분리했습니다. 일반·수용자 결제에 필요한 나머지 운영 원본은 확보되지 않았습니다.

## 운영 버전과 소스 확보 상태

| 대상 | 활성 근거 | 소스 확인 |
| --- | --- | --- |
| 일반 Pages `zzang1` `c8c2e078-6eb8-4971-b73e-16a43874252f` | Pages API의 현재 운영 배포 | 2026-12-02 `main`의 `6f0f8ea`, `commit_dirty=true`. 당시 전체 소스 스냅샷을 찾지 못함 |
| 홈페이지·과정 안내 Pages `668d1ce1-c231-4b97-be94-fe8ed561cb91` | 현재 라우팅 Worker의 `COURSE_GUIDE_PAGES_ORIGIN` | 2026-12-03 `course-guide-release` 직접 업로드. 인계 문서·Codex 기록과 체크섬을 확인한 로컬 인계 ZIP 확보. Cloudflare 커밋 필드는 비어 있어 전체 산출물과의 바이트 단위 재현은 미확인 |
| 수용자 Pages `b24556ec-1de0-45ad-a297-c1184cc62776` | 현재 라우팅 Worker의 `PRISON_PAGES_ORIGIN` | 2026-12-02 `prison-courses-release`, `6f0f8ea`와 `commit_dirty=true`. 당시 소스 스냅샷을 찾지 못함 |
| 일반 결제 Worker `4847cbac-394f-44ae-a103-1b0f735636fc` | `reset-edu-kakao-auth` 운영 트래픽 100% | 2026-12-02 작업 기록에 따르면 직전 운영 모듈을 내려받아 네이버 응답을 추가한 버전. 해당 운영 모듈은 조회했으나 원본 파일 트리와 소스맵을 찾지 못함 |
| 수용자 API 버전 `d04883d8-ea8c-4ebe-85b6-58b991080aa7` | 실제 수용자 프런트엔드가 `prison-scoped-release` URL을 사용. Cloudflare 버전 기록의 마지막 해당 별칭 등록이며 `PRISON_RELEASE_ONLY=true` 확인 | 해당 버전 모듈은 조회했으나 원본·소스맵을 찾지 못함. 일반 결제 Worker의 100% 운영 배포와 별도 |
| 라우팅 Worker `9212283d-0ce4-43ad-b32e-752c48119619` | `resetedu-home-card-release` 운영 트래픽 100%, 두 고정 Pages 주소 확인 | Codex 기록에서 2026-12-03 15:28 UTC 격리 배포 경로를 확인했으나 그 임시 폴더는 현재 없음. 해당 버전 모듈과 정적 자산 조회 가능. 원본·소스맵 미확보 |

GitHub 별도 미러에서 브랜치 3개와 태그 1개, 도달 가능한 커밋 328개를 조사했습니다. 원격 이력에 운영 수용자 화면이나 라우팅 Worker의 소스 커밋은 없었습니다. 로컬 reflog, stash, 프루닝 대상이 된 Worktree 두 개, Git에서 접근 가능한 미참조 커밋, 현재 산출물과 백업, 12월 Codex 작업 기록을 확인했습니다. 미참조 커밋과 두 Worktree의 참조는 6월 버전입니다. 기록에서 확인한 이전 배포 임시 경로와 당시 운영 Worker 추출본은 현재 파일시스템에 없었습니다. Cloudflare 버전별 모듈 조회에서 세 Worker의 원본 소스맵은 반환되지 않았습니다. [Workers 버전별 모듈 조회](https://developers.cloudflare.com/api/resources/workers/subresources/beta/subresources/workers/subresources/versions/methods/get/)

## 변경 분류

| 범위 | 파일과 내용 | 운영 확인 및 배포 영향 |
| --- | --- | --- |
| 네이버 전환 | `lib/analytics/naver.ts`에서 SDK·공통키·NaPm·추적 프레임·중복 방지. `app/checkout/checkout-content.tsx`에서 추적할 신규 주문 등록. `app/payment/success/page.tsx`에서 서버 검증 응답 전달. `worker.js`에서 LIVE·PAID 검증 후 PortOne 실결제액과 SHA-256 주문 ID 반환 | 운영은 이전 추적 번들 제공. 새 프런트엔드의 구매 전환은 새 Worker 응답의 `orderId`에 의존하므로 동시 검증이 필요 |
| 수강권 복구 | `worker.js`의 `findRecentPortOneEntitlementForUser`, `verifyPortOneEntitlementWrite` 등 | 운영 일반·수용자 버전의 모듈에서 해당 함수가 확인되지 않았고 후보에 존재. 전체 후보를 배포하면 주문에서 수강권을 찾고 검증하는 경로가 바뀔 수 있음 |
| 관리자 원장 | `worker.js`의 `buildAdminUserLedgerPatch`, `buildSupabaseMigrationIdentity`, 작업 트리의 `app/admin/_components/supabase-ledger-admin-view.tsx` | 두 운영 Worker에서 해당 함수가 확인되지 않음. 현재 관리자 UI와 데이터 처리 차이의 운영 등가성 미확인 |
| 결제 화면 문구 | `app/checkout/checkout-content.tsx`, `app/payment/success/page.tsx`, 공통 헤더·푸터 | 일반 후보와 실서비스의 정적 HTML에서 헤더의 ‘교육 신청하기’, 푸터의 서류 진위확인 안내, 체크아웃 문장 분할 차이가 확인됨. 라우팅 Worker의 HTML 변환이 영향을 줄 수 있으며 전체 후보의 운영 동등성 미확인 |
| 기타 | `worker.js`, `releases/home-cards/` 및 과정 관련 작업 파일 | 활성 일반 Worker에서 수용자 `finishPrisonPayment`가 확인되지 않았고 해당 별칭에서는 확인됨. 라우팅 Worker의 실제 계정 띠·과정 화면 자산과 과거 인계 ZIP의 경로 설정도 서로 다른 시점임. 공용 코드·설정으로 일괄 배포하면 릴리스 범위를 넘음 |

Workers 비교는 버전 ID로 모듈을 직접 지정해 수행했습니다. `scripts/{name}/content/v2`의 단일 조회 결과를 활성 일반 버전의 코드로 간주하지 않았습니다.

## 격리 후보와 검증

- 인계 ZIP을 별도 Git 저장소에 복원하고 `snapshot/course-guide-668d1ce1`와 `release/naver-course-guide-candidate`를 만들었습니다. 후보 커밋은 `5e72a66d0d19ede8198c477c5234f3b74ad12fee`입니다. 새 정적 빌드의 추적 청크는 `4639-ac7a5d903e5b3f93.js`입니다. 프런트엔드 차이는 네이버 추적 모듈, 체크아웃 주문 등록, 완료 페이지의 응답 전달 세 파일입니다. 현재 작업 트리의 기존 수정사항은 보존했습니다.
- 임시 저장소 없이 후보를 재현하려면 체크섬을 검증한 인계 ZIP을 새 경로에 풀고 [네이버 프런트엔드 패치](../releases/naver-conversion/course-guide-client.patch)를 적용합니다. `RESETEDU_RELEASE_ASSET_PREFIX=/__course-guide-release`로 빌드합니다. 이 후보는 운영 결제 Worker가 제공할 새 응답과 함께 검증해야 합니다.
- 워크스페이스 전체 로컬 회귀 테스트 264개, 지정된 18개 추적·결제 회귀 테스트, TypeScript 검사가 통과했습니다. 이 결과는 로컬 테스트와 모의 연동에 한정됩니다. 실제 결제, Firestore·Supabase 쓰기, 수강권 및 증명서 발급은 실행하지 않았습니다.
- 운영 PC Chromium에서 추적 프레임 HTTP 200, SDK HTTP 200, `b` 페이지뷰 HTTP 204와 공통키를 재확인했습니다. Android 사용자 에이전트 Chromium에서 HTTP/2를 끄고 비필수 이미지를 제한하자 JS 청크의 다운로드 오류가 없이 프레임까지 접근했습니다. 해당 프레임은 HTTP 200 뒤 자동화에서 `ERR_ABORTED`를 기록했고 Runtime 조회가 시간 초과됐습니다. PC에서도 이전 자원 오류가 발생했던 점과 함께 보면 모바일 실기기 장애로 판단할 근거는 없습니다.
- 외부 통신 차단 Chromium에서 동일 출처 SDK 프레임의 원형 NaPm과 `NA_SA` 생성·후속 페이지 유지가 확인됐습니다. Android Chrome과 iOS Safari 실기기, Safari 엔진에서의 동시 탭 중복 방지, 실제 광고 귀속은 미검증입니다.

배포에 필요한 자료는 12월 2일 일반·수용자 Pages의 배포 직전 소스 스냅샷과 일반·수용자 결제 및 최신 라우팅 Worker의 빌드 이전 원본과 공개 빌드 설정입니다. 운영 모듈 및 정적 자산은 복원본을 대조할 증거로 사용할 수 있습니다.
