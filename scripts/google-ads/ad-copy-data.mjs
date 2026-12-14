// Google Ads responsive search ad (RSA) and asset copy for resetedu.kr.
// Every claim must match what the linked course page shows (checked 2026-12-14 on the live site):
// online course, basic course about 1 hour, all lessons watched (80% of each video) before the
// certificate is issued, issue number checked at /verify-document/, PDF/print, prices
// 49,000 / 99,000 / 219,000 KRW, documents per tier, 심리상담사 1급 운영 기관 (user-confirmed).
// Never add: outcome guarantees (감형·기소유예·집행유예·선처), "법원 인정/공식/국가", "국내 최대·1위",
// certificates without study, exams. scripts/google-ads/build-ad-assets.mjs and
// test/google-ads-copy.test.mjs enforce Google's widths (Korean counts 2) and the banned list.

export const site = "https://resetedu.kr";

// kw: keyword stem used by the existing Naver ad groups (docs/seo/naver-ad-copy-2026-12-13.md).
// path: display path 1. topics: three course-specific headlines taken from the page's curriculum.
// intro: description 1 for the education ad group, written from the page's curriculum.
export const courses = [
  {
    slug: "dui-prevention", kw: "음주운전", path: "음주운전",
    topics: ["음주 후 차량 이용 차단 계획", "대리운전·대중교통 이용 계획", "숙취운전 예방까지 학습"],
    intro: "음주 예정일 차량 차단, 대리운전·대중교통 계획, 숙취운전 예방을 온라인으로 학습합니다.",
    column: { title: "음주운전 재발방지계획", href: "/columns/dui-relapse-prevention-plan/", d1: "재발방지계획 작성 기준", d2: "실천 가능한 행동 예시" },
  },
  {
    slug: "hangover-driving-prevention", kw: "숙취운전", path: "숙취운전",
    topics: ["음주 다음 날 운전 금지 기준", "숙취가 운전에 미치는 영향", "차량 열쇠 관리 계획 수립"],
    intro: "전날 음주량 점검, 다음 날 운전 금지 시간, 대체 교통수단 계획을 온라인으로 세웁니다.",
  },
  {
    slug: "unlicensed-driving-prevention", kw: "무면허운전", path: "무면허운전",
    topics: ["면허 정지·취소 기간 확인", "차량 접근 차단과 열쇠 관리", "대체 이동수단 계획 수립"],
    intro: "면허 상태 확인 기준, 차량 접근 차단, 고위험 시간대 이동 계획을 온라인으로 정리합니다.",
  },
  {
    slug: "reckless-retaliatory-driving-prevention", kw: "보복운전", path: "보복운전",
    topics: ["난폭운전 재범방지교육", "운전 중 분노 신호 점검", "STOP 원칙과 차간거리 확보"],
    intro: "끼어들기·경적 상황의 분노 반응을 점검하고 STOP 원칙과 안전한 대처를 익힙니다.",
  },
  {
    slug: "sexual-offense-prevention", kw: "성범죄", path: "성범죄",
    topics: ["동의와 경계 존중 학습", "성적 자기결정권 이해", "2차 가해 예방 원칙"],
    intro: "성적 자기결정권, 동의와 경계, 인지왜곡 점검, 재범 위험 환경 차단을 학습합니다.",
  },
  {
    slug: "digital-sexual-crime-prevention", kw: "디지털성범죄", path: "디지털성범죄",
    topics: ["불법촬영 재범방지교육", "디지털 동의와 경계 이해", "위험 계정·채팅방 관리"],
    intro: "동의 없는 촬영·저장·유포의 피해를 이해하고 계정·기기 관리 계획을 세웁니다.",
  },
  {
    slug: "prostitution-prevention", kw: "성매매", path: "성매매",
    topics: ["검색·앱·연락 단계 차단", "고위험 상황별 대처계획", "디지털 접근환경 정리"],
    intro: "스트레스·음주·야간 스마트폰 등 위험 상황을 점검하고 접근경로 차단을 계획합니다.",
  },
  {
    slug: "drug-addiction-relapse-prevention", kw: "마약", path: "마약",
    topics: ["재사용 고위험 상황 점검", "갈망 대처 행동 학습", "회복 지지체계 정리"],
    intro: "재사용을 부르는 사람·장소·감정을 점검하고 갈망 대처와 지지체계를 정리합니다.",
    column: { title: "마약 재발방지계획", href: "/columns/drug-relapse-prevention-plan/", d1: "재사용 위험상황 정리법", d2: "재발방지계획 작성 기준" },
  },
  {
    slug: "gambling-relapse-prevention", kw: "도박", path: "도박",
    topics: ["도박중독 재발방지교육", "손실 추격·통제 착각 점검", "온라인 도박 접근 차단"],
    intro: "손실 추격과 통제 착각을 점검하고 계좌·휴대폰·도박 접근 차단 계획을 세웁니다.",
    column: { title: "도박 인지왜곡과 재발방지", href: "/columns/gambling-cognitive-distortions-relapse-prevention/", d1: "손실 추격과 통제 착각", d2: "재발방지 실천 방법" },
  },
  {
    slug: "gambling-venue-prevention", kw: "도박장개설", path: "도박장개설",
    topics: ["도박장 개설과 가담 책임", "고수익 제안 거절 연습", "합법적 경제활동 계획"],
    intro: "도박장 개설·가담 책임과 이용자 피해를 이해하고 불법 제안 거절 기준을 세웁니다.",
  },
  {
    slug: "fraud-prevention", kw: "사기", path: "사기",
    topics: ["무리한 약속과 합리화 점검", "거래 기록·문서 관리 기준", "피해 회복 이행 계획"],
    intro: "금전 거래 전 설명·확인 의무와 자기합리화를 점검하고 피해 회복 계획을 세웁니다.",
  },
  {
    slug: "voice-phishing-prevention", kw: "보이스피싱", path: "보이스피싱",
    topics: ["현금수거·계좌 제공 책임", "고수익 제안 위험 신호", "범죄 제안 거절과 신고"],
    intro: "현금수거·계좌 제공의 법적 책임을 이해하고 범죄 제안 거절과 신고 기준을 세웁니다.",
  },
  {
    slug: "property-crime-prevention", kw: "재산범죄", path: "재산범죄",
    topics: ["절도·횡령·손괴의 차이", "피해자의 손실과 신뢰 훼손", "합법적 대안 선택 훈련"],
    intro: "절도·횡령·재물손괴의 책임과 피해를 이해하고 합리화 사고와 대안 행동을 점검합니다.",
  },
  {
    slug: "corporate-crime-prevention", kw: "기업범죄", path: "기업범죄",
    topics: ["횡령·배임 재범방지교육", "부정행위 삼각형 이해", "준법경영과 내부통제"],
    intro: "횡령·배임·담합의 업무상 책임과 내부통제를 점검하고 30일 준법 실천계획을 세웁니다.",
  },
  {
    slug: "digital-crime-prevention", kw: "디지털범죄", path: "디지털범죄",
    topics: ["해킹·개인정보 침해 교육", "익명성과 책임 회피 점검", "위험 계정·사이트 관리"],
    intro: "해킹·무단침입·개인정보 침해의 피해와 책임을 이해하고 디지털 사용 계획을 세웁니다.",
  },
  {
    slug: "defamation-insult-prevention", kw: "명예훼손", path: "명예훼손",
    topics: ["악플·모욕 재범방지교육", "게시 전 확인 기준 세우기", "삭제·정정·사과 절차"],
    intro: "사실 주장과 의견의 차이, 게시 전 확인 기준, 삭제·사과 절차를 온라인으로 학습합니다.",
  },
  {
    slug: "violence-prevention", kw: "폭행", path: "폭행",
    topics: ["폭력범죄 재범방지교육", "분노와 충동의 초기 신호", "비폭력적 의사표현 연습"],
    intro: "분노 신호와 적대적 해석을 점검하고 STOP 기술과 타임아웃, 비폭력 표현을 익힙니다.",
  },
  {
    slug: "domestic-violence-prevention", kw: "가정폭력", path: "가정폭력",
    topics: ["폭력의 순환고리 이해", "가족에게 미치는 피해 인식", "비폭력적 갈등 해결 학습"],
    intro: "가정폭력의 유형과 반복 위험을 이해하고 분노조절과 존중하는 의사소통을 학습합니다.",
  },
  {
    slug: "school-violence-prevention", kw: "학교폭력", path: "학교폭력",
    topics: ["장난과 학교폭력의 차이", "사이버폭력 예방 학습", "건강한 갈등 해결 연습"],
    intro: "신체·언어·사이버폭력과 따돌림의 책임을 이해하고 건강한 갈등 해결 방법을 익힙니다.",
  },
  {
    slug: "obstruction-public-duty-prevention", kw: "공무집행방해", path: "공무집행방해",
    topics: ["정당한 항의와 폭행의 구분", "현장 갈등 확대 과정 점검", "비폭력적 의사표현 연습"],
    intro: "정당한 항의와 폭행·협박의 차이, 현장 갈등이 커지는 과정, 비폭력 표현을 학습합니다.",
  },
  {
    slug: "legal-compliance-awareness", kw: "준법의식", path: "준법의식", education: "준법의식 교육",
    topics: ["예외 만들기 사고 점검", "위법행위의 책임 이해", "생활 속 준법 실천계획"],
    intro: "'이번만 괜찮다'는 예외 사고와 위법행위의 책임을 점검하고 준법 실천계획을 세웁니다.",
    column: { title: "준법의식 교육 안내", href: "/columns/legal-compliance-education/", d1: "준법의식 교육 내용", d2: "형사사건 이후 준비" },
  },
];

// Keyword stems the Naver campaign already uses for each ad group (kept as reference only; the
// Google account's existing keywords, match types and negatives are not changed by this file).
export function groupKeywords(course, type) {
  const k = course.kw;
  if (course.slug === "legal-compliance-awareness") {
    return type === "education" ? ["준법의식교육", "준법교육", "준법의식온라인교육"] : ["준법의식교육수료증", "준법교육수료증", "준법의식수료증", "준법의식교육이수증"];
  }
  return type === "education"
    ? [`${k}재범방지교육`, `${k}재발방지교육`, `${k}재범예방교육`, `${k}온라인교육`]
    : [`${k}재범방지교육수료증`, `${k}교육수료증`, `${k}수료증`, `${k}교육이수증`];
}

export const banned = [
  /감형/, /기소유예\s*(보장|확정|가능)/, /집행유예/, /선처/, /벌금\s*(감소|감경)/, /보장/, /확정/,
  /법원\s*(인정|공식|지정|인증)/, /공식\s*(기관|인증)/, /국가\s*(공인|자격|기관)/, /정부\s*(인증|지정)/,
  /국내\s*최대/, /1위/, /최고/, /100%/, /무조건/, /시험평가|시험 응시/, /수강\s*없이/,
  /!/,
];

// "즉시/바로 발급" may appear only together with the condition that earns it (수강·수료).
export function issuesWithoutCondition(text) {
  return /(즉시|바로)\s*발급/.test(text) && !/수강|수료 후|수료요건/.test(text);
}
