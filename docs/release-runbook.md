# ResetEdu 운영 릴리스 절차

## 공개 경로와 운영 기준선

아래 값은 2026-12-05 Cloudflare API 및 공개 HTTPS 응답에서 확인했다. 2026-12-05 05:34Z 이후 일반 문서는 신규 격리 릴리스 `dec05d`가 제공한다(아래 첫 행). 결제 완료·체크아웃 문서·진위확인은 계속 `9a7abc3b`다. 최신 ID는 [운영 릴리스 기록](production-releases.md)을 우선한다. 작업을 시작할 때 ID와 트래픽을 다시 조회한다. `zzang1.pages.dev` 별칭과 고정 배포 호스트는 각각 기록한다.

| 대상 | 운영 관측 | 출처 |
|---|---|---|
| 일반 홈페이지, 과정, 로그인·가입, 칼럼, 후기 (2026-12-05 05:34Z~) | `zzang1` 프리뷰 고정 `7a0f847a-3c70-4ed5-8d86-b1c94f33a8af`, webpack `72bdf92452e3e80b`, 자산 `/__general-dec05d/` | `dcfb78b`, `GENERAL_RELEASE_ID=dec05d`. 이전 `dec05b`(`707610b3`)·`dec05c`(`f5fa12ec`) 자산도 계속 매핑 |
| 일반 홈페이지, 과정, 인증 진입점, 일반 체크아웃, 일반 결제 완료 | `zzang1` 고정 `9a7abc3b-eb93-4c77-96a0-abca9de277e1`, webpack `667c4189145f785a` | 업로드 Git 표기 `3978841c987d9d60543491fcf1105a261f167c04`, `commit_dirty=true` |
| `zzang1.pages.dev` 운영 별칭 | `4c92e156-da16-4898-8be7-beb7530794f5` | Cloudflare Git 표기 `4518f722ceb1e4a47050162dec5b670fd4db090f`. 수용자교육 빌드와 같은 배포 |
| `www.resetedu.kr/` | HTTP 200, 수용자교육 빌드 webpack `3f37fbc72c5aba0d` | Pages 프로젝트 커스텀 도메인으로 `zzang1` 운영 별칭을 직접 받는다. 라우터 코드에는 301 처리가 들어 있으나 Worker 경로 `www.resetedu.kr/*`가 아직 등록되지 않았다. 아래 "www 리디렉션" 참조. |
| 수용자교육, 전용 체크아웃, 수용자교육 관리자 | `zzang1` 고정 `4c92e156-da16-4898-8be7-beb7530794f5`, webpack `3f37fbc72c5aba0d` | `PRISON_PAGES_ORIGIN`, `/__prison-release` |
| 일반 관리자 `/admin/` | `Accept: text/html`일 때 수용자교육 webpack. 기본 `Accept` 응답은 일반 webpack | 라우팅 Worker의 관리자 HTML 분기에서 `fetch(request)`로 별칭에 위임 |
| 발급문서 진위확인 | 일반 빌드의 `/verify-document/` | 과정 안내 분기가 수용자교육 분기보다 먼저 선택됨 |
| 결제 완료 독립 Pages | `resetedu-payment-success`의 `a5a7cae8-5807-453c-9868-3a6448ec4db0`, webpack `73bb1cdbbca2519a` | `a63a83c3605c91c692eb605ec10825764ca1fb5a`, `/__payment-release-ga-20261204a`. 프로젝트 직접 URL에서만 독립 빌드 확인 |
| 라우팅 Worker | `resetedu-home-card-release` 활성 `f5f3d244-9d48-48db-ba96-26db62b57046` 100% (2026-12-05 05:34Z, 이전 `18b5bb9d`, `aae45977`, `7109944f`) | Cloudflare 버전 바인딩으로 두 고정 원본 확인. 공개 `/payment/success/`는 일반 고정 원본 |
| 결제 및 Auth API Worker | `reset-edu-kakao-auth` 활성 `355ce878-caec-4da1-a8b0-9a1589ab3544` 100% | Cloudflare 배포 API |

일반 Pages의 dirty 배포는 Git 표기만으로 재현할 수 없다. 기준선을 복원할 때는 원본 소스 사본, Node 버전, `package-lock.json`, 공개 빌드 설정과 비밀 주입 경로, 그리고 산출물 매니페스트를 함께 확보한다. 비밀값은 릴리스 기록에 쓰지 않는다. 해당 사본이 없으면 기존 배포와 자산을 보존하고, 깨끗한 커밋에서 별도의 신규 기준선을 만든다. 운영 원본과 동일하다는 판정에는 파일별 대조가 필요하다.

일반 경로의 고정 원본은 수용자교육 빌드가 `zzang1`의 `main` 별칭을 덮으면서 일반 요청에 수용자교육 청크가 반환된 2026-12-04 장애 뒤 적용됐다. 따라서 고정 원본은 의도적으로 유지한다. 다만 관리자 HTML은 이 수정의 예외로 남았다. 브라우저와 동일한 HTML 요청은 수용자교육 webpack을 참조하고, RSC 요청이 받은 `/admin/index.txt` SHA-256은 일반 고정 원본과 일치했다.

### 2026-12-05 호환성 차이

| 운영 참조 | 참조 위치 | 운영 SHA-256 | 후보에서 관측 |
|---|---|---|---|
| `/_next/static/chunks/5758-4662ac25e76a4f26.js` | 홈 HTML `script[src]` | `b2a0dfd7e73ebac7828bb7a170b6a552c28d536d241d134b6ff5c292c8d786a8` | 동일 경로 없음. 후보의 같은 청크 번호 `5758-6c42bba9aee79aa1.js`는 `5c8298db7055b4bac321349444738261e71165fe6be80192c59af4f2ccf66611` |
| `/_next/static/css/5853116b6de14bcc.css` | 홈 HTML의 stylesheet 및 인라인 Flight 데이터 | `ea8ccc1dedeabda1a930e77af3fdec9f23357c3d7e0fabcd4015282975a1dbbe` | 동일 경로 없음. 모바일 변경을 담은 후보 CSS는 `3be533fa8c5580ba.css`, `e9e4b14525cbca5b688293168295fabd842f099e2ff39a493d667e341cf7d381` |

두 기존 파일은 공개 호스트, 일반 고정 원본 및 운영 별칭에서 동일 해시다. 보호 검사는 운영 별칭에 존재하는 현재 홈페이지 참조를 동일 경로와 바이트로 보존하도록 요구한다. 후보에는 두 경로가 없다. 새 HTML이나 일부 새 CSS만 기존 배포에 섞으면 Flight, 동적 청크 및 열린 브라우저 탭의 이전 참조가 깨질 수 있다. 청크 파일명만으로 JavaScript 바이트가 달라진 정확한 소스 변경까지 귀속할 수는 없다.

기존 CSS는 홈페이지와 과정 목록에서 직접 참조된다. 기존 JavaScript는 두 페이지 외에도 과정 상세, 로그인, 회원가입, 대시보드, 체크아웃, 결제 완료, 수료증, 문서 진위확인 및 칼럼 HTML에서 확인했다. 수용자교육 HTML의 같은 이름은 전용 prefix 경로에 속한다.

기존 후보 `ecb3cf0`의 공개 설정은 `NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_CONVERSION_LABEL=8QAaCN7_lMUdENTr1slE`, 일반 자산 prefix 미설정이다. `package-lock.json`과 Next.js 15.5.14를 사용했다. 이 후보를 운영 dirty 배포의 전체 소스나 빌드 환경으로 간주할 수 없다.

## 일반 홈페이지 변경의 준비와 승격

신규 격리 후보에서는 `zzang1`의 별도 프리뷰 배포 UUID를 일반 원본으로 사용한다. `main`의 GitHub 자동 운영 배포는 2026-12-05 차단했다. 이 설정 변경 후 정식 Pages 별칭 `4c92e156` 및 도메인 연결이 그대로인 것을 확인하고 검증된 소스를 GitHub에 동기화했다.

```sh
python3 scripts/cloudflare-deploy.py prepare-pages --general-release-id RELEASE_ID \
  --release-dir /absolute/private/general-release
npm run cf:deploy:pages -- --preview --release-dir /absolute/private/general-release \
  --rollback-id CURRENT_PAGES_ALIAS_UUID
python3 scripts/verify-general-cutover.py --router ROUTER_PREVIEW --general NEW_FIXED_PAGES \
  --legacy https://9a7abc3b.zzang1.pages.dev --prison https://4c92e156.zzang1.pages.dev --id RELEASE_ID
```

준비 명령은 공개 Google 태그의 로컬 테스트 입력 두 개를 요구한다. 프리뷰 업로드와 고정 UUID 확인 후에는 기존 라우터 설정에서 `COURSE_GUIDE_PAGES_ORIGIN`과 `PRISON_PAGES_ORIGIN`을 보존하고, `GENERAL_RELEASE_ID`, `GENERAL_PAGES_ORIGIN`, `GENERAL_ASSET_ORIGINS`를 설정한 새 설정 커밋에서 Worker 프리뷰를 만든다. 마지막 값은 릴리스 ID에서 고정 Pages 호스트로 매핑하는 JSON 문자열이다. 두 출처에서 받는 자산의 상태, MIME, 바이트를 대조하고 로그인·결제·관리자 및 기존 탭의 네비게이션을 프리뷰에서 검증한 뒤 승격한다.

| 경로 | 격리 후보의 문서와 자산 소유권 |
|---|---|
| 일반 교육·홈페이지·일반 인증 화면 | 문서와 같은 배포 ID의 RSC는 신규 일반 원본. 새 JS·CSS는 `/__general-RELEASE_ID/_next/static/` |
| 이전 일반 JS·CSS | `/_next/static/`는 기존 고정 Pages. 다른 신규 릴리스의 prefix는 명시적으로 보존한 원본으로 연결 |
| 관리자 | 일반 관리자 HTML 및 RSC는 현재 관리자 HTML을 제공하는 수용자교육 고정 원본. 수용자교육 관리자는 기존 전용 분기 |
| 수용자교육 | 기존 고정 원본과 `/__prison-release/` |
| 체크아웃·결제 완료 | 라우터 `GENERAL_PAYMENT_PAGES = "general"`이면 신규 일반 원본, 설정이 없으면 기존 일반 고정 원본. 수용자 결제와 API Worker는 별도 대상. `verify-general-cutover.py`에는 `--payment-general`을 붙인다 |
| 발급문서 진위확인 | `GENERAL_PUBLIC_PAGES` 설정에 따름 |

Next.js 15.5.14의 클라이언트 Flight 요청은 빌드의 `deploymentId`에서 `x-deployment-id` 헤더를 설정한다. 새 라우터 후보는 빌드 경계를 넘는 Flight 요청을 문서 URL로 돌려보낸다. 긴급 롤백은 직전 활성 Worker 버전으로 복귀한다. 이미 열린 신규 탭까지 계속 지원하려면 현재 자산 원본 매핑을 유지하고 문서 포인터만 이전 버전으로 바꾼 롤백 Worker를 프리뷰에서 별도로 확인한다.

이전 고정 Pages는 삭제 대상에서 제외한다. 공개 HTML 79개에서 직접 확인한 JS·CSS 87개는 `~/.local/state/resetedu/release-evidence/legacy-general-9a7abc3b-observed`에 MIME과 SHA-256 매니페스트를 함께 보관했다. 이 보관본은 확인된 파일을 복구하는 데 사용할 수 있다. 동적 청크 전체 및 이전 dirty 소스 재현을 입증하는 전체 아카이브는 아직 확보되지 않았다.

### 기존 canonical 배포 경로

1. `git fetch origin`, `git status -sb`로 협업 상태를 확인한다. 릴리스용 격리 체크아웃을 만들고 의존성은 해당 커밋의 lockfile로 설치한다. 소스 SHA, 브랜치, 릴리스 태그, Node 버전 및 공개 빌드 설정을 기록한다.
2. 일반·수용자·결제 원본과 현재 라우터 버전을 확보한다. 공개 HTML과 RSC 요청이 어디로 가는지 확인하고, 열려 있는 이전 탭에서도 기존 정적 청크가 계속 응답해야 한다. 일반 Pages 별칭의 현재 용도를 확인하기 전에는 일반 관리자나 수용자교육 간접 의존성을 옮기지 않는다.
3. 공개 태그 테스트 파일 두 개를 로컬 경로로 지정하고 깨끗한 체크아웃에서 다음 명령을 실행한다. 브라우저 테스트의 결제 및 광고 요청은 격리된 모의 응답으로 검증한다.

   ```sh
   export RESETEDU_ADS_TEST_TAG=/absolute/private/gtag.js
   export RESETEDU_ADS_TEST_DESTINATION=/absolute/private/gtag-destination.js
   python3 scripts/cloudflare-deploy.py prepare-pages --release-dir /absolute/private/general-release
   python3 scripts/cloudflare-deploy.py audit-homepage-assets \
     --out /absolute/private/general-release/out \
     --fixed-deployment CURRENT_GENERAL_PAGES_UUID
   ```

   준비 단계에서 일반 Pages의 공용 자산 보호 검사가 브라우저 검사보다 먼저 실행된다. 실패를 진단할 때는 준비 작업 트리에 남은 `out/`에 감사 명령을 실행한다. 성공한 준비 영수증은 Node·Next.js 버전, lockfile SHA-256 및 Next.js가 해석한 공개 환경변수별 SHA-256을 포함한다. 공개 설정의 원본은 확인된 환경 관리 경로에서 재주입한다.

4. 공용 파일 보호와 후보 검증이 모두 성공한 경우에만 다음 배포 명령을 고려한다. 현재 별칭과 고정 원본이 다른 동안에는 먼저 별칭에 의존하는 관리자 HTML과 Flight의 출처를 해결하고 격리 라우터를 검증한다. 현재 2026-12-05 기준선에는 실패한 자산이 두 개이므로 이 승격 조건을 충족하지 못한다.

   ```sh
   npm run cf:deploy:pages -- --release-dir /absolute/private/general-release \
     --rollback-id CURRENT_PAGES_ALIAS_UUID
   ```

5. 고정 원본을 바꾸는 릴리스는 검증된 라우팅 Worker 소스에 새 Pages 원본을 기록하고 별도의 깨끗한 커밋으로 만든다. `npm run cf:deploy -- --config releases/home-cards/wrangler.toml --preview-alias ALIAS --release-dir DIR --rollback-id CURRENT_WORKER_VERSION_UUID`로 프리뷰 버전을 업로드한 뒤 브라우저에서 공개 경로의 동등성을 확인한다. 이 명령은 운영 트래픽을 승격하지 않는다. 승인된 버전은 새 기록 경로를 사용해 `--preview-alias` 대신 `--promote-version VERIFIED_VERSION_UUID`로 승격한다.
6. 공개 호스트에서 아래 브라우저 검사를 실행한다. 비로그인 상태의 직접 접근과 직접 참조 정적 응답을 확인하는 검사다. 로그인 상태, RSC 전환과 새로고침, 결제 경계, 광고 코드 보존은 별도로 검증한다.

   ```sh
   RESETEDU_CHROMIUM="$(command -v chromium)" node scripts/audit-live-routes.mjs
   ```

7. Pages 배포 ID, 실제로 트래픽을 받는 Worker 버전과 비율, 경로별 HTML·RSC·청크 확인 결과 및 되돌릴 버전을 `docs/production-releases.md`에 기록한다. `www.resetedu.kr`이 공개 대상이면 별도 호스트의 실제 빌드와 이동 정책도 기록한다. Claude Code와 Codex는 함께 확인할 수 있도록 릴리스 소스와 기록을 Git에 남긴다. 푸시는 기존 협업 절차를 따른다.

## 신규 일반 기준선의 라우팅 계약

일반 신규 릴리스에는 빌드별 불변 자산 경로와 전용 고정 원본을 지정한다. 일반 HTML과 일반 Flight는 같은 배포에서 제공하고, 브라우저가 참조하는 자산 경로는 그 배포의 자산에 매핑한다. 직전 출처와 공유 경로는 기존 열린 탭과 롤백에 사용할 수 있도록 유지한다. 빌드 간 경계를 넘는 Flight 요청은 해당 경로가 자기 HTML을 새로 로드하도록 검증한다. 기존 수용자교육 및 독립 결제 자산 네임스페이스는 각각의 고정 원본이 소유한다. 이 계약은 현재 라우터에 새로 반영된 상태가 아니다.

## www 리디렉션

- 대표 도메인은 `https://resetedu.kr`이다. `www.resetedu.kr`에는 별도 용도가 없다. 결제 `redirectUrl`은 `NEXT_PUBLIC_APP_ORIGIN`이고, 카카오·네이버 콜백과 PortOne 웹훅은 API Worker의 workers.dev 주소, canonical은 `metadataBase`의 apex다. API Worker의 `APP_EXTRA_ORIGINS`에 남은 www는 CORS 허용일 뿐이므로 유지한다.
- 라우터의 [`canonical-host.mjs`](../releases/home-cards/canonical-host.mjs)는 www의 GET·HEAD만 경로와 전체 쿼리(gclid, n_*, utm_*, PortOne 반환값)를 보존해 301로 보낸다. POST 등은 기존처럼 원본으로 통과시킨다. 대상 apex는 다시 리디렉션하지 않으므로 반복이 생기지 않는다.
- 경로 등록에는 zone의 **Workers Routes 편집** 권한이 필요하다. 저장된 Worker 토큰에는 이 권한이 없다(2026-12-05 API 403). 그래서 `wrangler deploy`는 새 버전을 100%로 올린 뒤 트리거 단계에서 종료 코드 1을 반환한다. 운영자가 대시보드의 Workers & Pages → `resetedu-home-card-release` → Settings → Domains & Routes에서 경로 `www.resetedu.kr/*`(zone `resetedu.kr`)를 추가하면 바로 동작한다. 또는 토큰에 해당 권한을 추가한 뒤 `register`로 다시 등록한다.
- 라우터 코드만 바꿀 때는 경로를 건드리지 않는 `--preview-alias` 업로드 후 `--promote-version` 승격을 사용한다. 이 방식은 현재 토큰으로도 종료 코드 0으로 끝난다.
- 라우터의 기존 계정 띠 CSS(`account-bar-legacy.txt`)는 데스크톱 헤더 마지막 그룹의 모든 `button`을 숨긴다. 그 그룹에 버튼을 추가할 때는 이 CSS를 주입한 상태로 검증한다.
- 등록 후 `curl -sI https://www.resetedu.kr/courses/?gclid=t`가 `301` 및 `location: https://resetedu.kr/courses/?gclid=t`인지 확인한다.

## 결제 완료와 수용자교육

- 독립 결제 완료 후보는 `docs/google-ads-isolated-release.md`의 전용 프로젝트와 불변 prefix를 사용한다. 독립 HTML·자산·전체 문서 이동, 동일 공개 오리진의 Firebase 세션 및 모의 PortOne 확인을 검증한 다음 라우터를 별도로 승격한다. 현재 공개 경로의 일반 빌드 결제 완료를 교체하는 작업은 별도 릴리스로 취급한다.
- 수용자교육은 검증된 전용 아티팩트와 `/__prison-release` 자산을 유지한다. 일반 Pages 운영 별칭을 바꾸는 방법 대신 수용자교육 전용 고정 배포와 별도 승격을 사용한다. 현재 고정 원본을 보존하고 새 대상의 신청, 관리자, 결제 진입 및 RSC 경계를 검증한다.
- 결제 API Worker 업데이트는 `wrangler.worker.toml`과 전용 release directory를 사용한다. 일반 홈페이지 릴리스에서 운영 결제 API, 인증, 데이터베이스 버전을 함께 승격하지 않는다.

## 수용자교육 관리자 전용 고정 원본 (dec06docs)

수용자교육 관리자만 새 빌드로 옮길 때는 다른 수용자교육·결제·관리자 경로를 기존 고정 원본 `4c92e156`에 둔다.

1. API Worker: `npm run cf:deploy -- --preview-alias ALIAS ...`로 업로드하고 `python3 scripts/cloudflare-deploy.py worker-versions`로 버전 ID를 확인한 뒤 공개 경로를 대조하고 `--promote-version`으로 승격한다. 구 관리자 번들과 호환되는 변경만 먼저 승격한다.
2. Pages: `prepare-pages --prison-release-id ID --release-dir DIR`로 `/__prison-release` 산출물을 만들고 `npm run cf:deploy:pages -- --preview --release-dir DIR --rollback-id CANONICAL_UUID`로 `prison-ID` 프리뷰 브랜치에 올린다. 영수증의 `preview_deployment`가 새 고정 원본이다. 운영 별칭은 바뀌지 않아야 한다.
3. 라우터: `PRISON_ADMIN_PAGES_ORIGIN`(관리자 문서만)과 `PRISON_ASSET_ORIGINS`(기존 원본 다음에 찾을 자산 원본)를 설정한 커밋을 `--preview-alias`로 올린 뒤 `--promote-version`으로 승격한다. 운영 라우터는 `workers_dev = false`라 프리뷰 별칭 URL이 없으므로 라우팅 단위 테스트, 두 원본의 자산 응답(기존 원본에서 새 청크가 404인지) 확인 후 승격하고 즉시 운영 경로를 확인한다.
4. 확인: 경로별 webpack 지문(관리자 수용자교육만 새 빌드), `/__prison-release` 기존·신규 청크 200, 관리자 RSC 307, `scripts/audit-live-routes.mjs`, 운영 번들에 대한 가짜 인증·API 기반 미리보기·발급·통합 PDF·ZIP 검사.
5. 롤백: 라우터를 이전 버전으로 `--promote-version`한 뒤 필요할 때 API Worker를 되돌린다. 구 API Worker(`c4d5914b`)는 초안 저장 시 v2 항목 키를 빼고 저장하지만, 새 API는 초안 저장과 발급 때 `officialDraftBackups`에 전체 내용을 따로 보관하고 빠진 키만 백업(없으면 과정 자동 문구)으로 채운다. 새 관리자 화면은 API가 `api.officialDrafts`를 알리지 않으면 공식 문서 초안 저장을 막는다. 발급 PDF·발급번호·진위확인 기록은 별도 레코드라 영향이 없다.

## 롤백

공개 경로에 문제가 있으면 배포 전 확보한 이전 Worker 버전을 트래픽 100%로 다시 승격한다. 일반 Pages 별칭도 바꾼 릴리스라면 기록한 이전 canonical Pages 배포 UUID로 별도로 롤백한다. 별칭과 두 고정 원본을 대조하고 공개 홈페이지·결제 완료·수용자교육·관리자 경로의 HTML 및 자산을 다시 확인한다. 이전과 새 산출물은 브라우저에 남은 참조와 롤백이 끝날 때까지 보존한다. 실제 결제 및 실계정 Google Ads 집계는 안전한 테스트와 구분해 기록한다.
