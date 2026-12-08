# 전문가 칼럼 30편 계획과 초안

2026-12-08 Claude Code 작성. 관리자 칼럼 저장소(`/api/columns`)는 2026-12-06 기록상 운영에서 503(저장소 미연결)이었으므로 초안을 저장소에 등록하지 않고 이 문서에 보관한다.

## 현황

| 상태 | 편수 | 위치 |
|---|---|---|
| 공개(이번 작업) | 5 | `lib/columns/library.ts` |
| 공개(기존, #9 해당) | 1 | `lib/columns/dui-relapse-prevention-plan.ts` |
| 초안(이 문서) | 24 | 아래. 검토 후 `library.ts`에 `status: "draft"`로 옮겨 다듬고 공개 |

공개 5편: #1 `what-is-recidivism-prevention-education`, #2 `sentencing-materials-guide`, #18 `drug-relapse-prevention-plan`, #19 `gambling-cognitive-distortions-relapse-prevention`, #28 `inmate-sentencing-materials`.

## 공통 작성 기준

- 첫 문단에 검색 질문의 답. 이어서 표나 체크리스트 1개 이상.
- 센터가 제공하지 않는 것(시험평가, 별도 충동조절교육, 종합평가서, 12단계 프로그램 운영 등)을 제공한다고 쓰지 않는다.
- 출처는 직접 열어 본 공식 자료·학술 자료만. 판례 번호·통계는 원문을 확인하기 전에는 넣지 않는다.
- 결과 보장, 치료·법률자문 대체 표현 금지. 본문 끝 면책 문구(`library.ts`의 `disclaimer`).
- 저자는 기관 명의. 실제 검수자가 생기면 이름과 확인 가능한 자격만 표시(심리상담사 1급은 발급기관·번호 없이).

## 확인된 출처 목록 (2026-12-08 접속 확인)

| 출처 | URL |
|---|---|
| 형법 제51조 | https://www.law.go.kr/법령/형법/제51조 |
| 공탁법 제5조의2 | https://www.law.go.kr/법령/공탁법/제5조의2 |
| 도로교통법 제73조 | https://www.law.go.kr/법령/도로교통법/제73조 |
| 보호관찰 등에 관한 법률 | https://www.law.go.kr/법령/보호관찰등에관한법률 |
| 형집행법 제43조 | https://www.law.go.kr/법령/형의집행및수용자의처우에관한법률/제43조 |
| 양형위원회 성범죄 양형기준 | https://sc.scourt.go.kr/sc/krsc/criterion/criterion_03/sex_01.jsp |
| 법률신문, '진지한 반성' 정의 신설 | https://www.lawtimes.co.kr/news/articleViewAmp.html?idxno=177491 |
| Andrews & Bonta, RNR 모델 | https://www.publicsafety.gc.ca/cnt/rsrcs/pblctns/rsk-nd-rspnsvty/index-en.aspx |
| Langer (1975) 통제 착각 | https://doi.org/10.1037/0022-3514.32.2.311 |
| Toneatto 외 (1997) | https://doi.org/10.1023/A:1024983300428 |
| Fortune & Goodie (2012) | https://doi.org/10.1037/a0026422 |
| Witkiewitz & Marlatt (2004) | https://doi.org/10.1037/0003-066X.59.4.224 |
| NIDA Treatment and Recovery | https://nida.nih.gov/publications/drugs-brains-behavior-science-addiction/treatment-recovery |
| 한국도박문제예방치유원 1336 | https://www.kcgp.or.kr/ |
| 1342 마약상담 보도 | https://www.dailymedi.com/news/news_view.php?wr_id=939794 |
| 경찰청 숙취운전(정책브리핑) | https://www.korea.kr/news/policyNewsView.do?newsId=148960655 |

## 초안 24편

표기: **핵심 답** = 첫 문단에 둘 답, **목차**, **연결 과정**, **출처**(확인됨/확인 필요).

### #3 재범방지교육 수료증 발급 및 제출방법
- slug `certificate-issuance-and-submission` · 의도: 발급자료 확인
- 핵심 답: 온라인 과정은 진도를 마치면 수료증을 바로 확인·출력·PDF 저장할 수 있고, 발급번호로 진위확인이 가능하다. 제출 시기와 방법은 변호인과 상의한다.
- 목차: 수료증에 적히는 내용 / 기본·심화·종합과정별 발급자료 / PDF 저장과 출력 / 진위확인 / 제출 시 함께 내면 좋은 자료 / 자주 하는 실수(이름·기간 불일치)
- 연결: `/education-documents/`, `/verify-document/`, `/courses/` · 출처: 사이트 자료(외부 출처 불필요)

### #4 재발방지계획서 작성방법과 구체적인 예시
- slug `prevention-plan-writing-guide` · 주의: `/guides/prevention-plan/`과 의도 겹침. 공개하지 말고 가이드 페이지를 보강하는 쪽을 우선 검토
- 핵심 답: 다짐이 아니라 '고위험 상황 → 떠오르는 생각 → 대안 행동 → 점검 방법' 네 칸을 채우는 문서다.

### #5 재범방지서약서 작성 시 고려해야 할 사항
- slug `pledge-writing-points` · 핵심 답: 서약서는 지킬 수 있는 구체적 약속과 확인 방법을 짧게 적는다. 지킬 수 없는 절대 표현은 오히려 신뢰를 떨어뜨린다.
- 목차: 서약서와 계획서의 차이 / 넣을 항목 / 피해야 할 표현 / 사건별 예시 3개 · 연결: 기본 수료과정

### #6 반성문과 재발방지계획서의 차이
- slug `reflection-letter-vs-prevention-plan` · 주의: 기존 음주운전 칼럼 01장과 `/guides/reflection-letter/`와 겹침. 공개 시 두 문서의 '역할 분담과 함께 내는 순서'에 한정
- 핵심 답: 반성문은 과거(무엇을 잘못했고 어떤 피해를 줬는지), 계획서는 미래(어떻게 반복을 막을지)를 다룬다.

### #7 경찰조사 전 재범방지교육을 받아도 될까?
- slug `education-before-police-investigation` · 의도: 사건 직후 대응
- 핵심 답: 받을 수 있다. 다만 교육은 법률 조언이 아니며 진술 방향은 변호인과 상의한다. 교육 시점보다 이후 실천 기록이 중요하다.
- 출처: 형법 제51조(범행 후의 정황) · 주의: 수사 단계별 절차 설명은 법령 원문 확인 후 작성

### #8 검찰 송치 이후 준비할 수 있는 양형자료
- slug `materials-after-prosecution-referral` · #2와 겹치지 않게 '송치 이후 처분 결정 전' 시점에 한정
- 출처 확인 필요: 검찰 처분 종류(기소유예 등) 설명은 검찰청 공식 자료 확인 후. 처분 결과를 보장하는 표현 금지

### #9 음주운전 재발방지계획서 작성방법
- 기존 공개 칼럼 `dui-relapse-prevention-plan`으로 대체(완료)

### #10 음주운전 초범이 준비할 수 있는 양형자료
- slug `first-dui-sentencing-materials` · 핵심 답: 반성문, 재범방지교육 수료증과 계획서, 차량 처분·대리운전 이용 등 생활 변화 기록, 탄원서
- 출처 확인 필요: 도로교통법 제148조의2 처벌 구간은 법령 원문으로 확인 후 표로. 양형위원회 교통범죄 양형기준
- 연결: `dui-prevention`

### #11 음주운전 재범의 위험요인과 예방방법
- slug `dui-repeat-risk-factors` · 기존 칼럼 02~05장과 겹침 주의. '재범' 시점(두 번째 이후)의 습관·환경 요인에 집중
- 출처: 경찰청 숙취운전 자료(확인됨), 도로교통공단 통계는 원문 확인 필요

### #12 숙취운전 재발방지를 위한 생활습관 개선방법
- slug `hangover-driving-habits` · 연결: `hangover-driving-prevention` · 출처: 경찰청 정책브리핑(확인됨)
- 핵심 답: 음주한 다음 날 아침 운전 금지 시간을 미리 정하고 차량을 두고 귀가하는 규칙을 만든다

### #13 성범죄 재범방지교육의 주요 교육내용
- slug `sexual-offense-education-contents` · 연결: `sexual-offense-prevention`
- 목차: 성적 자기결정권 / 동의와 철회 / 권리의식과 인지왜곡 / 음주와 위험 상황 / 피해자 접촉·2차 가해 금지 · 과정의 실제 학습 항목만 사용

### #14 강제추행 사건 이후 재범방지 실천계획
- slug `indecent-assault-prevention-plan` · 출처: 양형위원회 성범죄 양형기준(확인됨) · 피해자 접촉 금지 원칙을 첫 장에

### #15 디지털성범죄 예방과 인지행동교육
- slug `digital-sexual-crime-cbt` · 연결: `digital-sexual-crime-prevention` · 출처 확인 필요: 디지털성범죄피해자지원센터 공식 자료

### #16 마약중독 재활교육과 재범방지교육의 차이
- slug `drug-rehab-vs-prevention-education` · 핵심 답: 재활은 치료·회복 서비스(의료기관, 함께한걸음센터 등), 재범방지교육은 위험요인 점검과 계획 수립. 교육이 치료를 대체하지 않는다
- 출처: NIDA(확인됨), 1342 보도(확인됨)

### #17 (수정) 마약중독 회복을 돕는 지지체계와 자조모임
- 원래 주제 "12단계 회복 프로그램"은 센터가 운영하지 않으므로 일반 정보로 재구성. 센터가 12단계 프로그램을 제공한다고 쓰지 않는다
- 출처 확인 필요: NA(Narcotics Anonymous) 공식 자료, 국내 회복 모임 공식 정보

### #20 도박중독 재발방지교육과 양형자료
- slug `gambling-education-sentencing-materials` · #19와 의도 분리(정보 vs 양형자료) · 연결: `gambling-relapse-prevention`

### #21 보이스피싱 재범방지교육의 주요 교육내용
- slug `voice-phishing-education-contents` · 핵심 답: 현금수거책·전달책·계좌대여의 책임과 피해 구조, 고수익 제안 거절과 신고 · 연결: `voice-phishing-prevention`
- 출처 확인 필요: 금융감독원·경찰청 보이스피싱 공식 자료

### #22 절도·횡령 등 재산범죄의 재범 위험요인
- slug `property-crime-risk-factors` · 연결: `property-crime-prevention` · 경제적 압박, 합리화, 기회 요인

### #23 (수정) 폭력범죄 재범방지를 위한 분노 신호 알아차리기
- 센터에 별도 '분노조절' 과정은 없으므로 폭력범죄 과정의 실제 학습 항목(분노의 초기 신호, STOP, 타임아웃, 비폭력적 표현)으로 서술 · 연결: `violence-prevention`

### #24 (수정) 심리상담의견서란? 받는 방법과 담기는 내용
- 원래 주제의 '심리상담소견서'는 센터가 발급하지 않는다. 센터의 실제 문서는 '심리상담 의견서'와 '기관 탄원서'(심리상담 종합과정). 소견서는 일반 용어 설명으로만
- 핵심 답: 상담에서 확인된 사실을 바탕으로 작성되며 상담·검토 완료 후 발급된다(`counselingEvaluationNoticeText`)

### #25 (수정) 인지행동기반 재범방지교육이 중요한 이유
- 원래 주제의 '인지행동개선훈련'은 센터 명칭이 아니다. 실제 명칭 '인지행동기반(CBT) 재범방지교육'으로 · 출처: RNR(확인됨), Beck 인지치료 문헌(서지 확인 필요)
- 개념: 자동적 사고, 인지왜곡, 고위험 상황, 대안 행동, 자기성찰

### #26 준법의식교육이란? 교육내용과 이수방법
- slug `legal-compliance-education` · 연결: `legal-compliance-awareness` · 심화이수과정에 포함되는 준법의식 교육과 단독 과정의 관계 설명

### #27 구속 중에도 재범방지교육을 받을 수 있을까?
- slug `education-while-detained` · #28과 겹침. 짧은 FAQ형으로 만들고 #28로 연결하거나 #28에 통합 권장

### #29 수용자 재범방지교육 가족 대리신청 방법
- slug `family-application-for-inmates` · 연결: `/prison-education/` · 신청 시 실제 교육생 정보 별도 등록, 교정시설 반입 규정 확인, 반송 시 환불 규정(사이트 FAQ 기준)

### #30 가족참여 재범방지교육이 필요한 이유
- slug `why-family-participation` · 연결: `/family-education/` · 가족 탄원서와 가족 실천계획의 역할. 출처 확인 필요: 가족 지지와 재범 관련 학술 자료

### 이번 작업에서 제외한 표현
- "시험평가결과서", "시험 응시" — 기능 없음
- "충동조절교육" — 별도 과정 없음
- "종합평가서" — 없음(수용자 '기관종합의견서'만 있음)
- "국내 최대" — 근거 없음, 사용 금지
- "자체 개발 교재" — 수용자 교육 교재에 한해 사용 가능(사용자 확인 2026-12-08)

## 검증 상태 분류 (2026-12-08 2차 검토)

초안 24편 중 **공개 가능으로 검증된 것은 없다.** 모두 저장소 문서에만 있고 사이트·사이트맵·RSS에 나가지 않는다.

| 분류 | 초안 | 공개 전 필요한 것 |
|---|---|---|
| A. 사이트 자료만으로 작성 가능, 사실관계 단순 | #5, #13 (공개: #3, #26, #29 → 아래) | 본문 작성 후 운영자 확인(발급 절차·과정 내용이 현재 사이트와 같은지) |
| B. 확인된 공식·학술 출처 있음, 심리·중독 내용 검토 필요 | #12, #16, #22, #23, #25 | 심리상담사 1급 운영진의 내용 검토 |
| C. 공식 출처 추가 확인 필요 | #15(디지털성범죄피해자지원센터), #17(NA 등 회복 모임), #21(금융감독원·경찰청), #30(가족 지지 학술자료) | 출처 원문 확인 후 B로 이동 |
| D. 법률 판단이 들어감 | #7, #8, #10, #14 | 처벌 구간·처분 종류 등은 법령·양형기준 원문 확인, 가능하면 변호사 검토 |
| E. 기존 페이지와 검색 의도 중복 | #4(`/guides/prevention-plan/`), #6(`/guides/reflection-letter/`), #11(음주운전 칼럼), #20(도박 칼럼 #19), #24(공개 칼럼과 일부), #27(수용자 칼럼 #28) | 새 칼럼 대신 기존 페이지 보강 또는 차이점 중심으로 축소 |
| 완료 | #9 | 기존 공개 칼럼 |

공개 절차: `lib/columns/library.ts`에 `status: "draft"`로 넣고 → 출처·사실 검토 → `published`와 실제 공개일로 변경 → `npm test` → 배포. 사이트맵·RSS·과정 페이지 관련 칼럼은 `published`이고 `publishedAt`이 오늘 이전인 칼럼만 자동 포함된다(`lib/columns/catalog.ts` `getColumns`, 테스트 `seo-regression`이 draft·private·예약 칼럼 제외를 검증).

## 공개 칼럼 7편 검토 결과 (2026-12-08 2차)

| 칼럼 | 검색 의도 | 조치 |
|---|---|---|
| importance-of-recidivism-prevention-education | 교육 선택 기준 | 시험평가결과서·충동조절교육 문구 삭제(1차). 유지 |
| dui-relapse-prevention-plan | 음주운전 계획서 작성 | 유지 |
| what-is-recidivism-prevention-education | 재범방지교육 정의·의무교육과 차이 | 06장이 위 칼럼과 겹쳐 짧은 안내와 링크로 축소 |
| sentencing-materials-guide | 양형자료 종류·순서 | 반성문 가이드·사건별 계획서 칼럼 링크 추가 |
| gambling-cognitive-distortions-relapse-prevention | 도박 인지왜곡 | 유지(학술 출처 DOI 확인) |
| drug-relapse-prevention-plan | 마약 계획서 작성 | 유지(출처 확인) |
| inmate-sentencing-materials | 수용 중 양형자료 | 자체 개발 교재 반영(사용자 확인) |

7편 모두 seoTitle·description이 서로 다르며 `test/seo-content-integrity.test.mjs`가 중복과 결과 보장 표현을 막는다. 존재하지 않는 판례·논문·통계는 없다(인용 학술자료 4건 DOI 확인, 법령 링크 접속 확인).

## 3차 공개 (2026-12-08)

사이트 소스로 사실을 모두 확인한 3편을 공개했다. 법률·심리 판단이 들어가는 내용은 넣지 않았다.

| 초안 | slug | 근거로 확인한 사이트 자료 |
|---|---|---|
| #3 | `certificate-issuance-and-submission` | `app/certificate/page.tsx`(수료조건, 항목, 발급번호), `lib/course/application-products.ts`(과정별 구성), `/verify-document/` |
| #29 | `family-application-for-inmates` | `app/components/prison-education-redesign.tsx` FAQ, `prisonBasicIncludes`, 환불규정 7조 |
| #26 | `legal-compliance-education` | `lib/course/completion-detail-content.ts` 준법의식 8개 단원, 준법의식 과정 구성, 모든 심화이수과정의 준법의식교육 포함 |

칼럼 그림은 실제 발급자료 견본(관리자 미리보기본: 성명 "관리자 미리보기"·김○○·홍길동, 발급번호 PREVIEW)을 쓴다. `app/components/columns/column-figures.tsx`의 `documentSets`, 파일은 `public/images/columns/documents/`. 실제 회원 문서 이미지는 쓰지 않는다. 수용자 칼럼에는 온라인 과정 양식을 수용자 서류처럼 보이게 넣지 않는다(수용자 워크북 표지만 사용).
