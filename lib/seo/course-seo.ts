// Search titles and descriptions for public course pages, one per course.
// Wording must match what the course page shows (learning points, case types, issued documents).
// Do not claim features the site does not have (for example exams or a separate impulse-control course).
// A course without an entry falls back to course.seo in lib/course/platform-courses.ts.
//
// Naver Ads (faq/1429, notice/22263): ad relevance is scored from the text the Ads-Naver robot
// reads on the keyword's connected URL. Each title names the page topic once ("○○ 재범방지교육"
// and "수료증"), stays unique, and fits the 40-character limit in test/seo-meta-length.test.mjs.
export type CourseSeo = { title: string; description: string };

const brand = "리셋 재범방지교육센터";

export const courseSeo: Record<string, CourseSeo> = {
  "dui-prevention": {
    title: `음주운전 재범방지교육·수료증 발급 | ${brand}`,
    description: "음주운전 사건 당사자를 위한 온라인 재범방지교육. 모든 강의 수강 후 수료증이 바로 발급되고 재발방지계획서·서약서를 준비합니다.",
  },
  "hangover-driving-prevention": {
    title: `숙취운전 재범방지·재발방지교육 수료증 | ${brand}`,
    description: "숙취운전 사건 재범방지교육. 음주 다음 날 운전 금지 시간을 정하고, 수료요건 충족 후 수료증·재발방지계획서를 받습니다.",
  },
  "unlicensed-driving-prevention": {
    title: `무면허운전 재범방지교육·수료증 발급 | ${brand}`,
    description: "무면허운전 재범방지교육 온라인 과정. 면허상태 확인·차량 접근 차단 계획을 세우고 수강 완료 후 수료증을 바로 발급합니다.",
  },
  "reckless-retaliatory-driving-prevention": {
    title: `난폭·보복운전 재범방지교육·수료증 발급 | ${brand}`,
    description: "난폭운전·보복운전 재범방지교육. 운전 중 분노 반응을 점검하고 모든 강의 수강 후 수료증과 재범방지계획서를 받습니다.",
  },
  "sexual-offense-prevention": {
    title: `성범죄·성폭력 재범방지교육·수료증 발급 | ${brand}`,
    description: "강제추행·성폭력 등 성범죄 재범방지교육. 동의와 경계를 점검하고 수료 후 수료증을, 심화과정은 이수증·상세내역서를 받습니다.",
  },
  "digital-sexual-crime-prevention": {
    title: `디지털성범죄(불법촬영) 재범방지교육·수료증 | ${brand}`,
    description: "불법촬영·유포·딥페이크 등 디지털성범죄 재범방지교육. 수료요건 충족 후 수료증이 발급되고 발급번호로 진위확인이 됩니다.",
  },
  "prostitution-prevention": {
    title: `성매매 재범방지교육·수료증 발급 | ${brand}`,
    description: "성매매 사건 재범방지교육 온라인 과정. 검색·앱·연락 단계의 위험행동을 점검하고 수강 완료 후 수료증·재발방지계획서를 받습니다.",
  },
  "drug-addiction-relapse-prevention": {
    title: `마약 재범방지교육·수료증·이수증 발급 | ${brand}`,
    description: "마약류 사건 재범방지교육. 재사용 고위험 상황과 갈망을 점검하고 수료 후 수료증을, 심화과정은 인지행동기반 교육 이수증을 받습니다.",
  },
  "gambling-relapse-prevention": {
    title: `도박 재범방지·재발방지교육 수료증 발급 | ${brand}`,
    description: "불법·온라인도박 사건 재범방지교육. 손실 추격과 도박 접근 차단 계획을 다루고 수료요건 충족 후 도박중독 재발방지교육 수료증을 받습니다.",
  },
  "gambling-venue-prevention": {
    title: `도박장개설죄 재범방지교육·수료증 발급 | ${brand}`,
    description: "도박장·도박공간 개설과 도박사이트 운영 사건 재범방지교육. 법적 책임과 피해를 이해하고 수강 완료 후 수료증을 받습니다.",
  },
  "fraud-prevention": {
    title: `사기 재범방지교육(사기죄)·수료증 발급 | ${brand}`,
    description: "투자·차용·보험·중고거래사기 등 사기 재범방지교육. 자기합리화 사고와 피해 회복 계획을 다루고 수료 후 수료증을 받습니다.",
  },
  "voice-phishing-prevention": {
    title: `보이스피싱 재범방지교육·수료증 발급 | ${brand}`,
    description: "현금수거·계좌 제공 등 보이스피싱 가담 사건 재범방지교육. 거절·신고 기준을 세우고 수강 완료 후 수료증·재범방지계획서를 받습니다.",
  },
  "property-crime-prevention": {
    title: `재산범죄(절도·횡령) 재범방지교육·수료증 | ${brand}`,
    description: "절도·횡령·재물손괴 등 재산범죄 재범방지교육. 반복 위험요인과 인지왜곡을 점검하고 수료요건 충족 후 수료증을 받습니다.",
  },
  "corporate-crime-prevention": {
    title: `기업범죄(횡령·배임) 재범방지교육·수료증 | ${brand}`,
    description: "업무상횡령·배임·담합 등 기업범죄 재범방지교육. 업무상 책임과 내부통제를 점검하고 수강 완료 후 수료증·실천계획서를 받습니다.",
  },
  "digital-crime-prevention": {
    title: `디지털·사이버범죄 재범방지교육·수료증 | ${brand}`,
    description: "해킹·무단침입·개인정보 침해 등 디지털(사이버)범죄 재범방지교육. 사용환경을 점검하고 수료 후 수료증을 받습니다.",
  },
  "defamation-insult-prevention": {
    title: `명예훼손·모욕 재범방지교육·수료증 발급 | ${brand}`,
    description: "악플·모욕·명예훼손 사건 재범방지교육. 게시 전 확인 기준과 삭제·사과 절차를 정리하고 수강 완료 후 수료증을 받습니다.",
  },
  "violence-prevention": {
    title: `폭행·폭력범죄 재범방지교육·수료증 발급 | ${brand}`,
    description: "폭행·상해·협박 사건 재범방지교육. 분노 신호와 적대적 해석을 점검하고 모든 강의 수강 후 폭력범죄 재범방지교육 수료증을 받습니다.",
  },
  "domestic-violence-prevention": {
    title: `가정폭력 재범방지·재발방지교육 수료증 | ${brand}`,
    description: "가정폭력 사건 재범방지교육 온라인 과정. 신체적·정서적·경제적 폭력의 피해를 이해하고 수료 후 수료증·실천계획서를 받습니다.",
  },
  "school-violence-prevention": {
    title: `학교폭력 재범방지·재발방지교육 수료증 | ${brand}`,
    description: "학교폭력 사건 재범방지교육 온라인 과정. 신체·언어·사이버폭력과 따돌림의 책임을 이해하고 수강 완료 후 수료증을 받습니다.",
  },
  "obstruction-public-duty-prevention": {
    title: `공무집행방해 재범방지교육·수료증 발급 | ${brand}`,
    description: "공무집행방해 사건 재범방지교육 온라인 과정. 법적 책임과 반복 위험요인을 점검하고 수료요건 충족 후 수료증을 받습니다.",
  },
  "legal-compliance-awareness": {
    title: `준법의식 교육·준법교육 수료증 발급 | ${brand}`,
    description: "형사사건 이후 준법의식 교육 온라인 과정. '이번만 괜찮다'는 예외 사고를 점검하고 수강 완료 후 준법의식 교육 수료증을 받습니다.",
  },
};

export function getCourseSeo(course: { slug: string; seo: CourseSeo }): CourseSeo {
  return courseSeo[course.slug] ?? course.seo;
}

// Case types named in the certificate guide on each course page ("○○ 사건 당사자").
// They repeat the case types the course already teaches (lib/course/public-course-guide.ts,
// lib/course/platform-courses.ts); do not add offences the course does not cover.
export const courseCaseLabel: Record<string, string> = {
  "dui-prevention": "음주운전",
  "hangover-driving-prevention": "숙취운전",
  "unlicensed-driving-prevention": "무면허운전",
  "reckless-retaliatory-driving-prevention": "난폭운전·보복운전",
  "sexual-offense-prevention": "강제추행(성추행)·강간(성폭행) 등 성범죄·성폭력",
  "digital-sexual-crime-prevention": "불법촬영(카메라등이용촬영)·유포·딥페이크 등 디지털성범죄",
  "prostitution-prevention": "성매매",
  "drug-addiction-relapse-prevention": "마약류",
  "gambling-relapse-prevention": "불법 스포츠도박·온라인도박 등 도박",
  "gambling-venue-prevention": "도박장·도박공간 개설과 도박사이트 운영",
  "fraud-prevention": "투자·차용·보험·중고거래사기 등 사기",
  "voice-phishing-prevention": "현금수거·계좌 제공 등 보이스피싱",
  "property-crime-prevention": "절도·횡령·재물손괴 등 재산범죄",
  "corporate-crime-prevention": "업무상횡령·배임·담합 등 기업범죄",
  "digital-crime-prevention": "해킹·정보통신망 침입·개인정보 침해 등 디지털(사이버)범죄",
  "defamation-insult-prevention": "악플·모욕·명예훼손",
  "violence-prevention": "폭행·상해·협박 등 폭력범죄",
  "domestic-violence-prevention": "가정폭력",
  "school-violence-prevention": "학교폭력",
  "obstruction-public-duty-prevention": "공무집행방해",
};

// Courses whose offence has a separate statutory traffic-safety course (도로교통공단).
export const drivingCourseSlugs = new Set([
  "dui-prevention",
  "hangover-driving-prevention",
  "unlicensed-driving-prevention",
  "reckless-retaliatory-driving-prevention",
]);
