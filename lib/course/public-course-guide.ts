type PublicCourseGuide = {
  tooltip: string;
  displayName?: string;
  caseTypes?: readonly [string, ...string[]];
};

// Link destinations and official course names come from the existing catalog.
export const publicCourseGuide: Partial<Record<string, PublicCourseGuide>> = {
  dui: { tooltip: "음주운전 재범방지교육" },
  "fraud-prevention": {
    tooltip: "투자사기·차용사기·보험사기 등 사기범죄 재범방지교육",
    caseTypes: ["투자사기", "차용사기", "보험사기", "거래사기", "온라인 중고거래사기"],
  },
  "violence-prevention": {
    tooltip: "폭행·상해·협박 등 폭력범죄 재범방지교육",
    caseTypes: ["폭행", "상해", "협박"],
  },
  "gambling-relapse-prevention": {
    tooltip: "불법도박·온라인도박 등 도박중독 재발방지교육",
    caseTypes: ["불법 스포츠도박", "온라인도박", "사설 온라인 카지노", "바카라", "홀덤 관련 도박"],
  },
  "sexual-offense-prevention": {
    tooltip: "강제추행·강간·준강간 등 성범죄 재범방지교육",
    caseTypes: ["강제추행", "강간", "준강간", "준강제추행"],
  },
  "prostitution-prevention": { tooltip: "성매매 재범방지교육" },
  "drug-rehab-prevention": { tooltip: "마약중독 재범방지교육" },
  "digital-crime": {
    tooltip: "해킹·개인정보 침해 등 디지털범죄 재범방지교육",
    caseTypes: ["해킹", "정보통신망 무단침입", "개인정보 침해", "컴퓨터등사용사기", "불법 계정 접근"],
  },
  "reckless-retaliatory-driving-prevention": { tooltip: "난폭·보복운전 재범방지교육" },
  "defamation-insult-prevention": { tooltip: "악플·모욕·명예훼손 예방교육" },
  "unlicensed-driving-prevention": { tooltip: "무면허운전 재범방지교육" },
  "hangover-driving-prevention": { tooltip: "숙취운전 재범방지교육" },
  "voice-phishing-prevention": { tooltip: "보이스피싱 재범방지교육" },
  "digital-sexual-crime-prevention": {
    tooltip: "카촬죄·불법촬영물 유포·딥페이크 등 디지털성범죄 재범방지교육",
    caseTypes: ["카메라등이용촬영죄(카촬죄)", "불법촬영물 유포", "불법촬영물 소지·저장·시청", "딥페이크 성범죄", "허위영상물 제작·유포"],
  },
  "legal-compliance-awareness": { displayName: "준법의식 교육", tooltip: "준법의식 교육" },
  "obstruction-public-duty-prevention": { tooltip: "공무집행방해 재범방지교육" },
  "gambling-venue-prevention": { tooltip: "도박장개설죄 재범방지교육" },
  "corporate-crime-prevention": {
    displayName: "기업범죄",
    tooltip: "횡령·배임·담합 등 기업범죄 재범방지교육",
    caseTypes: ["업무상횡령", "업무상배임", "횡령", "배임", "담합"],
  },
  "property-crime-prevention": {
    tooltip: "절도·횡령·재물손괴 등 재산범죄 재범방지교육",
    caseTypes: ["절도", "사기", "횡령", "배임", "장물 관련 범죄", "재물손괴"],
  },
  "school-violence-prevention": {
    tooltip: "집단따돌림·사이버폭력 등 학교폭력 재범방지교육",
    caseTypes: ["신체폭력", "언어폭력", "집단따돌림", "사이버폭력"],
  },
  "domestic-violence-prevention": {
    tooltip: "폭행·협박 등 가정폭력 재범방지교육",
    caseTypes: ["폭행", "협박", "신체적 폭력", "정서적 폭력", "경제적 폭력", "성적 폭력"],
  },
};

// Visible two-line label of a course icon on the main page (PC grid and mobile grid):
// the case type on the first line and the course's own education name on the second,
// both taken from the catalog title ("음주운전 재범방지교육", "도박중독 재발방지교육").
// A course whose title is not a 재범방지/재발방지 education (준법의식 교육) keeps its own name.
export function homeCourseIconLabel(course: { id: string; title: string; shortTitle: string }): { name: string; kind: string | null } {
  const name = publicCourseGuide[course.id]?.displayName ?? course.shortTitle;
  const kind = course.title.match(/(재범방지교육|재발방지교육)$/)?.[1] ?? null;
  return { name, kind };
}
