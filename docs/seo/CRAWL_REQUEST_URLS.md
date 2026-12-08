# 네이버·구글 수집 요청용 URL 목록

운영 사이트 `https://resetedu.kr/sitemap.xml`에 실제로 있는 URL 44개만 정리했다(2026-12-08 확인, 모두 HTTP 200). 각 블록을 그대로 복사해 쓰면 된다.

## 먼저 할 일: 사이트맵·RSS 제출

- 네이버 서치어드바이저 → 요청 → 사이트맵 제출: `https://resetedu.kr/sitemap.xml`
- 네이버 서치어드바이저 → 요청 → RSS 제출: `https://resetedu.kr/rss.xml`
- 구글 서치 콘솔 → Sitemaps: `https://resetedu.kr/sitemap.xml`

사이트맵을 제출하면 아래 URL은 순차적으로 수집된다. 개별 수집 요청(네이버 "웹 페이지 수집", 구글 "URL 검사 → 색인 생성 요청")은 하루 한도가 있으니 1순위부터 요청한다.

## 1순위: 핵심 페이지 (5개)

```
https://resetedu.kr/
https://resetedu.kr/courses/
https://resetedu.kr/prison-education/
https://resetedu.kr/about/
https://resetedu.kr/columns/
```

## 2순위: 공개 전문가 칼럼 (10개, 최신순)

```
https://resetedu.kr/columns/certificate-issuance-and-submission/
https://resetedu.kr/columns/family-application-for-inmates/
https://resetedu.kr/columns/legal-compliance-education/
https://resetedu.kr/columns/drug-relapse-prevention-plan/
https://resetedu.kr/columns/gambling-cognitive-distortions-relapse-prevention/
https://resetedu.kr/columns/inmate-sentencing-materials/
https://resetedu.kr/columns/sentencing-materials-guide/
https://resetedu.kr/columns/what-is-recidivism-prevention-education/
https://resetedu.kr/columns/dui-relapse-prevention-plan/
https://resetedu.kr/columns/importance-of-recidivism-prevention-education/
```

## 3순위: 사건유형별 교육과정 (21개)

```
https://resetedu.kr/courses/dui-prevention/
https://resetedu.kr/courses/fraud-prevention/
https://resetedu.kr/courses/violence-prevention/
https://resetedu.kr/courses/gambling-relapse-prevention/
https://resetedu.kr/courses/sexual-offense-prevention/
https://resetedu.kr/courses/prostitution-prevention/
https://resetedu.kr/courses/drug-addiction-relapse-prevention/
https://resetedu.kr/courses/digital-crime-prevention/
https://resetedu.kr/courses/reckless-retaliatory-driving-prevention/
https://resetedu.kr/courses/defamation-insult-prevention/
https://resetedu.kr/courses/unlicensed-driving-prevention/
https://resetedu.kr/courses/hangover-driving-prevention/
https://resetedu.kr/courses/voice-phishing-prevention/
https://resetedu.kr/courses/digital-sexual-crime-prevention/
https://resetedu.kr/courses/legal-compliance-awareness/
https://resetedu.kr/courses/obstruction-public-duty-prevention/
https://resetedu.kr/courses/gambling-venue-prevention/
https://resetedu.kr/courses/corporate-crime-prevention/
https://resetedu.kr/courses/property-crime-prevention/
https://resetedu.kr/courses/school-violence-prevention/
https://resetedu.kr/courses/domestic-violence-prevention/
```

## 기타 공개 페이지 (8개)

```
https://resetedu.kr/verify-document/
https://resetedu.kr/reviews/
https://resetedu.kr/family-education/
https://resetedu.kr/guides/reflection-letter/
https://resetedu.kr/guides/prevention-plan/
https://resetedu.kr/terms/
https://resetedu.kr/privacy-policy/
https://resetedu.kr/refund-policy/
```

## 수집 요청하지 않는 주소

로그인·회원가입·대시보드·결제·결제완료·수강실·수료증·관리자 페이지는 사이트맵에 없고 페이지에 `noindex, nofollow` 메타 태그가 있어 검색 결과에 나오지 않는다(2026-12-08 운영 확인). 수집 요청하지 않는다. `robots.txt`는 전체 허용이며, 이 페이지들을 robots.txt로 막지 않는 것은 검색로봇이 noindex를 읽을 수 있게 하기 위해서다.
