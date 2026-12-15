# SEO 키워드 매핑

2026-12-08 Claude Code 작성. 후보 202개.

## 2026-12-15 추가

○○재범방지교육·재발방지교육·수료증·이수증 키워드 704개의 랜딩 매핑과 변경 전 네이버 지수는 [keyword-intent-db-2026-12-15.csv](keyword-intent-db-2026-12-15.csv)(생성기 `scripts/seo/build-keyword-intent-db.mjs`)가 맡는다. 사건유형 있는 키워드는 과정 페이지(재발방지는 `#course-relapse-prevention`, 이수증은 `#course-completion-proof` 섹션이 근거), 사건유형 없는 수료증·이수증 키워드는 `/education-certificates/`.

## 데이터 한계

- 네이버 검색광고 키워드 도구, 네이버 서치어드바이저, Google Search Console, 광고 계정의 키워드별 결제 데이터에 접근하지 못했다. **검색량·클릭·전환율은 넣지 않았다.**
- 후보는 사이트에 실제로 있는 과정·자료 이름, 기존 광고 랜딩 의도, 사용자가 제시한 세부 키워드를 바탕으로 정리했다.
- 우선순위(상·중·하)는 결제 가능성이 높은 '사건유형 + 양형자료/교육/수료증' 조합과 정보 칼럼 유입 가능성을 기준으로 한 **판단**이며 측정값이 아니다. 서치 콘솔과 광고 전환 데이터가 생기면 이 표를 갱신한다.

## 카니발라이제이션 방지 규칙

| 의도 | 담당 페이지 | 다른 페이지는 |
|---|---|---|
| 사건유형별 교육 신청(즉시 신청) | `/courses/<slug>/` | 칼럼은 해당 과정으로 링크만 한다 |
| 재범방지교육 일반 정보 | 칼럼 `what-is-recidivism-prevention-education` | 메인은 기관 소개·신청 의도 |
| 양형자료 종류·순서 | 칼럼 `sentencing-materials-guide` | 과정 상세는 그 과정의 발급자료만 |
| 재발방지계획서 일반 작성법 | `/guides/prevention-plan/` | 사건별 계획서 칼럼(음주·마약 등)은 사건 특유 위험요인 중심 |
| 반성문 작성법 | `/guides/reflection-letter/` | 칼럼 #6은 차이점 중심으로만 |
| 수용자 교육 신청 | `/prison-education/` | 수용자 칼럼은 준비 방법·가족 역할 정보 |

## 검색 의도 분류

즉시 신청 · 기관 탐색·비교 · 양형자료 준비 · 작성 방법(반성문·계획서) · 정보 탐색(사건 이후 대응) · 심리상담 · 가족 참여(대리신청) · 수용자 서면교육 · 발급자료 확인·진위확인

## 매핑표

| # | 키워드 | 검색 의도 | 목표 페이지 | 관련 칼럼 | 콘텐츠 보완(그룹 첫 행) | 우선순위 |
|---|---|---|---|---|---|---|
| 1 | 재범방지교육 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` | 메인 제목·설명 개선 완료. 후기·가격은 기존 화면 유지 | 상 |
| 2 | 재범예방교육 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 3 | 온라인 재범방지교육 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 4 | 재범방지교육센터 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 5 | 재범방지교육기관 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 6 | 재범방지교육 추천 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 7 | 재범방지교육 사이트 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 8 | 재범방지교육 비용 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 9 | 재범방지교육 가격 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 10 | 리셋재범방지교육센터 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 11 | 리셋에듀 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 12 | 재범방지교육 후기 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 13 | 재범방지교육 온라인 수강 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 14 | 재범방지교육 기관 비교 | 기관 탐색·비교 | `/` | `what-is-recidivism-prevention-education` |  | 상 |
| 15 | 재범방지교육이란 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - | 신규 칼럼 공개 | 상 |
| 16 | 재범방지교육 대상 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - |  | 상 |
| 17 | 재범방지교육 이수방법 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - |  | 상 |
| 18 | 재범방지교육 의무 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - |  | 상 |
| 19 | 재범방지교육 수강명령 차이 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - |  | 상 |
| 20 | 수강명령 이수명령 차이 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - |  | 상 |
| 21 | 재범방지교육 언제 받아야 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - |  | 상 |
| 22 | 경찰조사 전 재범방지교육 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - |  | 상 |
| 23 | 재범방지교육 효과 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - |  | 상 |
| 24 | 재범방지교육 꼭 받아야 하나요 | 정보 탐색 | `/columns/what-is-recidivism-prevention-education/` | - |  | 상 |
| 25 | 양형자료 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - | 신규 칼럼 공개. 과정 상세와 의도 분리(정보 vs 신청) | 상 |
| 26 | 양형자료 종류 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 27 | 양형자료 준비 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 28 | 양형자료 준비 순서 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 29 | 형사재판 양형자료 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 30 | 양형자료 제출 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 31 | 양형자료 교육 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 32 | 법원 제출용 교육자료 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 33 | 검찰 제출용 교육 수료증 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 34 | 형사재판 재범방지교육 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 35 | 양형자료 체크리스트 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 36 | 양형자료 탄원서 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 37 | 처벌불원서 양형자료 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 38 | 형사공탁 양형 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 39 | 진지한 반성 양형 | 양형자료 준비 | `/columns/sentencing-materials-guide/` | - |  | 상 |
| 40 | 재범방지교육 수료증 | 발급자료 확인 | `/education-certificates/` | `sentencing-materials-guide` | 2026-12-15 공개 안내 페이지 신설(`/education-documents/`는 회원 자료로 넘기는 이동 페이지). 사건유형별 수료증·이수증은 각 과정 페이지가 담당 | 중 |
| 41 | 재범방지교육 수료증 발급 | 발급자료 확인 | `/education-certificates/` | `sentencing-materials-guide` |  | 중 |
| 42 | 교육이수상세내역서 | 발급자료 확인 | `/education-certificates/` | `sentencing-materials-guide` |  | 중 |
| 43 | 재범방지교육 수료증 제출 | 발급자료 확인 | `/education-certificates/` | `sentencing-materials-guide` |  | 중 |
| 44 | 수료증 진위확인 | 발급자료 확인 | `/education-certificates/` | `sentencing-materials-guide` |  | 중 |
| 45 | 인지행동 이수증 | 발급자료 확인 | `/education-certificates/` | `sentencing-materials-guide` |  | 중 |
| 46 | 준법의식교육 수료증 | 발급자료 확인 | `/education-certificates/` | `sentencing-materials-guide` |  | 중 |
| 47 | 재발방지계획서 | 작성 방법 | `/guides/prevention-plan/` | `dui-relapse-prevention-plan` | 기존 가이드. 사건별 작성법은 칼럼이 담당(카니발라이제이션 주의) | 상 |
| 48 | 재발방지계획서 작성법 | 작성 방법 | `/guides/prevention-plan/` | `dui-relapse-prevention-plan` |  | 상 |
| 49 | 재발방지계획서 예시 | 작성 방법 | `/guides/prevention-plan/` | `dui-relapse-prevention-plan` |  | 상 |
| 50 | 재발방지계획서 양식 | 작성 방법 | `/guides/prevention-plan/` | `dui-relapse-prevention-plan` |  | 상 |
| 51 | 재범방지계획서 | 작성 방법 | `/guides/prevention-plan/` | `dui-relapse-prevention-plan` |  | 상 |
| 52 | 재범방지서약서 | 작성 방법 | `/guides/prevention-plan/` | `dui-relapse-prevention-plan` |  | 상 |
| 53 | 재범방지서약서 작성 | 작성 방법 | `/guides/prevention-plan/` | `dui-relapse-prevention-plan` |  | 상 |
| 54 | 실천계획서 작성 | 작성 방법 | `/guides/prevention-plan/` | `dui-relapse-prevention-plan` |  | 상 |
| 55 | 반성문 | 작성 방법 | `/guides/reflection-letter/` | `sentencing-materials-guide` | 기존 가이드 유지. 칼럼 #6(초안)은 이 페이지와 의도가 겹쳐 차이점 중심으로만 작성 | 중 |
| 56 | 반성문 작성법 | 작성 방법 | `/guides/reflection-letter/` | `sentencing-materials-guide` |  | 중 |
| 57 | 반성문 예시 | 작성 방법 | `/guides/reflection-letter/` | `sentencing-materials-guide` |  | 중 |
| 58 | 형사재판 반성문 | 작성 방법 | `/guides/reflection-letter/` | `sentencing-materials-guide` |  | 중 |
| 59 | 반성문 재발방지계획서 차이 | 작성 방법 | `/guides/reflection-letter/` | `sentencing-materials-guide` |  | 중 |
| 60 | 반성문 쓰는 법 법원 | 작성 방법 | `/guides/reflection-letter/` | `sentencing-materials-guide` |  | 중 |
| 61 | 음주운전 재범방지교육 | 즉시 신청 | `/courses/dui-prevention/` | `dui-relapse-prevention-plan` | 과정 고유 제목·설명 적용 | 상 |
| 62 | 음주운전 재범방지교육 수료증 | 즉시 신청 | `/courses/dui-prevention/` | `dui-relapse-prevention-plan` |  | 상 |
| 63 | 음주운전 양형자료 | 즉시 신청 | `/courses/dui-prevention/` | `dui-relapse-prevention-plan` |  | 상 |
| 64 | 음주운전 교육 | 즉시 신청 | `/courses/dui-prevention/` | `dui-relapse-prevention-plan` |  | 상 |
| 65 | 음주운전 온라인 교육 | 즉시 신청 | `/courses/dui-prevention/` | `dui-relapse-prevention-plan` |  | 상 |
| 66 | 음주운전 초범 양형자료 | 즉시 신청 | `/courses/dui-prevention/` | `dui-relapse-prevention-plan` |  | 상 |
| 67 | 음주운전 재범 양형자료 | 즉시 신청 | `/courses/dui-prevention/` | `dui-relapse-prevention-plan` |  | 상 |
| 68 | 음주운전 반성문 | 즉시 신청 | `/courses/dui-prevention/` | `dui-relapse-prevention-plan` |  | 상 |
| 69 | 음주운전 재범방지교육 비용 | 즉시 신청 | `/courses/dui-prevention/` | `dui-relapse-prevention-plan` |  | 상 |
| 70 | 음주운전 재발방지계획서 | 작성 방법 | `/columns/dui-relapse-prevention-plan/` | - | 기존 칼럼 | 상 |
| 71 | 음주운전 재발방지계획서 예시 | 작성 방법 | `/columns/dui-relapse-prevention-plan/` | - |  | 상 |
| 72 | 음주운전 재발방지 서약서 | 작성 방법 | `/columns/dui-relapse-prevention-plan/` | - |  | 상 |
| 73 | 음주운전 실천계획 | 작성 방법 | `/columns/dui-relapse-prevention-plan/` | - |  | 상 |
| 74 | 숙취운전 재발방지교육 | 즉시 신청 | `/courses/hangover-driving-prevention/` | `dui-relapse-prevention-plan` | 과정 고유 설명 적용 | 중 |
| 75 | 숙취운전 양형자료 | 즉시 신청 | `/courses/hangover-driving-prevention/` | `dui-relapse-prevention-plan` |  | 중 |
| 76 | 숙취운전 처벌 | 즉시 신청 | `/courses/hangover-driving-prevention/` | `dui-relapse-prevention-plan` |  | 중 |
| 77 | 다음날 음주운전 | 즉시 신청 | `/courses/hangover-driving-prevention/` | `dui-relapse-prevention-plan` |  | 중 |
| 78 | 무면허운전 재범방지교육 | 즉시 신청 | `/courses/unlicensed-driving-prevention/` | - |  | 중 |
| 79 | 무면허운전 양형자료 | 즉시 신청 | `/courses/unlicensed-driving-prevention/` | - |  | 중 |
| 80 | 무면허운전 교육 | 즉시 신청 | `/courses/unlicensed-driving-prevention/` | - |  | 중 |
| 81 | 보복운전 재범방지교육 | 즉시 신청 | `/courses/reckless-retaliatory-driving-prevention/` | - |  | 중 |
| 82 | 난폭운전 재범방지교육 | 즉시 신청 | `/courses/reckless-retaliatory-driving-prevention/` | - |  | 중 |
| 83 | 보복운전 양형자료 | 즉시 신청 | `/courses/reckless-retaliatory-driving-prevention/` | - |  | 중 |
| 84 | 특수협박 보복운전 교육 | 즉시 신청 | `/courses/reckless-retaliatory-driving-prevention/` | - |  | 중 |
| 85 | 성범죄 재범방지교육 | 즉시 신청 | `/courses/sexual-offense-prevention/` | `sentencing-materials-guide` | 과정 설명에 사건유형 반영. 강제추행 칼럼(#14) 초안 | 상 |
| 86 | 성범죄 양형자료 | 즉시 신청 | `/courses/sexual-offense-prevention/` | `sentencing-materials-guide` |  | 상 |
| 87 | 강제추행 재범방지교육 | 즉시 신청 | `/courses/sexual-offense-prevention/` | `sentencing-materials-guide` |  | 상 |
| 88 | 강제추행 양형자료 | 즉시 신청 | `/courses/sexual-offense-prevention/` | `sentencing-materials-guide` |  | 상 |
| 89 | 성범죄 재범방지교육 수료증 | 즉시 신청 | `/courses/sexual-offense-prevention/` | `sentencing-materials-guide` |  | 상 |
| 90 | 성범죄 심리상담 | 즉시 신청 | `/courses/sexual-offense-prevention/` | `sentencing-materials-guide` |  | 상 |
| 91 | 준강제추행 교육 | 즉시 신청 | `/courses/sexual-offense-prevention/` | `sentencing-materials-guide` |  | 상 |
| 92 | 성인지 교육 온라인 | 즉시 신청 | `/courses/sexual-offense-prevention/` | `sentencing-materials-guide` |  | 상 |
| 93 | 디지털성범죄 재범방지교육 | 즉시 신청 | `/courses/digital-sexual-crime-prevention/` | - | 칼럼 #15 초안 | 상 |
| 94 | 불법촬영 재범방지교육 | 즉시 신청 | `/courses/digital-sexual-crime-prevention/` | - |  | 상 |
| 95 | 카메라등이용촬영죄 양형자료 | 즉시 신청 | `/courses/digital-sexual-crime-prevention/` | - |  | 상 |
| 96 | 딥페이크 성범죄 교육 | 즉시 신청 | `/courses/digital-sexual-crime-prevention/` | - |  | 상 |
| 97 | 불법촬영물 소지 교육 | 즉시 신청 | `/courses/digital-sexual-crime-prevention/` | - |  | 상 |
| 98 | 성매매 재범방지교육 | 즉시 신청 | `/courses/prostitution-prevention/` | - | 존스쿨(보호관찰소 교육)과의 차이 설명 필요 시 칼럼으로 | 중 |
| 99 | 성매매 양형자료 | 즉시 신청 | `/courses/prostitution-prevention/` | - |  | 중 |
| 100 | 성매매 교육 온라인 | 즉시 신청 | `/courses/prostitution-prevention/` | - |  | 중 |
| 101 | 존스쿨 차이 | 즉시 신청 | `/courses/prostitution-prevention/` | - |  | 중 |
| 102 | 마약 재범방지교육 | 즉시 신청 | `/courses/drug-addiction-relapse-prevention/` | `drug-relapse-prevention-plan` | 과정 고유 설명 적용 | 상 |
| 103 | 마약중독 재범방지교육 | 즉시 신청 | `/courses/drug-addiction-relapse-prevention/` | `drug-relapse-prevention-plan` |  | 상 |
| 104 | 마약 양형자료 | 즉시 신청 | `/courses/drug-addiction-relapse-prevention/` | `drug-relapse-prevention-plan` |  | 상 |
| 105 | 마약 투약 양형자료 | 즉시 신청 | `/courses/drug-addiction-relapse-prevention/` | `drug-relapse-prevention-plan` |  | 상 |
| 106 | 대마 재범방지교육 | 즉시 신청 | `/courses/drug-addiction-relapse-prevention/` | `drug-relapse-prevention-plan` |  | 상 |
| 107 | 필로폰 재범방지교육 | 즉시 신청 | `/courses/drug-addiction-relapse-prevention/` | `drug-relapse-prevention-plan` |  | 상 |
| 108 | 마약 교육 수료증 | 즉시 신청 | `/courses/drug-addiction-relapse-prevention/` | `drug-relapse-prevention-plan` |  | 상 |
| 109 | 마약중독 재발방지계획서 | 작성 방법 | `/columns/drug-relapse-prevention-plan/` | - | 신규 칼럼 공개 | 상 |
| 110 | 마약 재발방지계획서 작성 | 작성 방법 | `/columns/drug-relapse-prevention-plan/` | - |  | 상 |
| 111 | 마약 고위험 상황 | 작성 방법 | `/columns/drug-relapse-prevention-plan/` | - |  | 상 |
| 112 | 마약 재발방지 방법 | 작성 방법 | `/columns/drug-relapse-prevention-plan/` | - |  | 상 |
| 113 | 마약 상담 1342 | 작성 방법 | `/columns/drug-relapse-prevention-plan/` | - |  | 상 |
| 114 | 도박중독 재발방지교육 | 즉시 신청 | `/courses/gambling-relapse-prevention/` | `gambling-cognitive-distortions-relapse-prevention` | 과정 고유 설명 적용 | 상 |
| 115 | 도박 재범방지교육 | 즉시 신청 | `/courses/gambling-relapse-prevention/` | `gambling-cognitive-distortions-relapse-prevention` |  | 상 |
| 116 | 도박중독 양형자료 | 즉시 신청 | `/courses/gambling-relapse-prevention/` | `gambling-cognitive-distortions-relapse-prevention` |  | 상 |
| 117 | 불법도박 양형자료 | 즉시 신청 | `/courses/gambling-relapse-prevention/` | `gambling-cognitive-distortions-relapse-prevention` |  | 상 |
| 118 | 온라인도박 재범방지교육 | 즉시 신청 | `/courses/gambling-relapse-prevention/` | `gambling-cognitive-distortions-relapse-prevention` |  | 상 |
| 119 | 스포츠토토 불법도박 교육 | 즉시 신청 | `/courses/gambling-relapse-prevention/` | `gambling-cognitive-distortions-relapse-prevention` |  | 상 |
| 120 | 도박중독 교육 수료증 | 즉시 신청 | `/courses/gambling-relapse-prevention/` | `gambling-cognitive-distortions-relapse-prevention` |  | 상 |
| 121 | 도박중독 인지왜곡 | 정보 탐색 | `/columns/gambling-cognitive-distortions-relapse-prevention/` | - | 신규 칼럼 공개 | 상 |
| 122 | 도박 통제착각 | 정보 탐색 | `/columns/gambling-cognitive-distortions-relapse-prevention/` | - |  | 상 |
| 123 | 도박사의 오류 | 정보 탐색 | `/columns/gambling-cognitive-distortions-relapse-prevention/` | - |  | 상 |
| 124 | 손실 추격 | 정보 탐색 | `/columns/gambling-cognitive-distortions-relapse-prevention/` | - |  | 상 |
| 125 | 도박중독 재발방지 | 정보 탐색 | `/columns/gambling-cognitive-distortions-relapse-prevention/` | - |  | 상 |
| 126 | 도박 끊는 방법 | 정보 탐색 | `/columns/gambling-cognitive-distortions-relapse-prevention/` | - |  | 상 |
| 127 | 도박중독 상담 1336 | 정보 탐색 | `/columns/gambling-cognitive-distortions-relapse-prevention/` | - |  | 상 |
| 128 | 도박장개설죄 재범방지교육 | 즉시 신청 | `/courses/gambling-venue-prevention/` | `gambling-cognitive-distortions-relapse-prevention` |  | 하 |
| 129 | 도박장개설 양형자료 | 즉시 신청 | `/courses/gambling-venue-prevention/` | `gambling-cognitive-distortions-relapse-prevention` |  | 하 |
| 130 | 도박사이트 운영 교육 | 즉시 신청 | `/courses/gambling-venue-prevention/` | `gambling-cognitive-distortions-relapse-prevention` |  | 하 |
| 131 | 사기 재범방지교육 | 즉시 신청 | `/courses/fraud-prevention/` | - |  | 상 |
| 132 | 사기죄 양형자료 | 즉시 신청 | `/courses/fraud-prevention/` | - |  | 상 |
| 133 | 투자사기 재범방지교육 | 즉시 신청 | `/courses/fraud-prevention/` | - |  | 상 |
| 134 | 차용사기 양형자료 | 즉시 신청 | `/courses/fraud-prevention/` | - |  | 상 |
| 135 | 중고거래사기 교육 | 즉시 신청 | `/courses/fraud-prevention/` | - |  | 상 |
| 136 | 보험사기 재범방지교육 | 즉시 신청 | `/courses/fraud-prevention/` | - |  | 상 |
| 137 | 보이스피싱 재범방지교육 | 즉시 신청 | `/courses/voice-phishing-prevention/` | - | 칼럼 #21 초안 | 상 |
| 138 | 보이스피싱 양형자료 | 즉시 신청 | `/courses/voice-phishing-prevention/` | - |  | 상 |
| 139 | 현금수거책 양형자료 | 즉시 신청 | `/courses/voice-phishing-prevention/` | - |  | 상 |
| 140 | 계좌대여 양형자료 | 즉시 신청 | `/courses/voice-phishing-prevention/` | - |  | 상 |
| 141 | 보이스피싱 전달책 교육 | 즉시 신청 | `/courses/voice-phishing-prevention/` | - |  | 상 |
| 142 | 재산범죄 재범방지교육 | 즉시 신청 | `/courses/property-crime-prevention/` | - | 칼럼 #22 초안 | 중 |
| 143 | 절도 재범방지교육 | 즉시 신청 | `/courses/property-crime-prevention/` | - |  | 중 |
| 144 | 절도 양형자료 | 즉시 신청 | `/courses/property-crime-prevention/` | - |  | 중 |
| 145 | 횡령 재범방지교육 | 즉시 신청 | `/courses/property-crime-prevention/` | - |  | 중 |
| 146 | 재물손괴 교육 | 즉시 신청 | `/courses/property-crime-prevention/` | - |  | 중 |
| 147 | 업무상횡령 양형자료 | 즉시 신청 | `/courses/corporate-crime-prevention/` | - |  | 하 |
| 148 | 배임 재범방지교육 | 즉시 신청 | `/courses/corporate-crime-prevention/` | - |  | 하 |
| 149 | 기업범죄 재범방지교육 | 즉시 신청 | `/courses/corporate-crime-prevention/` | - |  | 하 |
| 150 | 담합 준법교육 | 즉시 신청 | `/courses/corporate-crime-prevention/` | - |  | 하 |
| 151 | 폭력범죄 재범방지교육 | 즉시 신청 | `/courses/violence-prevention/` | - | 칼럼 #23 초안('분노조절' 별도 과정이 아님을 명시) | 상 |
| 152 | 폭행 재범방지교육 | 즉시 신청 | `/courses/violence-prevention/` | - |  | 상 |
| 153 | 폭행 양형자료 | 즉시 신청 | `/courses/violence-prevention/` | - |  | 상 |
| 154 | 상해 양형자료 | 즉시 신청 | `/courses/violence-prevention/` | - |  | 상 |
| 155 | 협박 재범방지교육 | 즉시 신청 | `/courses/violence-prevention/` | - |  | 상 |
| 156 | 분노조절 교육 온라인 | 즉시 신청 | `/courses/violence-prevention/` | - |  | 상 |
| 157 | 가정폭력 재발방지교육 | 즉시 신청 | `/courses/domestic-violence-prevention/` | - |  | 중 |
| 158 | 가정폭력 양형자료 | 즉시 신청 | `/courses/domestic-violence-prevention/` | - |  | 중 |
| 159 | 가정폭력 교육 온라인 | 즉시 신청 | `/courses/domestic-violence-prevention/` | - |  | 중 |
| 160 | 학교폭력 재발방지교육 | 즉시 신청 | `/courses/school-violence-prevention/` | - | 보호자 검색 의도 고려 | 중 |
| 161 | 학교폭력 가해학생 교육 | 즉시 신청 | `/courses/school-violence-prevention/` | - |  | 중 |
| 162 | 학교폭력 반성문 | 즉시 신청 | `/courses/school-violence-prevention/` | - |  | 중 |
| 163 | 공무집행방해 재범방지교육 | 즉시 신청 | `/courses/obstruction-public-duty-prevention/` | - |  | 중 |
| 164 | 공무집행방해 양형자료 | 즉시 신청 | `/courses/obstruction-public-duty-prevention/` | - |  | 중 |
| 165 | 경찰 폭행 양형자료 | 즉시 신청 | `/courses/obstruction-public-duty-prevention/` | - |  | 중 |
| 166 | 모욕죄 재범방지교육 | 즉시 신청 | `/courses/defamation-insult-prevention/` | - |  | 중 |
| 167 | 명예훼손 양형자료 | 즉시 신청 | `/courses/defamation-insult-prevention/` | - |  | 중 |
| 168 | 악플 재범방지교육 | 즉시 신청 | `/courses/defamation-insult-prevention/` | - |  | 중 |
| 169 | 사이버 명예훼손 교육 | 즉시 신청 | `/courses/defamation-insult-prevention/` | - |  | 중 |
| 170 | 해킹 재범방지교육 | 즉시 신청 | `/courses/digital-crime-prevention/` | - |  | 하 |
| 171 | 개인정보 침해 교육 | 즉시 신청 | `/courses/digital-crime-prevention/` | - |  | 하 |
| 172 | 정보통신망 침입 양형자료 | 즉시 신청 | `/courses/digital-crime-prevention/` | - |  | 하 |
| 173 | 준법의식교육 | 즉시 신청 | `/courses/legal-compliance-awareness/` | `what-is-recidivism-prevention-education` | 칼럼 #26 초안 | 중 |
| 174 | 준법교육 온라인 | 즉시 신청 | `/courses/legal-compliance-awareness/` | `what-is-recidivism-prevention-education` |  | 중 |
| 175 | 준법의식교육 수료증 | 즉시 신청 | `/courses/legal-compliance-awareness/` | `what-is-recidivism-prevention-education` |  | 중 |
| 176 | 수용자 재범방지교육 | 수용자 서면교육 | `/prison-education/` | `inmate-sentencing-materials` | 수용자 빌드에서 제공. 이번 릴리스에서 미변경 | 상 |
| 177 | 교도소 재범방지교육 | 수용자 서면교육 | `/prison-education/` | `inmate-sentencing-materials` |  | 상 |
| 178 | 구치소 서면교육 | 수용자 서면교육 | `/prison-education/` | `inmate-sentencing-materials` |  | 상 |
| 179 | 구치소 재범방지교육 | 수용자 서면교육 | `/prison-education/` | `inmate-sentencing-materials` |  | 상 |
| 180 | 수감자 교육 | 수용자 서면교육 | `/prison-education/` | `inmate-sentencing-materials` |  | 상 |
| 181 | 서면 재범방지교육 | 수용자 서면교육 | `/prison-education/` | `inmate-sentencing-materials` |  | 상 |
| 182 | 교도소 교육 신청 | 수용자 서면교육 | `/prison-education/` | `inmate-sentencing-materials` |  | 상 |
| 183 | 수용자 양형자료 | 수용자 양형자료 | `/columns/inmate-sentencing-materials/` | - | 신규 칼럼 공개 | 상 |
| 184 | 구속 중 양형자료 | 수용자 양형자료 | `/columns/inmate-sentencing-materials/` | - |  | 상 |
| 185 | 구치소 양형자료 준비 | 수용자 양형자료 | `/columns/inmate-sentencing-materials/` | - |  | 상 |
| 186 | 교도소 반성문 | 수용자 양형자료 | `/columns/inmate-sentencing-materials/` | - |  | 상 |
| 187 | 가족 대리 재범방지교육 신청 | 수용자 양형자료 | `/columns/inmate-sentencing-materials/` | - |  | 상 |
| 188 | 구속 중 재범방지교육 | 수용자 양형자료 | `/columns/inmate-sentencing-materials/` | - |  | 상 |
| 189 | 가족참여 재범방지교육 | 가족 참여 | `/family-education/` | - | 칼럼 #30 초안 | 중 |
| 190 | 가족 탄원서 | 가족 참여 | `/family-education/` | - |  | 중 |
| 191 | 가족 탄원서 예시 | 가족 참여 | `/family-education/` | - |  | 중 |
| 192 | 가족 교육 양형자료 | 가족 참여 | `/family-education/` | - |  | 중 |
| 193 | 심리상담의견서 | 심리상담 | `/counseling/` | - | /counseling/은 noindex. 정보 의도는 칼럼 #24 초안이 담당 | 중 |
| 194 | 재범방지 심리상담 | 심리상담 | `/counseling/` | - |  | 중 |
| 195 | 형사사건 심리상담 | 심리상담 | `/counseling/` | - |  | 중 |
| 196 | 심리상담 양형자료 | 심리상담 | `/counseling/` | - |  | 중 |
| 197 | 기관 탄원서 | 심리상담 | `/counseling/` | - |  | 중 |
| 198 | 재범방지교육 수료증 진위확인 | 진위확인 | `/verify-document/` | - |  | 하 |
| 199 | 리셋 서류 진위확인 | 진위확인 | `/verify-document/` | - |  | 하 |
| 200 | 리셋재범방지교육센터 소개 | 기관 신뢰 확인 | `/about/` | - | 1급 자격 문구 기존 유지 | 중 |
| 201 | 재범방지교육 심리상담사 1급 | 기관 신뢰 확인 | `/about/` | - |  | 중 |
| 202 | 보듬심리상담센터 | 기관 신뢰 확인 | `/about/` | - |  | 중 |
