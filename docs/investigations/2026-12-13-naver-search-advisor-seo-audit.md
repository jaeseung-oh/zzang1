# 네이버 서치어드바이저 사이트 진단 전수조사·개선 (2026-12-13)

요청: 서치어드바이저 진단(색인 26, 접근 불가 1, Meta robots 제외 47, 동일 Title 13, 동일 Description 13, H1 2개 이상 3, Alt 누락 1)의 원인을 찾아 안전한 범위에서 수정하고 배포한다.
제약: 과정 상세페이지의 광고 연관지수·클릭지수 작업(커밋 `8373216`: 과정 title·description, 수료증 발급 안내 섹션, FAQ, 광고 문구)은 건드리지 않는다(사용자 지시). 이번 커밋들에서 그 파일은 하나도 바뀌지 않았다.

네이버가 진단한 개별 URL 목록은 받지 못했다. 그래서 아래 원인은 운영 사이트 실측으로 확인한 결과이고, 네이버 진단 수치와 일대일로 대응한다고 단정하지 않는다. 네이버의 진단은 과거 수집 기록이라 재수집 전까지 숫자가 그대로일 수 있다.

## 1. 조사 방법

- 운영 `https://resetedu.kr`을 Yeti User-Agent로 크롤링했다. 시작점은 sitemap 44개, 빌드 결과 HTML 93개, 옛 주소, 그리고 모든 페이지의 내부 링크다. 결제 링크 쿼리 변형까지 약 160개 URL에서 상태, 리디렉션, title, description, robots meta, X-Robots-Tag, canonical, H1, alt를 확인했다.
- PC·모바일 실제 브라우저 렌더링(`scripts/seo-render-audit.mjs`)으로 최초 HTML과 렌더링 후의 메타데이터를 비교하고, H1·alt·중복 여부를 검사했다.
- `http://`, `www.`, 대소문자, 끝 슬래시, 광고 파라미터(`n_media`, `utm_*`, `gclid`) 변형을 확인했다. 과정 페이지는 Ads-Naver와 Yeti User-Agent로 각각 요청했다.
- robots.txt는 전체 허용(`Allow: /`), sitemap 명시. Cloudflare 챌린지·WAF 차단은 관측되지 않았다(모든 공개 URL 200, 응답 20~150ms).

## 2. 수정 전 운영 상태

| 구분 | 결과 |
|---|---|
| 공개 사이트맵 URL 44개(홈, 교육과정, 21개 과정, 칼럼 10개와 목록, 가족교육, 수용자교육, 센터소개, 가이드 2, 후기, 약관·방침, 진위확인) | 모두 200, noindex 없음, canonical 자기 자신, title·description 고유, H1 1개, alt 누락 0. 렌더링 후에도 동일(PC·모바일). 최초 HTML과 렌더링 후 메타데이터 불일치 0 |
| 광고 파라미터 URL | canonical이 파라미터 없는 주소로 정상 |
| 끝 슬래시 없는 주소 | 308로 슬래시 주소 이동(정상) |
| **`https://www.resetedu.kr`** | **200으로 예전 빌드(Pages 별칭 `4c92e156`)를 그대로 제공.** 예전 title(예: "음주운전 재범방지교육 온라인 과정"), `/courses/` H1 2개, `/family-education/` canonical 없음. 운영 주소와 다른 사본 |
| **`http://resetedu.kr`** | **https로 이동하지 않고 200** (Always Use HTTPS 꺼짐) |
| 사이트맵 밖인데 색인 허용(noindex 없음)이고 사이트 기본 title·description을 쓰던 페이지 | `/education-documents/`(이동 안내), `/family-education/documents/`(회원 전용), `/print/daily-reflection/`(인쇄), `/certificate`(옛 `certificate.html` 이동 페이지, description 없음) |
| 사이트 기본 title "리셋 재범방지교육센터 \| 온라인 재범방지교육"과 기본 description을 공유하던 noindex 페이지 | 관리자 17개, `/certificate/`, `/checkout/order/`, `/course-room/`, `/dashboard/` 3개, `/docs/`, `/payment/success/`, `/prevention-documents/` 등 |
| H1 2개 | `/login/`·`/signup/`(PC·모바일 소개 문구가 둘 다 H1), `/course-application/`·`/courses/apply/`(모바일 선택 교육명과 PC 제목이 둘 다 H1) |
| Meta robots 제외 대상 | 과정 페이지의 결제 링크 `/checkout/order/?categoryId=…&productId=…` 약 70개 + 로그인·회원가입·마이페이지·강의실·결제·관리자 등. 모두 의도한 noindex |
| 접근 불가 후보 | `/prison-education/payment/success/`: 결제번호 없이 열면 라우터가 400 반환(결제 보호 목적, 의도된 동작) |
| `/counseling/` | noindex(심리상담 신청 화면). 요청 목록에 없어 유지 |

## 3. 원인별 정리와 조치

| 문제 | 원인(추정 포함) | 조치 | 파일 |
|---|---|---|---|
| 동일 Title·Description | ① www 사본이 예전 title·description을 제공한다. ② 2026-12-08 이전에는 모든 페이지 title이 같았다(`2688be7`부터 페이지별 title). 네이버 기록이 그때 수집된 것일 수 있다. ③ 보조 페이지가 사이트 기본 title·description을 공유했다 | ③ 비공개·보조 경로 14곳에 고유 title·description을 넣었다. `/courses/apply/`와 `/checkout/`도 서로 다르게 했다. ①은 운영자 대시보드 작업이 필요하다(5절). ②는 재수집으로 해소된다 | `app/{admin,certificate,checkout,course-room,dashboard,docs,payment,prevention-documents}/layout.tsx`, 신규 `app/{education-documents,family-education/documents,print,payment/success,prison-education/checkout,prison-education/payment}/layout.tsx`, `app/courses/apply/page.tsx`, `app/checkout/page.tsx` |
| 의도하지 않은 색인 허용 | 위 4개 보조 페이지에 noindex가 없었다 | noindex 추가(`public/certificate.html`은 `noindex, follow`) | 위 layout, `public/certificate.html` |
| H1 2개 이상(3개) | PC·모바일용 제목이 DOM에 함께 있어 둘 다 H1(로그인, 회원가입, 수강신청). www의 `/courses/`도 H1 2개 | 숨겨지는 쪽을 같은 class의 H2로 바꿨다(화면 변화 없음) | `app/components/auth-page.tsx`, `app/course-application/CourseApplicationPage.tsx` |
| 접근 불가 1개 | `/prison-education/payment/success/`를 결제번호 없이 요청하면 400(가장 유력). 그 밖의 공개 URL은 모두 200 | 400은 유지하고 `X-Robots-Tag: noindex, nofollow`와 `Cache-Control: no-store`를 추가했다 | `releases/home-cards/worker.js` |
| http·www 중복 주소 | Always Use HTTPS 꺼짐, www 경로가 라우터에 등록되지 않았다 | 라우터에서 `http://resetedu.kr`의 GET·HEAD를 https로 301(경로·쿼리 유지). www는 운영자 작업이 남았다. Codex 검토에서 `//외부도메인` 경로가 외부로 리디렉션될 수 있다는 결함이 나와 수정했다(`4432da1`) | `releases/home-cards/canonical-host.mjs` |
| Alt 누락 1개 | 운영 공개·비공개 페이지 전체(최초 HTML과 렌더링 후)와 소스의 `<img>`·`<Image>` 전수에서 누락을 찾지 못했다. 과거 페이지 또는 www 사본의 기록으로 추정 | 변경 없음. 재발 방지 검사 추가 | - |
| Meta robots 제외 47개 | 결제 링크 쿼리 변형과 회원·결제·관리자 페이지의 정상 noindex | 유지(색인 허용으로 바꾸지 않음) | - |

비공개 페이지의 접근 통제는 기존대로 로그인·권한 검사(Firebase 세션, API Worker)가 맡는다. noindex는 검색 노출만 막는다.

## 4. 재발 방지 자동 검사

- `npm run seo:check`(`scripts/seo-audit.mjs`): 빌드 결과의 모든 HTML을 검사한다. 사이트맵 URL은 title·description 누락·중복, canonical, noindex, H1 0개·2개 이상(오류로 격상), alt, JSON-LD, 비공개 경로 포함 여부, 추적 파라미터를 본다. 사이트맵 밖 페이지는 noindex 여부, 사이트 기본 title 사용, H1 중복, alt를 본다. `prepare-pages`가 이 검사를 빌드 직후에 실행하므로 실패하면 배포 산출물이 만들어지지 않는다.
- `npm run seo:live`: 운영 사이트맵 전 URL과 비공개 페이지 차단, 광고 파라미터 canonical, 그리고 이번에 추가한 http·www 정규화 검사.
- `npm run seo:render`(신규 `scripts/seo-render-audit.mjs`): PC·모바일 렌더링 후의 H1, alt, title·description·canonical·robots를 검사하고, 최초 HTML과 다르면 보고한다. 렌더링 기준 중복도 본다. 광고·분석 요청은 차단한다.
- `test/seo-indexing-hygiene.test.mjs`(npm test 7건), `test/canonical-host-redirect.test.mjs`(http·외부 호스트 리디렉션 2건 추가).

## 5. 배포와 운영 검증 (2026-12-13 09:27 UTC)

- 일반 dec13seo: Pages `0af55ae0`, 라우터 `faef5e51` 100%. 되돌리기는 라우터 `--promote-version 4d98aa72-380c-4c19-8db5-9b81370aa621`.
- 수정 후 운영 결과:
  - `seo:live`: 공개 44개 0건, http 301 정상. 남은 10건은 모두 www(운영자 작업 필요)
  - `seo:render`: 공개 44개×PC·모바일 0건. 로그인·회원가입·수강신청은 렌더링 후 H1 1개(남은 표시는 의도한 noindex)
  - 사이트맵 밖 보조 페이지: noindex와 고유 title 확인
  - 경로 점검: 24/24 정상
  - Ads 전환 라벨: 새 번들에 있음
  - 과정 페이지: Ads-Naver·Yeti 200, 수료증 안내 섹션 유지
- 반영되지 않는 부분: `/checkout/`, `/payment/success/`, 수용자교육 결제·관리자 화면은 별도 고정 빌드에서 나가므로 새 title이 아직 적용되지 않았다. 모두 noindex이고, 소스는 다음 해당 빌드 때 반영된다.

| 지표 | 수정 전(운영 실측) | 수정 후(운영 실측) |
|---|---|---|
| 공개 페이지 접근 오류 | 0 | 0 |
| 의도하지 않은 색인 허용 보조 페이지 | 4 | 0 |
| 사이트 기본 title을 쓰는 페이지(일반 빌드) | 약 30 | 0(고정 빌드 경로 제외) |
| 공개 페이지 중복 title·description | 0(apex 기준), www 사본 중복 있음 | 0(apex). www는 운영자 작업 후 0 |
| H1 2개 이상 | 4(로그인·회원가입·수강신청 2) + www `/courses/` | 0(apex) |
| alt 누락 | 0 | 0 |
| http 중복 주소 | 200 | 301 |
| 21개 과정 접근률 | 100% | 100% |
| 색인 대상 URL의 사이트맵 반영 | 44/44 | 44/44 |

## 6. 사용자가 직접 할 일

1. **Cloudflare 대시보드**: Workers → `resetedu-home-card-release` → Settings → Domains & Routes에서 경로 `www.resetedu.kr/*`를 추가한다(배포 토큰에 경로 편집 권한이 없음). 추가하면 라우터의 기존 코드가 www를 운영 주소로 301 이동시킨다. 절차는 `docs/release-runbook.md`의 "www 리디렉션"에 있다.
2. (선택) Cloudflare SSL/TLS → Edge Certificates에서 Always Use HTTPS를 켠다. 라우터가 이미 http를 301로 처리하므로 필수는 아니다.
3. **네이버 서치어드바이저**:
   - 요청 → 사이트맵 제출에서 `https://resetedu.kr/sitemap.xml`을 다시 제출한다.
   - 웹 페이지 수집 요청: 홈, `/courses/`, 21개 과정, `/columns/`와 칼럼 10개, `/family-education/`, `/prison-education/`, `/about/`(목록은 `docs/seo/CRAWL_REQUEST_URLS.md`).
   - 사이트 진단의 각 항목에서 URL 목록을 내려받아 전달해 주면 이 보고서의 추정과 대조할 수 있다.
4. 재수집·진단 반영에는 보통 수일~수주가 걸린다. 반영 전까지 서치어드바이저 숫자가 남아 있어도 운영 오류가 남았다는 뜻은 아니다. 1~2주 뒤 다시 확인한다.

## 7. 후속 확인 (2026-12-13 10:0x UTC)

- `www.resetedu.kr`의 모든 경로가 `https://resetedu.kr`로 301 이동한다(Worker 경로 등록됨). `seo:live` 44개 URL과 http·www 검사 0건. 6절 1번 작업은 완료됐다.
