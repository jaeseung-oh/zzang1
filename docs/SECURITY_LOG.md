# 보안 작업 기록

보안 관련 변경, 점검, 남은 조치를 날짜순(최신이 위)으로 기록한다. 토큰 값이나 인증정보는 절대 적지 않는다.

## Cloudflare 토큰 용도 구분 (2026-12-12 기준)

값은 적지 않는다. 용도가 다른 토큰을 섞어 등록하지 않는다.

| 토큰 | 권한 | 쓰는 곳 | 저장 위치 | 바꾸는 방법 |
|---|---|---|---|---|
| Workers 배포 | Workers 스크립트 편집 | API Worker·라우터 배포 | 작업 공간 배포 자격 증명 파일의 `workers` 항목 | `python3 scripts/cloudflare-deploy.py register --only workers` |
| Pages 배포 | Pages 편집 | 홈페이지 `zzang1` 배포 | 같은 파일의 `pages` 항목 | `register --only pages` |
| Stream(영상) | Stream 편집(Media) | 운영 API Worker `reset-edu-kakao-auth`의 `/api/stream/token`(수강실·관리자 강의 영상 재생용 서명 토큰), `/api/stream/direct-upload` | Worker 시크릿 `CLOUDFLARE_STREAM_API_TOKEN`(Cloudflare에만 있음. 저장소·작업 공간에는 없음) | 대시보드 Worker → Settings → Variables and Secrets에서 값 교체(새 Worker 버전이 바로 배포됨) |

- Stream 토큰이 무효가 되면 `/api/stream/token`이 Cloudflare의 4xx를 그대로 돌려줘 수강실 영상이 재생되지 않는다. 대체 재생은 Cloudflare 5xx일 때만 동작한다.
- 2026-12-12: 사용자가 Stream 토큰("관리자토")을 Roll했다. 이 시점에 노출된 배포 토큰 2개는 아직 Roll 전이다(Workers 토큰으로 읽기 전용 조회 성공, 운영 버전 `076886bb`).
- 등록 스크립트는 배포 권한이 없는 토큰(예: Stream 토큰)을 넣으면 "배포 권한이 없습니다"로 거부하고, 저장된 토큰은 바꾸지 않는다.

## 2026-12-12 관리자 권한 강화와 토큰 노출 대응 (Claude Code)

### 배경
- 관리자 권한을 이메일 문자열만으로 판단했다. 누군가 관리자 이메일로 가입만 해도(인증 없이) 권한을 얻을 수 있는 구조였다.
- 운영 점검 중 Cloudflare 배포 토큰 2개(`workers`, `pages`)의 값이 대화 도구 출력에 노출됐다.

### 운영 반영됨
| 항목 | 내용 | 상태 |
|---|---|---|
| API Worker `076886bb` | 이메일 기반 관리자 권한은 Firebase `emailVerified === true`일 때만 인정. `users/{uid}.role` 기반 권한은 그대로. 관리자 키는 상수 시간 비교 | 2026-12-12 05:50 UTC 100% 운영. 롤백 `97add7ca` |
| 인증정보 파일 차단 Hook | AI가 어떤 방법으로도 배포 토큰 파일을 읽지 못하게 함 | 이 작업 공간에 적용됨 |

### 커밋됨, 배포 대기 (사용자 승인 필요)
| 커밋 | 내용 | 필요한 배포 |
|---|---|---|
| `69c9c3d` | Firestore 규칙 `isAdmin()`도 `email_verified` 필수 | Firestore 규칙 배포(운영 규칙과 비교 후) |
| `eaa7d69` | 관리자 화면: 계정 확인 전에는 캐시를 읽지 않음. 캐시를 확인된 관리자 UID별로 분리하고, 권한 거부·로그아웃·계정 변경 시 삭제. 화면 진입 검사도 인증된 이메일 또는 역할 기반으로 Worker와 같게 맞춤 | 홈페이지(Pages) 배포 |
| `2e79065` | 회원 전체 원장 전화번호 검색, 가입일시 표기(보안 아님, 같은 묶음으로 배포) | API Worker + 홈페이지 |

### 관리자 API 서버 측 권한 점검 결과 (2026-12-12)
`worker.js`의 `/api/admin/*` 27개 경로를 모두 확인했다. 모든 경로가 처리 시작 부분에서 서버 권한 검사를 한다.
- `requireFirebaseAdmin`(인증된 관리자 이메일 또는 역할): 회원 조회·상세·이름 수정, 원장 조회·이관, 결제 재동기화, 수강권 부여·수정, 수료증 발급·발급일 수정, 무결성 점검·복구, 데이터 상태, 상담 조회·처리, 후기 조회·처리, 칼럼 작성·수정.
- `handlePrisonAdmin`: 인증된 관리자 이메일만(역할 기반 없음).
- `/api/admin/payments`: `ADMIN_API_KEY` 상수 시간 비교.
- `/api/admin/members/sync`: 기능 비활성(항상 410).
- 관리자 권한이 필요한 기타 분기(`isWorkerAdminUser`: 관리자 문서 출력, 강의 영상 관리자 예외, 수료증 출력일 고정)도 인증된 이메일만 인정.
- 남은 구조적 한계: 클라이언트의 `isSuperAdmin`(수강실·대시보드 등 화면 표시용)은 아직 이메일만 본다. 데이터는 서버와 규칙이 막으므로 화면 표시만 영향. 별도 작업으로 정리 권장.

### 일반 고객 영향 검증 (2026-12-12)
- 코드: 바뀐 검사는 관리자 이메일 목록에 있는 계정에만 작동한다. 일반 회원은 바뀌기 전에도 후에도 관리자 판정이 거짓이라 동작이 같다. 고객 화면에서 쓰는 `isSuperAdmin`은 바꾸지 않았다.
- `npm test` 473/473 통과(Node 22.21.1).
- 운영 경로 점검 `scripts/audit-live-routes.mjs` 데스크톱·모바일 24건(홈, 강의 목록, 로그인, 회원가입, 결제, 결제 완료, 대시보드, 문서 확인, 수용자교육 신청·결제, 관리자): 전부 200, 페이지 오류 0, 계정 바 정상.
- 로그인 시작: 카카오 → `kauth.kakao.com`, 네이버(사이트와 같은 인자) → `nid.naver.com`.
- 실제 결제, 시험 응시, 수료증 발급은 운영 데이터를 만들기 때문에 실행하지 않았다. 이 기능들의 서버 코드는 이번 변경과 관계없다(`isWorkerAdminUser`의 관리자 예외만 해당).

### 관리자 로그인이 막힐 때: 롤백 전에 할 일 (순서대로)
1. 구글 계정 관리자(`cfv470@gmail.com`)는 "Google로 로그인"으로 들어간다. 구글 로그인은 Firebase가 이메일을 인증된 것으로 처리한다.
2. 이메일·비밀번호 관리자(`cfv47@naver.com`)는 로그인 화면의 비밀번호 재설정 메일을 받아 링크로 비밀번호를 다시 정한다. 메일 링크를 거치면 보통 Firebase가 그 이메일을 인증된 것으로 표시한다. 재설정 후 로그아웃했다가 다시 로그인해야 새 상태가 반영된다.
3. 그래도 막히면 Firebase 콘솔 → Firestore → `users/{관리자 UID}` 문서에 `role: "admin"`을 넣는다(운영 DB 변경이므로 사용자가 직접 하거나 승인). 서버와 Firestore 규칙은 역할 기반 관리자를 인정한다. 관리자 화면 쪽 역할 지원은 `eaa7d69` 배포 후 완전해진다. 수용자교육 관리자는 역할을 인정하지 않으므로 1·2번이 필요하다.
4. 위가 모두 안 되고 업무가 급할 때만 롤백한다(취약점이 다시 열린다는 점을 알고).

### Firestore 규칙 비교 방법
- 콘솔: Firebase 콘솔 → Firestore Database → 규칙 탭. 오른쪽 위 기록(시계 아이콘)에서 현재 게시본과 날짜를 본다. 현재 규칙 전체를 복사해 저장소의 `firestore.rules`와 비교한다(`diff` 또는 편집기 비교). 다른 부분이 `isAdmin()`의 `email_verified` 조건뿐이면 배포해도 된다. 그 밖의 차이가 있으면 누군가 콘솔에서 직접 고친 것이므로 먼저 저장소에 반영해야 한다.
- 터미널: `firebase login` 상태에서 Firebase Rules API로 현재 게시본을 내려받아 비교할 수 있다(`projects/<프로젝트>/releases/cloud.firestore` → 규칙셋 이름 → `rulesets/<이름>`). 읽기 전용이다. 사용자가 승인하면 AI가 실행한다.
- 배포 전 `firebase deploy --only firestore:rules --dry-run`으로 문법을 확인한다(커밋 `69c9c3d` 때 통과).

### Cloudflare 토큰 노출 감사 방법
- 감사 로그: Cloudflare 대시보드 → 계정 → Manage Account → Audit Logs. 기간을 토큰이 노출된 시점(2026-12-12 오전)부터 지금까지로 잡는다. 행위자가 API 토큰인 항목 중 Workers 스크립트·버전·배포, Pages 배포, 시크릿·환경 변수, 라우트·DNS, API 토큰·멤버 변경을 본다.
- 배포 기록 대조: Workers → `reset-edu-kakao-auth`와 `resetedu-home-card-release` → Deployments, Pages → `zzang1` → Deployments. 목록을 `docs/production-releases.md`와 비교한다. 2026-12-12 확인 결과(읽기 전용): API Worker 최신 버전은 `076886bb`(이번 배포)와 `97add7ca`(12-09)이고 기록과 일치. 라우터 최신 버전은 `205aaa19`(12-10)이고 기록과 일치. 모르는 버전 없음. Pages 목록은 대시보드에서 확인 필요.
- 토큰 사용 기록: 내 프로필 → API 토큰에서 각 토큰의 최근 사용 시각을 본다.
- 토큰 재발급(Roll) 후 `python3 scripts/cloudflare-deploy.py register --only workers` 또는 `--only pages`로 바꾼 토큰만 다시 등록한다(둘 다 바꿨으면 `--only` 없이). 재발급 전까지 노출된 값은 유효하다.
- 2026-12-12 등록 401 수정: 등록 스크립트가 계정 토큰 검증 주소만 써서 사용자 토큰이 401로 거부됐다. 이제 사용자 토큰 검증 주소도 시도한다. 실패해도 기존 저장 파일은 바뀌지 않는다.
