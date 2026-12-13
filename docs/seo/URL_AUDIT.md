# 공개 URL SEO 전수 점검

- 점검 시각: 2026-12-13T09:28:37.042Z
- 대상: https://resetedu.kr/sitemap.xml 의 URL 44개, 네이버 검색로봇(Yeti) User-Agent, 읽기 전용 GET/HEAD
- 생성: `node scripts/seo-live-audit.mjs https://resetedu.kr docs/seo/URL_AUDIT.md`
- 본문 글자수는 초기 HTML(자바스크립트 실행 전)에서 스크립트를 뺀 텍스트 길이다. 깨진 링크·이미지는 페이지 안의 공개 내부 링크와 이미지(결제·로그인·관리자 경로 제외)를 HEAD로 확인한 결과다.
- 발견 항목: 10건

| URL | 상태 | Title | 설명 길이 | H1 | Canonical | Robots(meta / X-Robots-Tag, 4개 UA) | robots.txt | 구조화 데이터 | 초기 본문 글자수 | 과정 링크 | 칼럼 링크 | 깨진 링크·이미지 | 비고 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| /prison-education/ | 200 | 수용자 재범방지교육·구치소 교도소 서면교육 / 리셋 재범방지교육센터 | 75 | 수용 중에도 시작하는 변화, 재범방지를 위한 전문 서면교육 | self | index 허용 | allowed | Course, BreadcrumbList | 3602 | 4 | 0 | 0 | OK |
| /verify-document/ | 200 | 발급문서 진위확인 / 리셋재범방지교육센터 | 63 | 발급문서 진위확인 | self | index 허용 | allowed | - | 763 | 4 | 0 | 0 | OK |
| / | 200 | 온라인 재범방지교육·양형자료 준비 / 리셋 재범방지교육센터 | 75 | 온라인 재범방지교육 및 양형자료 준비 | self | index 허용 | allowed | EducationalOrganization, WebSite | 10612 | 21 | 0 | 0 | OK |
| /about/ | 200 | 센터소개 / 리셋 재범방지교육센터 | 64 | 재범방지를 위한 교육부터 양형자료까지 | self | index 허용 | allowed | - | 2581 | 4 | 0 | 0 | OK |
| /courses/ | 200 | 교육과정 / 리셋 재범방지교육센터 | 61 | 나에게 맞는 재범방지교육을 선택하세요 | self | index 허용 | allowed | - | 4452 | 21 | 0 | 0 | OK |
| /reviews/ | 200 | 이용후기 / 리셋 재범방지교육센터 | 64 | 이용후기 | self | index 허용 | allowed | - | 904 | 4 | 0 | 0 | OK |
| /columns/ | 200 | 전문가 칼럼 / 리셋재범방지교육센터 | 53 | 전문가 칼럼 | self | index 허용 | allowed | - | 2575 | 4 | 10 | 0 | OK |
| /family-education/ | 200 | 가족참여형 재범방지교육 / 리셋재범방지교육센터 | 67 | 가족의 재범방지 노력도 선처 자료로 준비하세요. | self | index 허용 | allowed | - | 2878 | 4 | 0 | 0 | OK |
| /guides/reflection-letter/ | 200 | 반성문 작성방법과 참고할 내용 / 리셋 재범방지교육센터 | 73 | 반성문 작성방법과 참고할 내용 | self | index 허용 | allowed | - | 1152 | 4 | 0 | 0 | OK |
| /guides/prevention-plan/ | 200 | 재발방지계획서 작성방법과 실천항목 / 리셋 재범방지교육센터 | 57 | 재발방지계획서 작성방법과 실천항목 | self | index 허용 | allowed | - | 1141 | 4 | 0 | 0 | OK |
| /terms/ | 200 | 이용약관 / 리셋 재범방지교육센터 | 64 | 리셋 재범방지교육센터 이용약관 | self | index 허용 | allowed | - | 5792 | 4 | 0 | 0 | OK |
| /privacy-policy/ | 200 | 개인정보처리방침 / 리셋 재범방지교육센터 | 67 | 개인정보처리방침 | self | index 허용 | allowed | - | 4842 | 4 | 0 | 0 | OK |
| /refund-policy/ | 200 | 환불규정 / 리셋 재범방지교육센터 | 63 | 결제 및 환불규정 | self | index 허용 | allowed | - | 3487 | 4 | 0 | 0 | OK |
| /courses/dui-prevention/ | 200 | 음주운전 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 71 | 음주운전 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 9351 | 21 | 0 | 0 | OK |
| /courses/fraud-prevention/ | 200 | 사기 재범방지교육(사기죄)·수료증 발급 / 리셋 재범방지교육센터 | 68 | 사기 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8971 | 20 | 0 | 0 | OK |
| /courses/violence-prevention/ | 200 | 폭행·폭력범죄 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 73 | 폭력범죄 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8933 | 21 | 0 | 0 | OK |
| /courses/gambling-relapse-prevention/ | 200 | 도박 재범방지·재발방지교육 수료증 발급 / 리셋 재범방지교육센터 | 76 | 도박중독 재발방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8988 | 21 | 0 | 0 | OK |
| /courses/sexual-offense-prevention/ | 200 | 성범죄·성폭력 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 69 | 성범죄 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 9547 | 21 | 0 | 0 | OK |
| /courses/prostitution-prevention/ | 200 | 성매매 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 71 | 성매매 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8775 | 20 | 0 | 0 | OK |
| /courses/drug-addiction-relapse-prevention/ | 200 | 마약 재범방지교육·수료증·이수증 발급 / 리셋 재범방지교육센터 | 73 | 마약중독 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 9227 | 20 | 0 | 0 | OK |
| /courses/digital-crime-prevention/ | 200 | 디지털·사이버범죄 재범방지교육·수료증 / 리셋 재범방지교육센터 | 63 | 디지털범죄 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 9169 | 20 | 0 | 0 | OK |
| /courses/reckless-retaliatory-driving-prevention/ | 200 | 난폭·보복운전 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 65 | 난폭·보복운전 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 9139 | 20 | 0 | 0 | OK |
| /courses/defamation-insult-prevention/ | 200 | 명예훼손·모욕 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 67 | 악플·모욕·명예훼손 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 9190 | 20 | 0 | 0 | OK |
| /courses/unlicensed-driving-prevention/ | 200 | 무면허운전 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 68 | 무면허운전 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 9126 | 20 | 0 | 0 | OK |
| /courses/hangover-driving-prevention/ | 200 | 숙취운전 재범방지·재발방지교육 수료증 / 리셋 재범방지교육센터 | 67 | 숙취운전 재발방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8974 | 20 | 0 | 0 | OK |
| /courses/voice-phishing-prevention/ | 200 | 보이스피싱 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 73 | 보이스피싱 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 9241 | 20 | 0 | 0 | OK |
| /courses/digital-sexual-crime-prevention/ | 200 | 디지털성범죄(불법촬영) 재범방지교육·수료증 / 리셋 재범방지교육센터 | 66 | 디지털성범죄 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 9223 | 20 | 0 | 0 | OK |
| /courses/legal-compliance-awareness/ | 200 | 준법의식 교육·준법교육 수료증 발급 / 리셋 재범방지교육센터 | 73 | 준법의식 교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8438 | 20 | 0 | 0 | OK |
| /courses/obstruction-public-duty-prevention/ | 200 | 공무집행방해 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 66 | 공무집행방해 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8429 | 20 | 0 | 0 | OK |
| /courses/gambling-venue-prevention/ | 200 | 도박장개설죄 재범방지교육·수료증 발급 / 리셋 재범방지교육센터 | 67 | 도박장개설죄 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8509 | 20 | 0 | 0 | OK |
| /courses/corporate-crime-prevention/ | 200 | 기업범죄(횡령·배임) 재범방지교육·수료증 / 리셋 재범방지교육센터 | 70 | 횡령,배임,담합 등 기업범죄 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8619 | 20 | 0 | 0 | OK |
| /courses/property-crime-prevention/ | 200 | 재산범죄(절도·횡령) 재범방지교육·수료증 / 리셋 재범방지교육센터 | 66 | 재산범죄 재범방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8484 | 20 | 0 | 0 | OK |
| /courses/school-violence-prevention/ | 200 | 학교폭력 재범방지·재발방지교육 수료증 / 리셋 재범방지교육센터 | 68 | 학교폭력 재발방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8411 | 20 | 0 | 0 | OK |
| /courses/domestic-violence-prevention/ | 200 | 가정폭력 재범방지·재발방지교육 수료증 / 리셋 재범방지교육센터 | 69 | 가정폭력 재발방지교육 온라인 과정 | self | index 허용 | allowed | Course, BreadcrumbList | 8369 | 20 | 0 | 0 | OK |
| /columns/certificate-issuance-and-submission/ | 200 | 재범방지교육 수료증 발급방법·제출 전 확인사항 / 리셋재범방지교육센터 | 67 | 재범방지교육 수료증 발급방법과 제출 전에 확인할 것 | self | index 허용 | allowed | Article, BreadcrumbList | 3270 | 5 | 3 | 0 | OK |
| /columns/drug-relapse-prevention-plan/ | 200 | 마약중독 재발방지계획서 작성방법과 예시 / 리셋재범방지교육센터 | 71 | 마약중독 재발방지계획서 작성방법: 고위험 상황부터 지지체계까지 | self | index 허용 | allowed | Article, BreadcrumbList | 3666 | 5 | 3 | 0 | OK |
| /columns/family-application-for-inmates/ | 200 | 수용자 재범방지교육 가족 대리신청 방법·진행 순서 / 리셋재범방지교육센터 | 68 | 수용자 재범방지교육 가족 대리신청 방법과 진행 순서 | self | index 허용 | allowed | Article, BreadcrumbList | 2654 | 4 | 1 | 0 | OK |
| /columns/gambling-cognitive-distortions-relapse-prevention/ | 200 | 도박중독 인지왜곡 6가지와 재발방지 실천방법 / 리셋재범방지교육센터 | 69 | 도박중독의 인지왜곡 6가지와 재발방지 실천방법 | self | index 허용 | allowed | Article, BreadcrumbList | 3947 | 5 | 2 | 0 | OK |
| /columns/inmate-sentencing-materials/ | 200 | 구치소·교도소 수용자 양형자료 준비방법 / 리셋재범방지교육센터 | 69 | 구치소·교도소 수용 중 양형자료 준비방법과 가족이 도울 수 있는 일 | self | index 허용 | allowed | Article, BreadcrumbList | 3269 | 5 | 2 | 0 | OK |
| /columns/legal-compliance-education/ | 200 | 준법의식 교육이란? 교육 내용·이수방법·발급자료 / 리셋재범방지교육센터 | 55 | 준법의식 교육이란? 교육 내용과 이수방법 | self | index 허용 | allowed | Article, BreadcrumbList | 2800 | 5 | 2 | 0 | OK |
| /columns/sentencing-materials-guide/ | 200 | 형사재판 양형자료 종류와 준비 순서 총정리 / 리셋재범방지교육센터 | 69 | 형사재판 양형자료에는 어떤 것이 있을까? 종류와 준비 순서 | self | index 허용 | allowed | Article, BreadcrumbList | 3897 | 4 | 4 | 0 | OK |
| /columns/what-is-recidivism-prevention-education/ | 200 | 재범방지교육이란? 대상·이수방법·의무교육 차이 / 리셋재범방지교육센터 | 58 | 재범방지교육이란? 교육 대상과 이수방법, 법정 의무교육과의 차이 | self | index 허용 | allowed | Article, BreadcrumbList | 4215 | 5 | 3 | 0 | OK |
| /columns/dui-relapse-prevention-plan/ | 200 | 음주운전 재발방지계획서 작성 방법 및 예시 / 리셋재범방지교육센터 | 64 | 음주운전 재발방지계획서, 어떤 내용이 들어가야 할까요? | self | index 허용 | allowed | Article, BreadcrumbList | 7129 | 5 | 3 | 0 | OK |
| /columns/importance-of-recidivism-prevention-education/ | 200 | 재범방지교육, 어떤 교육을 받느냐가 중요한 이유 / 리셋재범방지교육센터 | 68 | 형사사건 재범방지교육, 어떤 교육을 받느냐가 중요한 이유 | self | index 허용 | allowed | Article, BreadcrumbList | 5186 | 4 | 0 | 0 | OK |

## 광고 파라미터가 붙은 URL의 Canonical

| 요청 URL | 상태 | Canonical | 결과 |
|---|---|---|---|
| /?utm_source=…&n_media=…&gclid=… | 200 | https://resetedu.kr/ | OK |
| /courses/dui-prevention/?utm_source=…&n_media=…&gclid=… | 200 | https://resetedu.kr/courses/dui-prevention/ | OK |
| /prison-education/?utm_source=…&n_media=…&gclid=… | 200 | https://resetedu.kr/prison-education/ | OK |
| /columns/sentencing-materials-guide/?utm_source=…&n_media=…&gclid=… | 200 | https://resetedu.kr/columns/sentencing-materials-guide/ | OK |

## http·www 주소 정규화

| 요청 URL | 상태 | Location | 결과 |
|---|---|---|---|
| http://resetedu.kr/ | 301 | https://resetedu.kr/ | OK |
| https://www.resetedu.kr/ | 200 | - | CHECK |
| http://www.resetedu.kr/ | 301 | https://www.resetedu.kr/ | CHECK |
| http://resetedu.kr/courses/ | 301 | https://resetedu.kr/courses/ | OK |
| https://www.resetedu.kr/courses/ | 200 | - | CHECK |
| http://www.resetedu.kr/courses/ | 301 | https://www.resetedu.kr/courses/ | CHECK |
| http://resetedu.kr/courses/dui-prevention/ | 301 | https://resetedu.kr/courses/dui-prevention/ | OK |
| https://www.resetedu.kr/courses/dui-prevention/ | 200 | - | CHECK |
| http://www.resetedu.kr/courses/dui-prevention/ | 301 | https://www.resetedu.kr/courses/dui-prevention/ | CHECK |
| http://resetedu.kr/columns/ | 301 | https://resetedu.kr/columns/ | OK |
| https://www.resetedu.kr/columns/ | 200 | - | CHECK |
| http://www.resetedu.kr/columns/ | 301 | https://www.resetedu.kr/columns/ | CHECK |
| http://resetedu.kr/family-education/ | 301 | https://resetedu.kr/family-education/ | OK |
| https://www.resetedu.kr/family-education/ | 200 | - | CHECK |
| http://www.resetedu.kr/family-education/ | 301 | https://www.resetedu.kr/family-education/ | CHECK |

## 비공개 페이지 색인 차단 유지

| 경로 | 상태 | robots meta | X-Robots-Tag | 결과 |
|---|---|---|---|---|
| /login/ | 200 | noindex, nofollow, nocache | - | 차단 유지 |
| /signup/ | 200 | noindex, nofollow, nocache | - | 차단 유지 |
| /dashboard/ | 200 | noindex, nofollow, nocache | - | 차단 유지 |
| /checkout/ | 200 | noindex, nofollow, nocache | noindex | 차단 유지 |
| /payment/success/ | 200 | noindex, nofollow, nocache | noindex | 차단 유지 |
| /certificate/ | 200 | noindex, nofollow, nocache | - | 차단 유지 |
| /course-room/ | 200 | noindex, nofollow, nocache | - | 차단 유지 |
| /admin/ | 200 | noindex, nofollow, nocache | noindex | 차단 유지 |
| /admin/prison-education/ | 200 | noindex, nofollow, nocache | noindex, nofollow, noarchive | 차단 유지 |
| /prison-education/checkout/ | 200 | - | noindex | 차단 유지 |

## 미리보기 배포 주소

| 주소 | 상태 | X-Robots-Tag | 결과 |
|---|---|---|---|
| https://zzang1.pages.dev/courses/ | 200 | - | Pages 기본 주소(운영 도메인 아님, 참고) |

## RSS (https://resetedu.kr/rss.xml)

| 칼럼 | 게시일 | 본문 글자수 | 소제목 수 |
|---|---|---|---|
| 재범방지교육 수료증 발급방법과 제출 전에 확인할 것 | Mon, 07 Dec 2026 15:00:00 GMT | 1890 | 5 |
| 마약중독 재발방지계획서 작성방법: 고위험 상황부터 지지체계까지 | Mon, 07 Dec 2026 15:00:00 GMT | 2252 | 6 |
| 수용자 재범방지교육 가족 대리신청 방법과 진행 순서 | Mon, 07 Dec 2026 15:00:00 GMT | 1601 | 4 |
| 도박중독의 인지왜곡 6가지와 재발방지 실천방법 | Mon, 07 Dec 2026 15:00:00 GMT | 2383 | 9 |
| 구치소·교도소 수용 중 양형자료 준비방법과 가족이 도울 수 있는 일 | Mon, 07 Dec 2026 15:00:00 GMT | 1983 | 6 |
| 준법의식 교육이란? 교육 내용과 이수방법 | Mon, 07 Dec 2026 15:00:00 GMT | 1732 | 4 |
| 형사재판 양형자료에는 어떤 것이 있을까? 종류와 준비 순서 | Mon, 07 Dec 2026 15:00:00 GMT | 2350 | 6 |
| 재범방지교육이란? 교육 대상과 이수방법, 법정 의무교육과의 차이 | Mon, 07 Dec 2026 15:00:00 GMT | 2683 | 6 |
| 음주운전 재발방지계획서, 어떤 내용이 들어가야 할까요? | Sat, 05 Dec 2026 15:00:00 GMT | 5015 | 14 |
| 형사사건 재범방지교육, 어떤 교육을 받느냐가 중요한 이유 | Tue, 01 Dec 2026 15:00:00 GMT | 4265 | 6 |

## 발견 항목

- https://www.resetedu.kr/: status 200 (expected 301 to https://resetedu.kr/)
- http://www.resetedu.kr/: status 301 -> https://www.resetedu.kr/ (expected 301 to https://resetedu.kr/)
- https://www.resetedu.kr/courses/: status 200 (expected 301 to https://resetedu.kr/courses/)
- http://www.resetedu.kr/courses/: status 301 -> https://www.resetedu.kr/courses/ (expected 301 to https://resetedu.kr/courses/)
- https://www.resetedu.kr/courses/dui-prevention/: status 200 (expected 301 to https://resetedu.kr/courses/dui-prevention/)
- http://www.resetedu.kr/courses/dui-prevention/: status 301 -> https://www.resetedu.kr/courses/dui-prevention/ (expected 301 to https://resetedu.kr/courses/dui-prevention/)
- https://www.resetedu.kr/columns/: status 200 (expected 301 to https://resetedu.kr/columns/)
- http://www.resetedu.kr/columns/: status 301 -> https://www.resetedu.kr/columns/ (expected 301 to https://resetedu.kr/columns/)
- https://www.resetedu.kr/family-education/: status 200 (expected 301 to https://resetedu.kr/family-education/)
- http://www.resetedu.kr/family-education/: status 301 -> https://www.resetedu.kr/family-education/ (expected 301 to https://resetedu.kr/family-education/)
