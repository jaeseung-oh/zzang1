import type { StoredUserProfile } from "@/lib/firebase/user-profile";


function firstNonEmptyIdentityText(...values: unknown[]) {
  const stack = [...values];
  while (stack.length) {
    const value = stack.shift();
    if (Array.isArray(value)) {
      stack.unshift(...value);
      continue;
    }
    const text = String(value ?? "").trim();
    if (text) return text;
  }
  return "";
}

function getProfileBirthDate(profile: StoredUserProfile | null) {
  return firstNonEmptyIdentityText(
    profile?.dateOfBirth,
    profile?.birthDate,
    profile?.certificateIdentity?.dateOfBirth,
  );
}

function getProfileDisplayName(profile: StoredUserProfile | null) {
  return firstNonEmptyIdentityText(
    profile?.certificateIdentity?.realName,
    profile?.realName,
    profile?.fullName,
  );
}

export type PreventionDocumentCategory = "dui" | "violence" | "gambling" | "sexual-offense" | "drug" | "digital-crime" | "digital-sexual-crime" | "prostitution" | "fraud" | "voice-phishing" | "unlicensed-driving" | "hangover-driving" | "gambling-venue" | "corporate-crime" | "obstruction-public-duty" | "reckless-retaliatory-driving" | "defamation-insult" | "legal-compliance-awareness" | "property-crime" | "school-violence" | "domestic-violence";
export type PreventionDocumentKind = "prevention-plan" | "action-plan" | "pledge" | "reflection-guide" | "education-review";
export type PreventionDocumentType = string;

export type PreventionDocumentDefinition = {
  id: PreventionDocumentType;
  category: PreventionDocumentCategory;
  kind: PreventionDocumentKind;
  title: string;
  description: string;
  advancedOnly?: boolean;
};

export type PreventionDocumentIdentity = {
  name: string;
  birthDate: string;
  phoneNumber: string;
  address: string;
  writtenDate: string;
};

export const DOCUMENTS_PRODUCT_ID = "dui-documents";
export const ADVANCED_PRODUCT_ID = "dui-cbt-advanced";

export const preventionDocumentCategoryLabels: Record<PreventionDocumentCategory, string> = {
  dui: "음주운전 재범방지교육",
  violence: "폭력범죄 재범방지교육",
  gambling: "도박중독 재발방지교육",
  "sexual-offense": "성범죄 재범방지교육",
  drug: "마약중독 재범방지교육",
  "digital-crime": "디지털범죄 재범방지교육",
  "digital-sexual-crime": "디지털성범죄 재범방지교육",
  prostitution: "성매매 재범방지교육",
  fraud: "사기 재범방지교육",
  "voice-phishing": "보이스피싱 재범방지교육",
  "unlicensed-driving": "무면허운전 재범방지교육",
  "hangover-driving": "숙취운전 재발방지교육",
  "obstruction-public-duty": "공무집행방해 재범방지교육",
  "reckless-retaliatory-driving": "난폭·보복운전 재범방지교육",
  "defamation-insult": "악플·모욕·명예훼손 재범방지교육",
  "legal-compliance-awareness": "준법의식 교육",
  "gambling-venue": "도박장개설죄 재범방지교육",
  "corporate-crime": "횡령,배임,담합 등 기업범죄 재범방지교육",
  "property-crime": "재산범죄 재범방지교육",
  "school-violence": "학교폭력 재발방지교육",
  "domestic-violence": "가정폭력 재발방지교육",
};

export const preventionDocumentApplyInfo: Record<PreventionDocumentCategory, { category: string; productId: string }> = {
  dui: { category: "dui", productId: "dui-cbt-basic" },
  violence: { category: "violence-prevention", productId: "violence-basic" },
  gambling: { category: "gambling-relapse-prevention", productId: "gambling-basic" },
  "sexual-offense": { category: "sexual-offense-prevention", productId: "sexual-offense-basic" },
  drug: { category: "drug-rehab-prevention", productId: "drug-addiction-basic" },
  "digital-crime": { category: "digital-crime", productId: "digital-crime-basic" },
  "digital-sexual-crime": { category: "digital-sexual-crime-prevention", productId: "digital-sexual-crime-basic" },
  prostitution: { category: "prostitution-prevention", productId: "prostitution-basic" },
  fraud: { category: "fraud-prevention", productId: "fraud-basic" },
  "voice-phishing": { category: "voice-phishing-prevention", productId: "voice-phishing-basic" },
  "unlicensed-driving": { category: "unlicensed-driving-prevention", productId: "unlicensed-driving-basic" },
  "hangover-driving": { category: "hangover-driving-prevention", productId: "hangover-driving-basic" },
  "obstruction-public-duty": { category: "obstruction-public-duty-prevention", productId: "obstruction-public-duty-basic" },
  "reckless-retaliatory-driving": { category: "reckless-retaliatory-driving-prevention", productId: "reckless-retaliatory-driving-basic" },
  "defamation-insult": { category: "defamation-insult-prevention", productId: "defamation-insult-basic" },
  "legal-compliance-awareness": { category: "legal-compliance-awareness", productId: "legal-compliance-awareness-basic" },
  "gambling-venue": { category: "gambling-venue-prevention", productId: "gambling-venue-basic" },
  "corporate-crime": { category: "corporate-crime-prevention", productId: "corporate-crime-basic" },
  "property-crime": { category: "property-crime-prevention", productId: "property-crime-basic" },
  "school-violence": { category: "school-violence-prevention", productId: "school-violence-basic" },
  "domestic-violence": { category: "domestic-violence-prevention", productId: "domestic-violence-basic" },
};

export const preventionDocuments: PreventionDocumentDefinition[] = [
  { id: "prevention-plan", category: "dui", kind: "prevention-plan", title: "재발방지계획서", description: "음주운전 재발 원인을 점검하고 구체적인 재발방지 계획을 정리하는 작성자료입니다." },
  { id: "drinking-action-plan", category: "dui", kind: "action-plan", title: "음주예방실천계획서", description: "음주 습관과 음주 후 이동 계획을 점검하고 실천 기준을 정리하는 작성자료입니다." },
  { id: "pledge", category: "dui", kind: "pledge", title: "음주운전 재발방지 서약서", description: "음주 후 운전하지 않겠다는 구체적 서약사항을 정리하는 작성자료입니다." },
  { id: "violence-prevention-plan", category: "violence", kind: "prevention-plan", title: "폭력범죄 재범방지계획서", description: "분노·충동·갈등 상황을 점검하고 폭력 행동을 차단하기 위한 계획서입니다." },
  { id: "violence-action-plan", category: "violence", kind: "action-plan", title: "폭력예방 실천계획서", description: "갈등 발생 전후의 멈춤, 거리두기, 비폭력 대화 실천 기준을 정리하는 작성자료입니다." },
  { id: "violence-pledge", category: "violence", kind: "pledge", title: "폭력범죄 재범방지 서약서", description: "신체적·언어적 폭력을 반복하지 않겠다는 구체적 서약사항을 정리하는 작성자료입니다." },
  { id: "gambling-prevention-plan", category: "gambling", kind: "prevention-plan", title: "도박중독 재발방지계획서", description: "도박 충동, 금전 관리, 접근 차단, 회복 지원 계획을 정리하는 작성자료입니다." },
  { id: "gambling-action-plan", category: "gambling", kind: "action-plan", title: "도박예방 실천계획서", description: "도박 접근 경로와 금전 사용을 관리하고 대체 행동을 세우는 실천 자료입니다." },
  { id: "gambling-pledge", category: "gambling", kind: "pledge", title: "도박중독 재발방지 서약서", description: "도박 및 사행성 행위에 다시 접근하지 않기 위한 생활 서약서입니다." },
  { id: "sexual-offense-prevention-plan", category: "sexual-offense", kind: "prevention-plan", title: "성범죄 재범방지계획서", description: "동의·경계·왜곡된 인식·위험 상황을 점검하고 재범방지 계획을 정리하는 작성자료입니다." },
  { id: "sexual-offense-action-plan", category: "sexual-offense", kind: "action-plan", title: "성범죄예방 실천계획서", description: "관계 윤리, 디지털 경계, 위험 상황 회피와 도움 요청 기준을 정리하는 작성자료입니다." },
  { id: "sexual-offense-pledge", category: "sexual-offense", kind: "pledge", title: "성범죄 재범방지 서약서", description: "타인의 성적 자기결정권과 경계를 존중하겠다는 구체적 서약서입니다." },
  { id: "prostitution-prevention-plan", category: "prostitution", kind: "prevention-plan", title: "성매매 재발방지계획서", description: "성매매 행동으로 이어진 위험상황과 접근경로를 점검하고 재발방지 계획을 정리하는 작성자료입니다." },
  { id: "prostitution-action-plan", category: "prostitution", kind: "action-plan", title: "성매매 예방 실천계획서", description: "검색, 앱, 연락처, 음주·숙박 등 위험상황별 차단 기준을 정리하는 실천 자료입니다." },
  { id: "prostitution-pledge", category: "prostitution", kind: "pledge", title: "성매매 재범방지 서약서", description: "성매매 관련 검색·연락·이동·결제를 반복하지 않겠다는 구체적 서약서입니다." },
  { id: "drug-prevention-plan", category: "drug", kind: "prevention-plan", title: "마약범죄 재범방지계획서", description: "마약류 재사용 위험요인, 접근 차단, 치료·상담 연계, 회복 지원체계를 구체적으로 정리하는 작성자료입니다." },
  { id: "drug-pledge", category: "drug", kind: "pledge", title: "마약범죄 재범방지서약서", description: "마약류 구매·보관·사용·관련자 접촉을 중단하고 회복 원칙을 지키겠다는 서약서입니다." },
  { id: "drug-action-plan", category: "drug", kind: "action-plan", title: "마약범죄 재범방지실천계획서", description: "고위험 상황, 갈망, 연락망, 생활 루틴을 관리하기 위한 실행 중심 계획서입니다." },
  { id: "digital-crime-prevention-plan", category: "digital-crime", kind: "prevention-plan", title: "디지털범죄 재발방지계획서", description: "온라인 행동과 위험상황을 돌아보고 같은 행동을 반복하지 않기 위한 계획서입니다." },
  { id: "digital-crime-action-plan", category: "digital-crime", kind: "action-plan", title: "디지털범죄 재범방지 실천계획서", description: "일상에서 바로 실행할 디지털 사용 규칙과 4주 실천계획을 정리하는 자료입니다." },
  { id: "digital-crime-pledge", category: "digital-crime", kind: "pledge", title: "디지털범죄 재범방지 실천서약서", description: "디지털 공간에서 타인의 권리와 안전을 존중하고 같은 행동을 반복하지 않겠다는 서약서입니다." },
  { id: "digital-sexual-crime-prevention-plan", category: "digital-sexual-crime", kind: "prevention-plan", title: "디지털성범죄 재범방지계획서", description: "디지털성범죄 위험요인과 온라인 행동을 점검하고 재범방지 계획을 정리하는 작성자료입니다." },
  { id: "digital-sexual-crime-action-plan", category: "digital-sexual-crime", kind: "action-plan", title: "디지털성범죄 예방 실천계획서", description: "기기, 계정, 채팅방, 피해자 접촉 차단 등 온라인 환경관리 기준을 정리하는 실천 자료입니다." },
  { id: "digital-sexual-crime-pledge", category: "digital-sexual-crime", kind: "pledge", title: "디지털성범죄 재범방지 서약서", description: "동의 없는 촬영·저장·전송·유포를 하지 않고 타인의 권리와 경계를 존중하겠다는 서약서입니다." },
  { id: "fraud-prevention-plan", category: "fraud", kind: "prevention-plan", title: "사기범죄 재범방지계획서", description: "금전 거래와 약속 이행 과정의 위험요인을 점검하고 재범방지 계획을 정리하는 작성자료입니다." },
  { id: "fraud-action-plan", category: "fraud", kind: "action-plan", title: "사기범죄 예방 실천계획서", description: "거래 전 확인, 설명, 문서 관리, 조력자 점검 기준을 정리하는 실천 자료입니다." },
  { id: "fraud-pledge", category: "fraud", kind: "pledge", title: "사기범죄 재범방지 서약서", description: "무리한 약속과 부정확한 설명을 반복하지 않겠다는 구체적 서약서입니다." },
  { id: "voice-phishing-prevention-plan", category: "voice-phishing", kind: "prevention-plan", title: "보이스피싱 재범방지계획서", description: "보이스피싱 범죄 제안과 가담 위험요인을 점검하고 재범방지 계획을 정리하는 작성자료입니다." },
  { id: "voice-phishing-action-plan", category: "voice-phishing", kind: "action-plan", title: "보이스피싱 예방 실천계획서", description: "의심스러운 제안, 금전 전달, 계좌 제공, 연락망 관리 기준을 정리하는 실천 자료입니다." },
  { id: "voice-phishing-pledge", category: "voice-phishing", kind: "pledge", title: "보이스피싱 재범방지 서약서", description: "범죄 제안에 가담하지 않고 고위험 상황에서 즉시 중단·확인·신고하겠다는 서약서입니다." },
  { id: "unlicensed-driving-prevention-plan", category: "unlicensed-driving", kind: "prevention-plan", title: "무면허운전 재범방지계획서", description: "면허 상태 확인, 차량 접근 차단, 대체 이동수단을 정리하는 작성자료입니다." },
  { id: "unlicensed-driving-action-plan", category: "unlicensed-driving", kind: "action-plan", title: "무면허운전 예방 실천계획서", description: "운전 금지 상황과 이동 대안을 구체적으로 정리하는 실천 자료입니다." },
  { id: "unlicensed-driving-pledge", category: "unlicensed-driving", kind: "pledge", title: "무면허운전 재범방지 서약서", description: "면허가 유효하지 않은 상태에서는 운전하지 않겠다는 서약서입니다." },
  { id: "hangover-driving-prevention-plan", category: "hangover-driving", kind: "prevention-plan", title: "숙취운전 재발방지계획서", description: "전날 음주와 다음 날 운전 위험을 점검하고 재발방지 계획을 정리하는 작성자료입니다." },
  { id: "hangover-driving-action-plan", category: "hangover-driving", kind: "action-plan", title: "숙취운전 예방 실천계획서", description: "음주 일정, 귀가 방법, 다음 날 운전 금지 기준을 정리하는 실천 자료입니다." },
  { id: "hangover-driving-pledge", category: "hangover-driving", kind: "pledge", title: "숙취운전 재발방지 서약서", description: "숙취 상태에서 운전하지 않겠다는 구체적 서약서입니다." },
  { id: "gambling-venue-prevention-plan", category: "gambling-venue", kind: "prevention-plan", title: "도박장 개설 재발방지계획서", description: "사건의 원인과 책임, 위험요인 및 재발방지 계획을 정리하는 작성자료입니다." },
  { id: "corporate-crime-prevention-plan", category: "corporate-crime", kind: "prevention-plan", title: "기업범죄 재발방지계획서", description: "사건의 원인과 책임, 위험요인 및 재발방지 계획을 정리하는 작성자료입니다." },
  { id: "obstruction-public-duty-prevention-plan", category: "obstruction-public-duty", kind: "prevention-plan", title: "공무집행방해 재발방지계획서", description: "사건의 판단과 행동, 위험요인 및 구체적인 재발방지 계획을 정리하는 작성자료입니다." },
  { id: "gambling-venue-action-plan", category: "gambling-venue", kind: "action-plan", title: "도박장 개설 재발방지 실천계획서", description: "일상에서 실행할 행동과 점검기준을 정리하는 작성자료입니다." },
  { id: "corporate-crime-action-plan", category: "corporate-crime", kind: "action-plan", title: "기업범죄 재발방지 실천계획서", description: "일상에서 실행할 행동과 점검기준을 정리하는 작성자료입니다." },
  { id: "obstruction-public-duty-action-plan", category: "obstruction-public-duty", kind: "action-plan", title: "공무집행방해 재발방지실천계획서", description: "STOP 기술과 30일 단계별 실천계획을 일상에서 점검하는 작성자료입니다." },
  { id: "gambling-venue-pledge", category: "gambling-venue", kind: "pledge", title: "도박장 개설 재발방지서약서", description: "재발방지를 위해 지속할 행동원칙을 정리하는 서약서입니다." },
  { id: "corporate-crime-pledge", category: "corporate-crime", kind: "pledge", title: "기업범죄 재발방지서약서", description: "재발방지를 위해 지속할 행동원칙을 정리하는 서약서입니다." },
  { id: "obstruction-public-duty-pledge", category: "obstruction-public-duty", kind: "pledge", title: "공무집행방해 재발방지서약서", description: "폭행·협박 없이 적법한 절차와 안전한 의사소통을 실천한다는 서약서입니다." },
  { id: "reckless-retaliatory-driving-prevention-plan", category: "reckless-retaliatory-driving", kind: "prevention-plan", title: "난폭·보복운전 재범방지계획서", description: "운전 중 분노, 위협적 운전, 보복 행동의 위험요인을 점검하고 차단 계획을 정리하는 작성자료입니다." },
  { id: "reckless-retaliatory-driving-action-plan", category: "reckless-retaliatory-driving", kind: "action-plan", title: "난폭·보복운전 예방 실천계획서", description: "도로 위 갈등 상황에서 속도, 거리, 감정 반응을 관리하는 실천 자료입니다." },
  { id: "reckless-retaliatory-driving-pledge", category: "reckless-retaliatory-driving", kind: "pledge", title: "난폭·보복운전 재범방지 서약서", description: "위협 운전과 보복 운전을 반복하지 않겠다는 구체적 서약서입니다." },
  { id: "defamation-insult-prevention-plan", category: "defamation-insult", kind: "prevention-plan", title: "악플·모욕·명예훼손 재범방지계획서", description: "말과 글, 게시물 작성 과정의 위험요인을 점검하고 재범방지 계획을 정리하는 작성자료입니다." },
  { id: "defamation-insult-action-plan", category: "defamation-insult", kind: "action-plan", title: "악플·모욕·명예훼손 예방 실천계획서", description: "온라인·대면 표현 전 확인 기준과 감정 조절 절차를 정리하는 실천 자료입니다." },
  { id: "defamation-insult-pledge", category: "defamation-insult", kind: "pledge", title: "악플·모욕·명예훼손 재범방지 서약서", description: "타인의 명예와 인격권을 침해하는 표현을 반복하지 않겠다는 구체적 서약서입니다." },
  { id: "legal-compliance-awareness-prevention-plan", category: "legal-compliance-awareness", kind: "prevention-plan", title: "준법의식 개선계획서", description: "법규 위반으로 이어진 판단과 생활 습관을 점검하고 개선 계획을 정리하는 작성자료입니다." },
  { id: "legal-compliance-awareness-action-plan", category: "legal-compliance-awareness", kind: "action-plan", title: "준법생활 실천계획서", description: "일상과 업무, 관계 속에서 지킬 준법 기준과 확인 절차를 정리하는 실천 자료입니다." },
  { id: "legal-compliance-awareness-pledge", category: "legal-compliance-awareness", kind: "pledge", title: "준법의식 실천 서약서", description: "법규와 사회적 책임을 준수하고 같은 문제를 반복하지 않겠다는 구체적 서약서입니다." },
  { id: "property-crime-prevention-plan", category: "property-crime", kind: "prevention-plan", title: "재산범죄 재범방지계획서", description: "재산범죄 위험요인과 합리화를 점검하고 합법적 대안과 재발방지 계획을 정리합니다." },
  { id: "property-crime-action-plan", category: "property-crime", kind: "action-plan", title: "재산범죄 예방 실천계획서", description: "금전·재산 관련 고위험 상황에서 사용할 확인 절차와 합법적 대안을 정리합니다." },
  { id: "property-crime-pledge", category: "property-crime", kind: "pledge", title: "재산범죄 재범방지 서약서", description: "타인의 재산권을 존중하고 위법행동을 반복하지 않겠다는 서약서입니다." },
  { id: "school-violence-prevention-plan", category: "school-violence", kind: "prevention-plan", title: "학교폭력 재발방지계획서", description: "학교폭력 위험행동과 반복 요인을 점검하고 피해 예방 계획을 정리합니다." },
  { id: "school-violence-action-plan", category: "school-violence", kind: "action-plan", title: "학교폭력 예방 실천계획서", description: "갈등 상황의 STOP 기법과 건강한 의사소통 실천 기준을 정리합니다." },
  { id: "school-violence-pledge", category: "school-violence", kind: "pledge", title: "학교폭력 재발방지 서약서", description: "신체·언어·사이버 폭력을 반복하지 않겠다는 서약서입니다." },
  { id: "domestic-violence-prevention-plan", category: "domestic-violence", kind: "prevention-plan", title: "가정폭력 재발방지계획서", description: "가정폭력의 순환과 위험신호를 점검하고 비폭력적 대처 계획을 정리합니다." },
  { id: "domestic-violence-action-plan", category: "domestic-violence", kind: "action-plan", title: "가정폭력 예방 실천계획서", description: "분노조절과 존중·공감 기반 의사소통의 실천 기준을 정리합니다." },
  { id: "domestic-violence-pledge", category: "domestic-violence", kind: "pledge", title: "가정폭력 재발방지 서약서", description: "가족에게 신체적·언어적·정서적 폭력을 반복하지 않겠다는 서약서입니다." },
  { id: "property-crime-reflection-guide", category: "property-crime", kind: "reflection-guide", title: "반성문 자기점검 및 작성 참고자료", description: "재산범죄 관련 행동과 피해를 돌아보고 사실에 맞는 반성문을 직접 작성하도록 돕는 심화이수과정 전용 참고자료입니다.", advancedOnly: true },
  { id: "school-violence-reflection-guide", category: "school-violence", kind: "reflection-guide", title: "반성문 자기점검 및 작성 참고자료", description: "학교폭력 관련 행동과 피해학생의 입장을 돌아보고 반성문을 직접 작성하도록 돕는 심화이수과정 전용 참고자료입니다.", advancedOnly: true },
  { id: "domestic-violence-reflection-guide", category: "domestic-violence", kind: "reflection-guide", title: "반성문 자기점검 및 작성 참고자료", description: "가정폭력 관련 행동과 가족에게 미친 영향을 돌아보고 반성문을 직접 작성하도록 돕는 심화이수과정 전용 참고자료입니다.", advancedOnly: true },
  { id: "dui-education-review", category: "dui", kind: "education-review", title: "음주운전 재범방지교육 소감문", description: "교육에서 배운 내용과 본인의 위험 판단, 재범방지 실천계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "violence-education-review", category: "violence", kind: "education-review", title: "폭력범죄 재범방지교육 소감문", description: "분노 신호, 갈등 상황, 폭력 차단 계획을 자기 상황에 맞게 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "gambling-education-review", category: "gambling", kind: "education-review", title: "도박중독 재발방지교육 소감문", description: "도박 충동과 손실 만회 사고, 접근 차단 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "sexual-offense-education-review", category: "sexual-offense", kind: "education-review", title: "성범죄 재범방지교육 소감문", description: "동의와 경계 존중, 위험 상황 관리, 피해 인식을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "prostitution-education-review", category: "prostitution", kind: "education-review", title: "성매매 재범방지교육 교육소감문", description: "교육을 통해 알게 된 점과 자기합리화, 접근경로 차단 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "drug-education-review", category: "drug", kind: "education-review", title: "마약류 재범방지교육 소감문", description: "재사용 위험요인과 접근 차단, 도움 요청 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "digital-crime-education-review", category: "digital-crime", kind: "education-review", title: "디지털범죄 재범방지교육 소감문", description: "온라인 행동의 피해와 동의 없는 저장·공유 차단 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "fraud-education-review", category: "fraud", kind: "education-review", title: "사기범죄 재범방지교육 소감문", description: "금전 거래에서의 은폐와 합리화, 제3자 점검 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "voice-phishing-education-review", category: "voice-phishing", kind: "education-review", title: "보이스피싱 재범방지교육 소감문", description: "범죄 제안과 고위험 상황 차단 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "digital-sexual-crime-education-review", category: "digital-sexual-crime", kind: "education-review", title: "디지털성범죄 재범방지교육 소감문", description: "디지털 경계와 피해자 보호, 온라인 환경관리 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "unlicensed-driving-education-review", category: "unlicensed-driving", kind: "education-review", title: "무면허운전 재범방지교육 소감문", description: "면허 상태 확인과 차량 접근 차단, 대체 이동수단 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "hangover-driving-education-review", category: "hangover-driving", kind: "education-review", title: "숙취운전 재발방지교육 소감문", description: "전날 음주와 다음 날 운전 위험, 사전 일정 조정 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "gambling-venue-reflection-guide", category: "gambling-venue", kind: "reflection-guide", title: "도박장 개설 사건 반성문 작성 참고자료", description: "본인의 실제 사건과 상황에 맞춰 반성문을 작성하는 참고자료입니다.", advancedOnly: true },
  { id: "corporate-crime-reflection-guide", category: "corporate-crime", kind: "reflection-guide", title: "기업범죄 사건 반성문 작성 참고자료", description: "본인의 실제 사건과 상황에 맞춰 반성문을 작성하는 참고자료입니다.", advancedOnly: true },
  { id: "obstruction-public-duty-reflection-guide", category: "obstruction-public-duty", kind: "reflection-guide", title: "공무집행방해 반성문 작성 참고 및 예시자료", description: "본인의 실제 사건과 상황에 맞게 수정하고 가능하면 수기로 직접 작성하도록 안내하는 심화이수과정 전용 참고자료입니다.", advancedOnly: true },
  { id: "gambling-venue-education-review", category: "gambling-venue", kind: "education-review", title: "도박장 개설 재범방지교육 교육소감문", description: "교육으로 달라진 인식과 이후의 실천계획을 정리하는 작성자료입니다.", advancedOnly: true },
  { id: "corporate-crime-education-review", category: "corporate-crime", kind: "education-review", title: "기업범죄 재범예방교육 교육소감문", description: "교육으로 달라진 인식과 이후의 실천계획을 정리하는 작성자료입니다.", advancedOnly: true },
  { id: "obstruction-public-duty-education-review", category: "obstruction-public-duty", kind: "education-review", title: "공무집행방해 재범방지교육 소감문", description: "교육에서 배운 내용을 본인의 실제 상황에 맞게 반영하고 가능하면 수기로 직접 작성하도록 안내하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "reckless-retaliatory-driving-education-review", category: "reckless-retaliatory-driving", kind: "education-review", title: "난폭·보복운전 재범방지교육 소감문", description: "도로 위 분노 신호와 감속·거리두기·회피 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "legal-compliance-awareness-education-review", category: "legal-compliance-awareness", kind: "education-review", title: "준법의식 교육 소감문", description: "준법 기준과 책임 인식, 생활 속 실천계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "defamation-insult-education-review", category: "defamation-insult", kind: "education-review", title: "악플·모욕·명예훼손 재범방지교육 소감문", description: "표현 전 확인 기준과 감정적 게시·연락 중단 계획을 정리하는 심화이수과정 전용 작성자료입니다.", advancedOnly: true },
  { id: "property-crime-education-review", category: "property-crime", kind: "education-review", title: "재산범죄 재범방지교육 소감문", description: "교육에서 배운 재산권 존중, 인지왜곡 점검, STOP 기법과 실천계획을 정리하는 심화이수과정 전용 자료입니다.", advancedOnly: true },
  { id: "school-violence-education-review", category: "school-violence", kind: "education-review", title: "학교폭력 재범방지교육 소감문", description: "교육에서 배운 피해 이해, 사이버폭력 예방, STOP 기법과 행동변화 계획을 정리하는 심화이수과정 전용 자료입니다.", advancedOnly: true },
  { id: "domestic-violence-education-review", category: "domestic-violence", kind: "education-review", title: "가정폭력 재범방지교육 소감문", description: "교육에서 배운 폭력의 순환, 피해 이해, 감정조절과 비폭력적 의사소통 계획을 정리하는 심화이수과정 전용 자료입니다.", advancedOnly: true },
];

export function getPreventionDocumentCategoryFromCourseId(courseId?: string | null): PreventionDocumentCategory {
  const normalized = String(courseId || "");
  if (normalized.includes("gambling-venue")) return "gambling-venue";
  if (normalized.includes("corporate-crime")) return "corporate-crime";
  if (normalized.includes("obstruction-public-duty")) return "obstruction-public-duty";
  if (normalized.includes("school-violence")) return "school-violence";
  if (normalized.includes("domestic-violence")) return "domestic-violence";
  if (normalized.includes("property-crime")) return "property-crime";
  if (normalized.includes("violence")) return "violence";
  if (normalized.includes("gambling")) return "gambling";
  if (normalized.includes("digital-sexual-crime")) return "digital-sexual-crime";
  if (normalized.includes("prostitution")) return "prostitution";
  if (normalized.includes("sexual-offense")) return "sexual-offense";
  if (normalized.includes("digital-crime")) return "digital-crime";
  if (normalized.includes("voice-phishing")) return "voice-phishing";
  if (normalized.includes("fraud")) return "fraud";
  if (normalized.includes("unlicensed-driving")) return "unlicensed-driving";
  if (normalized.includes("hangover-driving")) return "hangover-driving";
  if (normalized.includes("reckless-retaliatory-driving")) return "reckless-retaliatory-driving";
  if (normalized.includes("defamation-insult")) return "defamation-insult";
  if (normalized.includes("legal-compliance-awareness")) return "legal-compliance-awareness";
  if (normalized.includes("drug")) return "drug";
  return "dui";
}

export function getPreventionDocumentCategoryFromProduct(productId?: string | null, productTitle?: string | null): PreventionDocumentCategory {
  const normalized = String(productId || productTitle || "").replace(/\s/g, "");
  if (normalized.includes("gambling-venue") || normalized.includes("도박장개설")) return "gambling-venue";
  if (normalized.includes("corporate-crime") || normalized.includes("기업범죄")) return "corporate-crime";
  if (normalized.includes("obstruction-public-duty") || normalized.includes("공무집행방해")) return "obstruction-public-duty";
  if (normalized.includes("school-violence") || normalized.includes("학교폭력")) return "school-violence";
  if (normalized.includes("domestic-violence") || normalized.includes("가정폭력")) return "domestic-violence";
  if (normalized.includes("property-crime") || normalized.includes("재산범죄")) return "property-crime";
  if (normalized.includes("violence") || normalized.includes("폭력")) return "violence";
  if (normalized.includes("gambling") || normalized.includes("도박")) return "gambling";
  if (normalized.includes("digital-sexual-crime") || normalized.includes("디지털성범죄")) return "digital-sexual-crime";
  if (normalized.includes("prostitution") || normalized.includes("성매매")) return "prostitution";
  if (normalized.includes("sexual-offense") || normalized.includes("성범죄")) return "sexual-offense";
  if (normalized.includes("digital-crime") || normalized.includes("디지털범죄")) return "digital-crime";
  if (normalized.includes("voice-phishing") || normalized.includes("보이스피싱")) return "voice-phishing";
  if (normalized.includes("fraud") || normalized.includes("사기")) return "fraud";
  if (normalized.includes("unlicensed-driving") || normalized.includes("무면허")) return "unlicensed-driving";
  if (normalized.includes("hangover-driving") || normalized.includes("숙취")) return "hangover-driving";
  if (normalized.includes("reckless-retaliatory-driving") || normalized.includes("난폭") || normalized.includes("보복운전")) return "reckless-retaliatory-driving";
  if (normalized.includes("defamation-insult") || normalized.includes("악플") || normalized.includes("명예훼손") || normalized.includes("모욕")) return "defamation-insult";
  if (normalized.includes("legal-compliance-awareness") || normalized.includes("준법")) return "legal-compliance-awareness";
  if (normalized.includes("drug") || normalized.includes("마약")) return "drug";
  return "dui";
}

export function getPreventionDocumentsForCategory(category: PreventionDocumentCategory, options: { includeAdvancedOnly?: boolean } = {}) {
  return preventionDocuments.filter((document) => document.category === category && (options.includeAdvancedOnly || !document.advancedOnly));
}

export function getPreventionDocumentsForCourse(courseId?: string | null, options: { includeAdvancedOnly?: boolean } = {}) {
  return getPreventionDocumentsForCategory(getPreventionDocumentCategoryFromCourseId(courseId), options);
}

export function getPreventionDocument(type?: string | null, courseId?: string | null) {
  const documents = courseId ? getPreventionDocumentsForCourse(courseId, { includeAdvancedOnly: true }) : preventionDocuments;
  return documents.find((document) => document.id === type)
    || preventionDocuments.find((document) => document.id === type)
    || documents[0]
    || preventionDocuments[0];
}

export type PreventionDocumentsEnrollmentLike = {
  courseId?: string | null;
  canonicalCourseId?: string | null;
  productId?: string | null;
  productTitle?: string | null;
  courseTitle?: string | null;
  amount?: number | null;
};

const preventionDocumentProductIds = new Set([
  "basic",
  "dui",
  "dui-documents",
  "dui-cbt-basic",
  "dui-prevention",
  "dui-prevention-basic",
  ADVANCED_PRODUCT_ID,
  "dui-cbt-counseling",
  "violence-basic",
  "violence-advanced",
  "gambling-basic",
  "gambling-advanced",
  "sexual-offense-basic",
  "sexual-offense-advanced",
  "drug-basic",
  "drug-advanced",
  "drug-addiction-basic",
  "drug-addiction-premium",
  "drug-addiction-relapse-prevention",
  "digital-crime-basic",
  "digital-crime-advanced",
  "digital-sexual-crime-basic",
  "digital-sexual-crime-advanced",
  "prostitution-basic",
  "prostitution-advanced",
  "fraud-basic",
  "fraud-advanced",
  "voice-phishing-basic",
  "voice-phishing-advanced",
  "unlicensed-driving-basic",
  "unlicensed-driving-advanced",
  "hangover-driving-basic",
  "hangover-driving-advanced",
  "gambling-venue-basic",
  "gambling-venue-advanced",
  "gambling-venue-advanced-counseling",
  "corporate-crime-basic",
  "corporate-crime-advanced",
  "corporate-crime-advanced-counseling",
  "obstruction-public-duty-basic",
  "obstruction-public-duty-advanced",
  "obstruction-public-duty-advanced-counseling",
  "reckless-retaliatory-driving-basic",
  "reckless-retaliatory-driving-advanced",
  "defamation-insult-basic",
  "defamation-insult-advanced",
  "legal-compliance-awareness-basic",
  "legal-compliance-awareness-advanced",
  "property-crime-basic",
  "property-crime-advanced",
  "property-crime-advanced-counseling",
  "school-violence-basic",
  "school-violence-advanced",
  "school-violence-advanced-counseling",
  "domestic-violence-basic",
  "domestic-violence-advanced",
  "domestic-violence-advanced-counseling",
]);

export function hasPreventionDocumentsAccess(productId?: string | null, amount?: number | null, productTitle?: string | null) {
  const normalizedProductId = String(productId || "");
  const normalizedTitle = String(productTitle || "").replace(/\s/g, "");
  return preventionDocumentProductIds.has(normalizedProductId)
    || normalizedProductId.startsWith("violence-")
    || normalizedProductId.startsWith("gambling-")
    || normalizedProductId.startsWith("sexual-offense-")
    || normalizedProductId.startsWith("drug-")
    || normalizedProductId.startsWith("digital-crime-")
    || normalizedProductId.startsWith("digital-sexual-crime-")
    || normalizedProductId.startsWith("prostitution-")
    || normalizedProductId.startsWith("fraud-")
    || normalizedProductId.startsWith("voice-phishing-")
    || normalizedProductId.startsWith("unlicensed-driving-")
    || normalizedProductId.startsWith("hangover-driving-")
    || normalizedProductId.startsWith("gambling-venue-")
    || normalizedProductId.startsWith("corporate-crime-")
    || normalizedProductId.startsWith("obstruction-public-duty-")
    || normalizedProductId.startsWith("reckless-retaliatory-driving-")
    || normalizedProductId.startsWith("defamation-insult-")
    || normalizedProductId.startsWith("legal-compliance-awareness-")
    || normalizedProductId.startsWith("property-crime-")
    || normalizedProductId.startsWith("school-violence-")
    || normalizedProductId.startsWith("domestic-violence-")
    || Number(amount) >= 49000
    || normalizedTitle.includes("작성자료포함")
    || normalizedTitle.includes("재범방지교육")
    || normalizedTitle.includes("재발방지교육")
    || normalizedTitle.includes("재범방지")
    || normalizedTitle.includes("재발방지");
}

function isGenericDuiProduct(productId?: string | null) {
  return ["basic", "dui", "dui-documents", "dui-cbt-basic", "dui-prevention", "dui-prevention-basic"].includes(String(productId || ""));
}

export function getPreventionDocumentCategoryFromEnrollment(enrollment: PreventionDocumentsEnrollmentLike): PreventionDocumentCategory {
  const courseId = enrollment.courseId || enrollment.canonicalCourseId;
  if (courseId && !isGenericDuiProduct(courseId)) return getPreventionDocumentCategoryFromCourseId(courseId);
  if (enrollment.productId && !isGenericDuiProduct(enrollment.productId)) return getPreventionDocumentCategoryFromProduct(enrollment.productId, enrollment.productTitle || enrollment.courseTitle);
  return getPreventionDocumentCategoryFromProduct(enrollment.productId || courseId, enrollment.productTitle || enrollment.courseTitle);
}

export function isPreventionDocumentsEnrollment(enrollment: PreventionDocumentsEnrollmentLike) {
  return hasPreventionDocumentsAccess(enrollment.productId || enrollment.courseId || enrollment.canonicalCourseId, enrollment.amount, enrollment.productTitle || enrollment.courseTitle);
}


export function isAdvancedPreventionDocumentsEnrollment(enrollment: PreventionDocumentsEnrollmentLike) {
  const productId = String(enrollment.productId || enrollment.courseId || enrollment.canonicalCourseId || "");
  const title = String(enrollment.productTitle || enrollment.courseTitle || "").replace(/\s/g, "");
  return productId === ADVANCED_PRODUCT_ID
    || productId.endsWith("-advanced")
    || productId.endsWith("-premium")
    || productId.endsWith("-counseling")
    || title.includes("심화이수과정") || title.includes("충실준비과정") || title.includes("충실 준비과정")
    || title.includes("심리상담종합과정")
    || title.includes("프리미엄")
    || Number(enrollment.amount) >= 99000;
}

export function canAccessPreventionDocument(document: PreventionDocumentDefinition, enrollment: PreventionDocumentsEnrollmentLike) {
  return isPreventionDocumentsEnrollment(enrollment)
    && getPreventionDocumentCategoryFromEnrollment(enrollment) === document.category
    && (!document.advancedOnly || isAdvancedPreventionDocumentsEnrollment(enrollment));
}

export function getPreventionDocumentsForEnrollment(enrollment: PreventionDocumentsEnrollmentLike) {
  return getPreventionDocumentsForCategory(getPreventionDocumentCategoryFromEnrollment(enrollment), {
    includeAdvancedOnly: isAdvancedPreventionDocumentsEnrollment(enrollment),
  });
}

export function getPreventionDocumentsApplyHref(category: PreventionDocumentCategory) {
  const info = preventionDocumentApplyInfo[category];
  return "/courses/apply/?category=" + encodeURIComponent(info.category) + "&productId=" + encodeURIComponent(info.productId);
}

export function buildDocumentIdentity(profile: StoredUserProfile | null): PreventionDocumentIdentity {
  return {
    name: getProfileDisplayName(profile),
    birthDate: getProfileBirthDate(profile),
    phoneNumber: profile?.phoneNumber || profile?.phone || "",
    address: "",
    writtenDate: formatKoreanDate(new Date()),
  };
}

export function formatKoreanDate(date: Date) {
  return date.getFullYear() + "년 " + String(date.getMonth() + 1).padStart(2, "0") + "월 " + String(date.getDate()).padStart(2, "0") + "일";
}
