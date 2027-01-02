# SEO 운영 및 유지관리 가이드

Codex와 Claude Code가 번갈아 작업해도 같은 SEO 정책을 유지하기 위한 문서다. 2026-12-08 Claude Code가 작성했다.

## 1. 원칙

- 화면에 보이는 사실만 메타데이터와 구조화 데이터에 넣는다. 숨김 텍스트, 사용자와 검색로봇에 다른 내용 제공, 키워드 반복, meta keywords 금지.
- 사이트에 없는 기능이나 자료를 쓰지 않는다. 아래 "사실 확인 목록"에 없는 표현은 사용자 확인 후 추가한다.
- 처벌 감경, 기소유예, 집행유예 등 결과를 보장하는 표현 금지. 법률 자문·의료 치료를 대체한다는 표현 금지.
- 광고 랜딩 URL, 광고 전환 코드(`trackGoogleAdsPurchaseConversionOnce`, 네이버 전환, transaction_id 중복 방지)는 SEO 작업에서 건드리지 않는다.
- 변경하지 않은 페이지의 `updatedAt`/lastmod를 올리지 않는다. 내용을 실제로 고쳤을 때만 올린다.
- 같은 검색 의도는 한 페이지가 맡는다(키워드 매핑: [KEYWORD_MAP.md](KEYWORD_MAP.md)).

## 2. 사실 확인 목록 (2026-12-08 소스 및 사용자 확인 기준)

| 항목 | 상태 | 근거 |
|---|---|---|
| 심리상담사 1급 자격 보유 운영진 | 사실(사용자 확인 2026-12-08) | `app/about/page.tsx`. 발급기관·등록번호는 표시하지 않는다. 국가자격·국가공인·의료 면허로 오인될 표현 금지 |
| 사건유형별 온라인 과정 21개 | 사실 | `lib/course/platform-courses.ts` |
| 기본 수료과정: 수료증·재발방지계획서·실천계획서·서약서 | 사실 | `lib/course/application-products.ts` |
| 심화이수과정: 인지행동기반(CBT) 교육·이수증, 준법의식 교육·수료증, 반성문 자기점검·작성 참고자료, 교육소감문, 교육이수 상세내역서 | 사실 | 같은 파일 `advancedMaterialIncludes` |
| 심리상담 종합과정: 서면 또는 유선 심리상담, 심리상담 의견서, 기관 탄원서, 실천·성찰 일일기록지 | 사실 | `COUNSELING_PRODUCT_INCLUDES` |
| 가족참여 과정 | 사실 | `/family-education/`, `family-counseling` 상품 |
| 수용자 서면교육(교재·워크북), 기관종합의견서(심화솔루션과정) | 사실 | `prisonEducationProducts` |
| 수료증 발급번호와 서류 진위확인 | 사실 | `/verify-document/` |
| 시험 응시·시험평가·시험평가결과서 | **없음** (사용자 확인). 2026-12-08 기존 문구 2곳에서 삭제 |
| 충동조절교육(별도 과정) | **없음** (사용자 확인). 칼럼 문구에서 삭제. 일부 과정의 학습 항목 안에 '충동' 관련 내용이 있는 것은 실제 교재 내용이므로 유지 |
| 종합평가서 | 없음. 수용자 '기관종합의견서'만 있음 |
| 이수증 | 심화이수과정의 '인지행동기반 재발방지교육 이수증'(실제 발급 명칭, `app/certificate/page.tsx`). 기본 수료과정은 수료증이 이수 사실을 증명. '교육이수 상세내역서'는 심화·상담 종합과정(수료조건·강의 수·장별 학습내용 기재, 교육시간은 기재 안 함) |
| QR코드 | **없음**. 진위확인은 발급번호 입력(`/verify-document/`) |
| 수료증·이수증 공개 안내 | `/education-certificates/`(2026-12-15). 과정별 재발방지 내용·이수 증빙은 과정 페이지 `#course-relapse-prevention`, `#course-completion-proof` |
| 수용자 교육 자체 개발 교재 | 사실(사용자 확인 2026-12-08). 수용자 서면교육 전문교재·워크북에 한해 사용 |
| 아동학대, 마약 판매·유통 전용 과정 | 없음. 과정을 만들지 않았다 |
| 12단계 회복 프로그램, 심리상담소견서, 인지행동개선훈련 | 센터가 제공하지 않음. 칼럼 주제로 쓸 때는 일반 정보로만 다룬다 |
| 유튜브 영상 | 없음. VideoObject 미적용 |
| 실제 칼럼 작성자·검수자 개인 | 미확인. 기관 명의(`리셋재범방지교육센터`)로 표시 |
| "국내 최대 규모" | 사용 금지(사용자 결정 2026-12-08, 객관적 근거 없음). 메인 문구를 "21개 사건유형별로 체계적인 전문 재범방지교육 강의를 갖추고 있습니다"로 교체 |

## 3. 구성 요소와 파일

| 기능 | 파일 | 자동 여부 |
|---|---|---|
| 사이트맵 | `app/sitemap.ts` | 과정 목록·공개 칼럼 자동 포함. 칼럼 lastmod는 `updatedAt` |
| RSS | `app/rss.xml/route.ts` | 공개 칼럼 자동 포함 |
| robots | `app/robots.ts` | 전체 허용 + 사이트맵. 비공개 화면은 각 `layout.tsx`의 `robots: noindex`와 인증으로 보호 |
| 파비콘 | `app/icon.png`, `app/apple-icon.png`, `public/favicon.ico` | 로고 원본 `public/images/리셋에듀센터 로고만1.png`에서 생성 |
| 사이트 소유확인 | `app/layout.tsx`의 `naver-site-verification` | 유지 필수 |
| 메인 제목·설명, Organization·WebSite JSON-LD | `app/page.tsx` | 수동 |
| 과정별 제목·설명 | `lib/seo/course-seo.ts` | 과정마다 수동 1항목. 누락 시 테스트 실패 |
| 과정 Course·BreadcrumbList JSON-LD, 관련 칼럼 | `app/courses/[slug]/page.tsx`, `app/components/course-detail-redesign.tsx` | 자동(칼럼의 `relatedCourses`에서 역링크) |
| 칼럼 Article·BreadcrumbList JSON-LD, 관련 과정·칼럼, 참고자료 | `app/columns/[slug]/page.tsx` | 자동 |
| 칼럼 본문 | `lib/columns/*.ts` 또는 관리자 칼럼 저장소(`/api/columns`, 같은 slug면 저장소 우선) | |
| 유입 분류 | `lib/marketing/attribution-model.js` | 네이버·구글 자연검색, 네이버 블로그, 직접, 미확인 구분. 관리자 결제 귀속 원장에서 확인 |

## 4. 교육과정을 추가할 때

1. `lib/course/platform-courses.ts`에 과정을 추가한다(기존 절차).
2. `lib/seo/course-seo.ts`에 같은 slug로 `title`(60자 이내, `| 리셋 재범방지교육센터`로 끝남)과 `description`(60~160자)을 추가한다. 그 과정의 실제 학습 항목과 사건 유형을 쓴다. 다른 과정 문장을 복사해 범죄명만 바꾸지 않는다.
3. 사이트맵·Course JSON-LD·Breadcrumb·canonical은 자동이다.
4. `npm test`(`test/seo-content-integrity.test.mjs`가 누락·중복을 잡는다).

## 5. 전문가 칼럼을 추가할 때

1. `lib/columns/library.ts`에 객체를 추가하고 `lib/columns/catalog.ts`의 `builtInColumns`에 넣는다. 형식은 기존 칼럼과 같다. 공개 전에는 `status: "draft"`.
2. 필수: `slug`(영문 소문자·하이픈), `seoTitle`, `description`, `summary`, `cover`(public에 실제 파일), `coverAlt`, `publishedAt`, `updatedAt`, `relatedCourses`(실제 과정 slug), `references`(직접 열어 확인한 https 출처), 본문 끝 면책 문구.
3. 검색 의도의 핵심 답을 본문 앞부분에 둔다. 다른 칼럼·과정과 같은 의도를 겨냥하지 않는지 KEYWORD_MAP에서 확인한다.
4. 사이트맵·RSS·과정 페이지의 관련 칼럼은 자동 반영된다. 관리자 저장소에서 발행하면 저장소의 배포 훅으로 재빌드된다.
5. 초안 목록: [column-drafts.md](column-drafts.md). 네이버 블로그용 재구성: [naver-blog-drafts.md](naver-blog-drafts.md).

## 6. 검사 명령

| 명령 | 내용 |
|---|---|
| `npm test` | 정적 테스트 전체. SEO 관련: `seo-regression`, `seo-content-integrity`, `expert-column-*` |
| `npm run build && npm run seo:check` | `out/` 기준: 사이트맵 URL별 페이지 존재, title·description·canonical·noindex·H1·JSON-LD 문법·img alt, 중복 title·description, robots·RSS·파비콘 |
| `curl -A "Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)" -I https://resetedu.kr/` | 검색로봇 응답 확인(배포 후) |

## 7. 배포 전후 검증

배포는 [release-runbook.md](../release-runbook.md)를 따른다. SEO 변경 후 추가로 확인한다.

- 운영 `robots.txt`, `sitemap.xml`(Content-Type `application/xml`), `rss.xml`(`application/rss+xml`) HTTP 200
- 사이트맵의 모든 URL HTTP 200, 리다이렉트 없음, canonical 자기참조
- `/favicon.ico`, `/icon.png` HTTP 200
- 메인 `naver-site-verification` 메타 유지, Google Ads 태그(`AW-18408125908`)와 전환 라벨 유지
- 구조화 데이터: Google 리치 결과 테스트(https://search.google.com/test/rich-results)와 Schema Markup Validator(https://validator.schema.org/)에 운영 URL 입력

## 8. 검색엔진 도구에서 사람이 할 일 (계정 접근 필요)

네이버 서치어드바이저(https://searchadvisor.naver.com/)
- 사이트 관리 → 요청 → 사이트맵 제출: `https://resetedu.kr/sitemap.xml`, RSS 제출: `https://resetedu.kr/rss.xml`
- 웹 페이지 수집 요청: 신규 칼럼 5개 URL과 메인
- 검증 → 웹 페이지 최적화로 메인·과정 페이지 점검, 수집 현황에서 오류 확인

Google Search Console(https://search.google.com/search-console/)
- 도메인 속성 소유확인이 없으면 DNS TXT로 추가(Cloudflare DNS). HTML 태그 방식이면 값을 받아 `app/layout.tsx`의 `metadata.verification.google`에 넣는다
- Sitemaps에 `sitemap.xml` 제출, URL 검사로 신규 칼럼 색인 요청
- 실적 보고서의 검색어·평균 순위는 이 도구에서만 확인한다. 추정치를 만들지 않는다

## 9. 금지 목록

검색어 반복 삽입, 숨김 텍스트, 클로킹, 자동 트래픽·클릭, 허위 후기, 무의미한 대량 페이지, 범죄명만 바꾼 칼럼 대량 발행, 백링크 구매, meta keywords, 허위 수정일, 경쟁기관 콘텐츠 복제, 허위 전문가·자격, 의미 없는 지역별 페이지.

## 9. SEO 경고 처리 기록 (2026-12-08, dec08seo2)

`npm run seo:check` 경고 6건과 운영 전수 점검(`scripts/seo-live-audit.mjs`)에서 새로 찾은 항목. 검사 기준은 바꾸지 않았다.

| # | 대상 URL | 원인(파일) | 검색엔진 영향 | 조치 |
|---|---|---|---|---|
| 1 | /terms/ | 설명 19자 "이용약관 안내" (`app/terms/page.tsx`) | 검색 결과 요약이 비어 보이거나 본문 일부로 대체됨 | 실제 약관 항목으로 80자 내외 설명 작성 |
| 2 | /privacy-policy/ | 설명 23자 (`app/privacy-policy/page.tsx`) | 같음 | 수집 항목·보유 기간·제3자 제공 등 실제 목차로 작성 |
| 3 | /refund-policy/ | 설명 24자 (`app/refund-policy/page.tsx`) | 같음 | 과정·상담·수용자 교육 환불 기준 안내로 작성 |
| 4 | /reviews/ | 설명 40자 (`app/reviews/page.tsx`) | 같음 | 이용 사실 확인 후기라는 점을 살려 작성 |
| 5 | /verify-document/ | 설명 33자 (`app/verify-document/page.tsx`) | 같음 | 수료증·상세내역서 발급번호 확인으로 작성. **운영 반영은 수용자 릴리스 때**(아래 참고) |
| 6 | /courses/ | H1 2개: 모바일 목록 `mobile-courses-purchase.tsx`와 데스크톱 `desktop-course-finder.tsx` | 첫 화면에서 모바일 목록은 CSS로 숨겨지고 과정 찾기 화면의 H1이 보인다. 숨은 H1이 주제 신호를 흐림 | 숨은 모바일 목록 제목을 h2로 변경. 과정 선택 후 화면의 h1(선택 과정명)은 그대로 |
| 7 | /courses/ | **운영 응답에 `X-Robots-Tag: noindex`**. 고정 Pages 미리보기 주소가 붙이는 헤더를 라우터가 일반 페이지에서는 지우지만, 홈·과정 목록 분기(`releases/home-cards/worker.js`)에서는 지우지 않았음 | 교육과정 목록이 검색 색인에서 제외될 수 있었던 실제 결함 | `withoutPreviewNoindex`(`general-release.mjs`)로 두 분기 모두 처리, 테스트 추가 |
| 8 | / | 배경 저울 이미지 404: `.gitignore`의 `resetedu-*.png`로 원본이 커밋되지 않음 | 깨진 이미지 요청 | `public/images/home/justice-scales-hero.webp`(60KB, 원본 1.47MB)로 커밋. `.gitignore` 규칙은 유지 |
| 9 | /verify-document/ | canonical 없음. 결제 화면과 같은 이전 일반 빌드(`COURSE_GUIDE_PAGES_ORIGIN` 9a7abc3b)가 제공 | 중복 URL 판단을 검색엔진에 맡김 | 라우터 `GENERAL_PUBLIC_PAGES`로 현재 일반 빌드에서 제공(2026-12-08 dec08verify). 조회 코드와 조회 API가 두 빌드에서 같음을 확인 |

### 수용자 공개 페이지(/prison-education/)는 아직 고정 빌드

`/prison-education/`, `/prison-education/checkout/`, `/prison-education/payment/success/`는 수용자 고정 빌드(`PRISON_PAGES_ORIGIN` 4c92e156)에서 제공된다. 이 페이지의 SEO 개선(제목 "수용자 재범방지교육 | 교도소·구치소 서면교육", 대리신청 설명, Course·BreadcrumbList, 자체 개발 교재 문구, 칼럼 링크)은 소스에만 있다.

일반 빌드에서 제공하면 안 된다. 신청 버튼 주소가 `NEXT_PUBLIC_PRISON_API_BASE_URL`에 따라 정해지는데(`app/components/prison-education-redesign.tsx` `checkoutHref`), 일반 빌드에는 이 값이 없어 수용자 전용 신청(`/prison-education/checkout/`) 대신 일반 결제(`/checkout/order/`)로 연결된다. 2026-12-08 10:00:39–10:02:25 UTC 라우터 `f32ff363`이 이렇게 운영됐다가 `50933182`로 복구됐다(약 2분). 라우터 코드의 허용 목록은 이제 `/verify-document/`만 허용하고 테스트가 이를 고정한다.

반영하려면: 고정 빌드 4c92e156과 같은 `NEXT_PUBLIC_PRISON_API_BASE_URL`(공개 번들 기준 API 호스트는 `reset-edu-kakao-auth` workers.dev)로 수용자 전용 빌드를 만들고, `/prison-education/`만 새 원본으로 보내는 라우터 설정과 수용자 자산 원본 추가, 신청 버튼 주소·수용자 결제 진입 검증을 거친다. 빌드 설정값은 운영자 확인 후 넣는다.

## 10. FAQ 운영 (2026-12-08)

- 내용은 `lib/faq/faq-content.ts` 한 곳에만 둔다. 메인(`homeFaqs` 18개, 처음 10개 표시 후 '질문 더 보기'), 교육과정별(`courseFaqs`, 과정 slug마다 5~8개), 과정 공통(`commonCourseFaqs`, 2026-12-08 이전 과정 페이지 FAQ와 일일기록지 FAQ 보존), 가족교육(`familyFaqs`), 수용자교육(`prisonFaqs`).
- 화면은 `app/components/faq-accordion.tsx`의 `<details>`/`<summary>`로 그린다. 질문과 답변이 모두 초기 HTML에 있고 자바스크립트 없이 열린다. 클릭할 때 답변을 만드는 방식(예: 이전 PC 메인의 `open ? <p> : null`)을 다시 쓰지 않는다. '더 보기' 영역도 `<details>`라 HTML에 있다.
- 가격은 `APPLICATION_PRICES`·`FAMILY_EDUCATION_PRICES`에서 가져온다. 답변에 금액을 직접 쓰지 않는다(테스트가 막는다).
- 교육과정별 문답은 그 과정의 실제 장별 내용(`lib/course/completion-detail-content.ts`)과 사건유형(`lib/course/public-course-guide.ts`)으로 쓴다. 범죄명만 바꾼 문답 금지. 새 과정을 추가하면 `courseFaqs`에 같은 slug로 5~8개를 추가해야 테스트가 통과한다.
- 법원·검찰·보호관찰소가 명령·지정한 교육(수강명령, 이수명령, 존스쿨, 상담위탁, 학교폭력 특별교육)은 이 교육으로 대신할 수 없다고 쓴다. 결과 보장, 치료 대체, 시험평가·종합평가서 표현 금지.
- FAQPage 구조화 데이터는 넣지 않는다. 구글 FAQ 리치 결과는 2026-05-07부터 표시되지 않는다(업계 보도 기준, Google 문서 원문은 다음 작업 때 확인). 검색에는 실제 문답 HTML과 내부 링크가 중요하다.
- 검사: `npm test`(`test/faq-content.test.mjs`: 개수, 중복 질문·답변, 금지 표현, 링크가 실제 공개 페이지인지, 하드코딩 가격, 기존 FAQ 보존, `<details>` 렌더링). 전체 문답 검토본: `node scripts/faq-report.mjs` → [FAQ_CONTENT.md](FAQ_CONTENT.md).
- 메인은 모바일(`md:hidden`)과 PC(`hidden md:block`) 화면을 따로 그리는 구조라 FAQ가 HTML에 두 번 있다(같은 데이터). 하나로 합치려면 메인 PC 운영기관·FAQ 2단 배치를 바꿔야 해서 이번에는 하지 않았다.

## 11. 네이버 공식 가이드 대조 (2027-01-02, searchadvisor.naver.com/guide 원문)

| 공식 항목 | 우리 사이트 |
|---|---|
| og:image는 문서마다 고유한 이미지. 사이트 전체에 반복되는 로고는 쓰지 않을 수 있음(markup-content) | 과정 21개와 안내 6개는 전용 카드(`scripts/build-share-cards.mjs`), 칼럼은 자기 표지, 메인과 나머지는 로고 |
| 같은 rel의 파비콘 태그는 1개만(markup-favicon) | `icon` 1개, `apple-touch-icon` 1개. `/favicon.ico`는 기본 주소로 제공. `metadata.icons`를 추가하지 않는다 |
| 이동 경로 이름에 "홈" 같은 일반 단어 금지(structured-data-breadcrumb) | 첫 항목은 기관명 |
| 목록은 ItemList, 항목마다 다른 이미지(structured-data-carousel) | `/courses/`에 21개 |
| 제목을 노출 목적으로 자주 바꾸면 불이익(markup-content) | 과정 title·description은 그대로 둔다 |
| 연관 채널 sameAs(structured-data-channel) | 메인 JSON-LD에 네이버 블로그 `https://blog.naver.com/resetedu-`(끝의 `-` 포함, 사용자 확인 2027-01-02) |

새 과정을 추가하면 `scripts/build-share-cards.mjs`의 `cards`에 한 줄을 넣고 실행한다(`test/share-image.test.mjs`가 누락을 잡는다).
