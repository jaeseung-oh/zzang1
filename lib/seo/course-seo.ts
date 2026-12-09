// Search titles and descriptions for public course pages, one per course.
// Wording must match what the course page shows (learning points, case types, issued documents).
// Do not claim features the site does not have (for example exams or a separate impulse-control course).
// A course without an entry falls back to course.seo in lib/course/platform-courses.ts.
export type CourseSeo = { title: string; description: string };

const brand = "리셋 재범방지교육센터";

export const courseSeo: Record<string, CourseSeo> = {
  "dui-prevention": {
    title: `음주운전 재범방지·예방교육 온라인 과정·양형자료 | ${brand}`,
    description: "온라인으로 수강하는 음주운전 재범방지·예방교육입니다. 음주 예정일 차량 이용 차단, 대리운전·대중교통 계획, 숙취운전 예방까지 재발방지계획으로 정리하고 이수 후 수료증·재발방지계획서·실천계획서·서약서를 받습니다.",
  },
  "hangover-driving-prevention": {
    title: `숙취운전 재발방지교육 온라인 과정 | ${brand}`,
    description: "전날 음주량과 다음 날 운전 위험을 점검하고 운전 금지 시간, 차량 열쇠 관리, 대체 이동수단 계획을 세우는 숙취운전 재발방지교육입니다. 수료증과 재발방지계획서를 제공합니다.",
  },
  "unlicensed-driving-prevention": {
    title: `무면허운전 재범방지교육 온라인 과정·수료증 | ${brand}`,
    description: "면허 정지·취소 기간 확인, 운전 충동이 생기는 상황 점검, 차량 접근 차단과 이동 대안 계획을 다루는 무면허운전 교육입니다. 온라인으로 수강하고 이수 후 수료증·재범방지계획서·서약서를 받습니다.",
  },
  "reckless-retaliatory-driving-prevention": {
    title: `난폭운전·보복운전 재범방지교육 온라인 과정 | ${brand}`,
    description: "끼어들기·경적 등 도로 위 자극이 분노와 위험행동으로 이어지는 과정을 점검하고 감속·차간거리·회피 중심의 안전운전 기준을 세우는 난폭·보복운전 재범방지교육입니다.",
  },
  "sexual-offense-prevention": {
    title: `성범죄·성폭력 재범방지교육 온라인 과정·수료증 | ${brand}`,
    description: "강제추행·강간·준강간 등 성폭력 사건 이후 동의와 경계, 권리의식과 인지왜곡, 음주 등 위험 상황을 점검하는 성범죄 재범방지교육입니다. 이수 후 수료증과 재범방지계획서를, 심화과정은 인지행동기반 교육 이수증을 추가로 받습니다.",
  },
  "digital-sexual-crime-prevention": {
    title: `디지털성범죄 재범방지교육·양형자료(불법촬영·딥페이크) | ${brand}`,
    description: "불법촬영·유포·소지·시청, 딥페이크 등 디지털성범죄의 피해 영향과 책임을 이해하고 위험 계정·채팅방 관리와 재범방지계획을 세웁니다. 수료증·재범방지계획서 등 제출용 양형자료를 준비하는 온라인 교육입니다.",
  },
  "prostitution-prevention": {
    title: `성매매 재범방지교육 온라인 과정 | ${brand}`,
    description: "성매매로 이어지는 검색·앱 사용·연락·이동·결제 단계의 행동을 점검하고 스트레스·음주·외로움 등 상황별 대처계획과 디지털 접근환경 정리를 다루는 성매매 재범방지교육입니다.",
  },
  "drug-addiction-relapse-prevention": {
    title: `마약 재범방지교육 온라인 과정·수료증·이수증 | ${brand}`,
    description: "마약류 사용의 위험과 재사용을 부르는 자동사고, 갈망이 생기는 고위험 상황, 보호요인을 점검하는 마약 재범방지교육입니다. 이수 후 수료증을, 심화과정은 인지행동기반 재범방지교육 이수증과 교육이수 상세내역서를 받습니다.",
  },
  "gambling-relapse-prevention": {
    title: `도박중독 재발방지교육(불법·온라인도박) 온라인 과정 | ${brand}`,
    description: "손실 추격과 통제 착각, 한방 사고 등 도박이 반복되는 원리를 이해하고 온라인 도박 접근 차단, 계좌·카드·휴대폰 관리 계획을 세우는 도박중독 재발방지교육입니다.",
  },
  "gambling-venue-prevention": {
    title: `도박장개설죄 재범방지교육 온라인 과정 | ${brand}`,
    description: "도박장 개설·운영과 관련된 법적 책임과 피해 영향을 이해하고 반복 위험요인과 인지왜곡을 점검해 30일 실천계획으로 정리하는 도박장개설죄 재범방지교육입니다.",
  },
  "fraud-prevention": {
    title: `사기 재범방지교육(투자·차용·보험사기) 온라인 과정 | ${brand}`,
    description: "투자사기·차용사기·보험사기·중고거래사기 등 사건 이후 금전 거래의 책임 구조와 자기합리화 사고를 점검하고 피해 회복 이행계획과 거래 기준을 세우는 사기 재범방지교육입니다.",
  },
  "voice-phishing-prevention": {
    title: `보이스피싱 재범방지교육 온라인 과정(현금수거책·계좌대여) | ${brand}`,
    description: "현금수거책·전달책·계좌대여 등 보이스피싱 가담 유형의 법적 책임과 피해 영향을 이해하고 고수익 제안을 거절·신고하는 기준을 세우는 보이스피싱 교육입니다. 이수 후 수료증과 재범방지계획서를 받습니다.",
  },
  "property-crime-prevention": {
    title: `재산범죄 재범방지교육(절도·횡령·재물손괴) | ${brand}`,
    description: "절도·횡령·배임·재물손괴 등 재산범죄의 법적 책임과 피해 영향을 이해하고 반복 위험요인과 인지왜곡을 점검해 대안 행동과 30일 실천계획을 세우는 온라인 교육입니다.",
  },
  "corporate-crime-prevention": {
    title: `기업범죄 재범방지교육(업무상횡령·배임·담합) | ${brand}`,
    description: "업무상횡령·배임·담합 등 기업범죄의 법적 책임과 조직·사회에 미치는 피해를 이해하고 반복 위험요인과 인지왜곡을 점검해 실천계획을 세우는 온라인 재범방지교육입니다.",
  },
  "digital-crime-prevention": {
    title: `디지털범죄 재범방지교육(해킹·개인정보 침해) | ${brand}`,
    description: "해킹·정보통신망 무단침입·개인정보 침해·불법 계정 접근 등 디지털범죄의 피해와 책임을 이해하고 익명성 뒤의 정당화 사고와 디지털 사용환경을 점검하는 온라인 교육입니다.",
  },
  "defamation-insult-prevention": {
    title: `악플·모욕·명예훼손 재범방지교육 온라인 과정 | ${brand}`,
    description: "악플·모욕·명예훼손의 책임과 피해 영향을 이해하고 게시물·댓글·메신저 작성 전 확인 기준, 삭제·정정·사과 절차와 2차 피해 방지 원칙을 정리하는 재범방지교육입니다.",
  },
  "violence-prevention": {
    title: `폭력범죄 재범방지교육(폭행·상해·협박) 온라인 과정 | ${brand}`,
    description: "폭행·상해·협박 사건 이후 분노의 초기 신호와 적대적 해석을 점검하고 STOP 행동 기술, 타임아웃, 비폭력적 의사표현을 익히는 폭력범죄 재범방지교육입니다.",
  },
  "domestic-violence-prevention": {
    title: `가정폭력 재발방지교육 온라인 과정 | ${brand}`,
    description: "신체적·정서적·경제적 폭력 등 가정폭력의 유형과 가족에게 미치는 피해를 이해하고 반복 위험요인과 인지왜곡을 점검해 대안 행동과 30일 실천계획을 세우는 온라인 교육입니다.",
  },
  "school-violence-prevention": {
    title: `학교폭력 재발방지교육 온라인 과정 | ${brand}`,
    description: "신체폭력·언어폭력·집단따돌림·사이버폭력 등 학교폭력의 피해 영향과 책임을 이해하고 반복 위험요인을 점검해 대안 행동과 실천계획을 세우는 학교폭력 재발방지교육입니다.",
  },
  "obstruction-public-duty-prevention": {
    title: `공무집행방해 재범방지교육 온라인 과정 | ${brand}`,
    description: "공무집행방해의 법적 책임과 피해 영향을 이해하고 반복 위험요인과 인지왜곡을 점검해 STOP 기법과 30일 실천계획으로 정리하는 온라인 재범방지교육입니다.",
  },
  "legal-compliance-awareness": {
    title: `준법의식 교육 온라인 과정·수료증 | ${brand}`,
    description: "법규 위반으로 이어지는 상황과 '이번만 괜찮다'는 예외 만들기 사고를 점검하고 멈춤·확인 절차와 생활 속 준법 실천계획을 세우는 준법의식 교육입니다. 준법의식 교육 수료증 제공.",
  },
};

export function getCourseSeo(course: { slug: string; seo: CourseSeo }): CourseSeo {
  return courseSeo[course.slug] ?? course.seo;
}
