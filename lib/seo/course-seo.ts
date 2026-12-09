// Search titles and descriptions for public course pages, one per course.
// Wording must match what the course page shows (learning points, case types, issued documents).
// Do not claim features the site does not have (for example exams or a separate impulse-control course).
// A course without an entry falls back to course.seo in lib/course/platform-courses.ts.
export type CourseSeo = { title: string; description: string };

const brand = "리셋 재범방지교육센터";

export const courseSeo: Record<string, CourseSeo> = {
  "dui-prevention": {
    title: `음주운전 재범방지·예방교육 온라인 과정·양형자료 | ${brand}`,
    description: "음주운전 재범방지·예방교육 온라인 과정. 차량 이용 차단·대리운전 계획을 세우고 이수 후 수료증·재발방지계획서·서약서를 받습니다.",
  },
  "hangover-driving-prevention": {
    title: `숙취운전 재발방지교육 온라인 과정 | ${brand}`,
    description: "숙취운전 재발방지교육 온라인 과정. 다음 날 운전 위험과 운전 금지 시간을 점검하고 수료증·재발방지계획서를 받습니다.",
  },
  "unlicensed-driving-prevention": {
    title: `무면허운전 재범방지교육 온라인 과정·수료증 | ${brand}`,
    description: "무면허운전 교육 온라인 과정. 면허 정지·취소 기간 확인과 차량 접근 차단 계획을 세우고 수료증·재범방지계획서를 받습니다.",
  },
  "reckless-retaliatory-driving-prevention": {
    title: `난폭운전·보복운전 재범방지교육 온라인 과정 | ${brand}`,
    description: "난폭·보복운전 재범방지교육. 도로 위 자극이 분노로 이어지는 과정을 점검하고 감속·차간거리·회피 중심 운전 기준을 세웁니다.",
  },
  "sexual-offense-prevention": {
    title: `성범죄·성폭력 재범방지교육 온라인 과정·수료증 | ${brand}`,
    description: "성범죄·성폭력 재범방지교육 온라인 과정. 동의와 경계, 인지왜곡을 점검하고 수료증·재범방지계획서를, 심화과정은 이수증을 받습니다.",
  },
  "digital-sexual-crime-prevention": {
    title: `디지털성범죄 재범방지교육·양형자료(불법촬영) | ${brand}`,
    description: "불법촬영·유포·딥페이크 등 디지털성범죄 재범방지교육. 위험 계정 관리 계획을 세우고 수료증·재범방지계획서 등 양형자료를 준비합니다.",
  },
  "prostitution-prevention": {
    title: `성매매 재범방지교육 온라인 과정 | ${brand}`,
    description: "성매매 재범방지교육 온라인 과정. 검색·앱·연락 단계의 행동을 점검하고 상황별 대처계획과 수료증·재발방지계획서를 준비합니다.",
  },
  "drug-addiction-relapse-prevention": {
    title: `마약 재범방지교육 온라인 과정·수료증·이수증 | ${brand}`,
    description: "마약 재범방지교육 온라인 과정. 재사용 고위험 상황과 갈망을 점검하고 수료증을, 심화과정은 인지행동기반 교육 이수증을 받습니다.",
  },
  "gambling-relapse-prevention": {
    title: `도박중독 재발방지교육(불법·온라인도박) | ${brand}`,
    description: "도박중독 재발방지교육 온라인 과정. 손실 추격·통제 착각을 이해하고 도박 접근 차단과 계좌·카드 관리 계획을 세웁니다.",
  },
  "gambling-venue-prevention": {
    title: `도박장개설죄 재범방지교육 온라인 과정 | ${brand}`,
    description: "도박장개설죄 재범방지교육 온라인 과정. 도박장 개설·운영의 법적 책임과 피해를 이해하고 30일 실천계획을 세웁니다.",
  },
  "fraud-prevention": {
    title: `사기 재범방지교육(투자·차용·보험사기) | ${brand}`,
    description: "투자·차용·보험·중고거래사기 등 사기 재범방지교육. 자기합리화 사고를 점검하고 피해 회복 이행계획과 거래 기준을 세웁니다.",
  },
  "voice-phishing-prevention": {
    title: `보이스피싱 재범방지교육 온라인 과정 | ${brand}`,
    description: "현금수거책·계좌대여 등 보이스피싱 가담의 책임을 이해하고 거절·신고 기준을 세우는 교육. 이수 후 수료증·재범방지계획서를 받습니다.",
  },
  "property-crime-prevention": {
    title: `재산범죄 재범방지교육(절도·횡령·재물손괴) | ${brand}`,
    description: "절도·횡령·재물손괴 등 재산범죄 재범방지교육. 반복 위험요인과 인지왜곡을 점검하고 대안 행동과 30일 실천계획을 세웁니다.",
  },
  "corporate-crime-prevention": {
    title: `기업범죄 재범방지교육(업무상횡령·배임·담합) | ${brand}`,
    description: "업무상횡령·배임·담합 등 기업범죄 재범방지교육. 조직·사회에 미치는 피해를 이해하고 반복 위험요인을 점검해 실천계획을 세웁니다.",
  },
  "digital-crime-prevention": {
    title: `디지털범죄 재범방지교육(해킹·개인정보 침해) | ${brand}`,
    description: "해킹·무단침입·개인정보 침해 등 디지털범죄 재범방지교육. 익명성 뒤의 정당화 사고와 디지털 사용환경을 점검합니다.",
  },
  "defamation-insult-prevention": {
    title: `악플·모욕·명예훼손 재범방지교육 온라인 과정 | ${brand}`,
    description: "악플·모욕·명예훼손 재범방지교육. 게시 전 확인 기준과 삭제·정정·사과 절차, 2차 피해 방지 원칙을 정리합니다.",
  },
  "violence-prevention": {
    title: `폭력범죄 재범방지교육(폭행·상해·협박) | ${brand}`,
    description: "폭행·상해·협박 사건 이후 분노 신호와 적대적 해석을 점검하고 STOP 기술·타임아웃을 익히는 폭력범죄 재범방지교육입니다.",
  },
  "domestic-violence-prevention": {
    title: `가정폭력 재발방지교육 온라인 과정 | ${brand}`,
    description: "가정폭력 재발방지교육 온라인 과정. 신체적·정서적·경제적 폭력의 피해를 이해하고 대안 행동과 30일 실천계획을 세웁니다.",
  },
  "school-violence-prevention": {
    title: `학교폭력 재발방지교육 온라인 과정 | ${brand}`,
    description: "학교폭력 재발방지교육 온라인 과정. 신체·언어·사이버폭력과 따돌림의 피해와 책임을 이해하고 대안 행동 계획을 세웁니다.",
  },
  "obstruction-public-duty-prevention": {
    title: `공무집행방해 재범방지교육 온라인 과정 | ${brand}`,
    description: "공무집행방해 재범방지교육 온라인 과정. 법적 책임과 반복 위험요인을 점검하고 STOP 기법과 30일 실천계획을 세웁니다.",
  },
  "legal-compliance-awareness": {
    title: `준법의식 교육 온라인 과정·수료증 | ${brand}`,
    description: "준법의식 교육 온라인 과정. '이번만 괜찮다'는 예외 사고를 점검하고 멈춤·확인 절차와 준법 실천계획을 세웁니다. 수료증 제공.",
  },
};

export function getCourseSeo(course: { slug: string; seo: CourseSeo }): CourseSeo {
  return courseSeo[course.slug] ?? course.seo;
}
