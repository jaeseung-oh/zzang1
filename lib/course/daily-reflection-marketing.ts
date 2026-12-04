export const DAILY_REFLECTION_PRODUCT_ITEM = "사건유형별 재범방지 실천·성찰 일일기록지";

export const DAILY_REFLECTION_PRODUCT_SUMMARY =
  "매일의 재범예방 노력과 성찰을 직접 기록하고 PDF로 정리";

export const DAILY_REFLECTION_FEATURES = [
  "사건유형별 맞춤 작성 예시",
  "PC·모바일 간편 작성",
  "날짜별 기록 확인·수정",
  "원하는 기간의 A4 PDF 출력",
] as const;

export const DAILY_REFLECTION_FAQS = [
  [
    "재범방지 실천·성찰 일일기록지는 무엇인가요?",
    "자신의 위험요인과 감정, 실제 예방행동, 성찰내용, 향후 실천계획을 날짜별로 직접 작성하는 자기점검 자료입니다. 심리상담 종합과정 이용회원에게 제공됩니다.",
  ],
  [
    "작성한 기록은 얼마나 보관되나요?",
    "재범방지 실천·성찰 일일기록지는 각 기록의 최초 서버 저장일부터 3년간 보관됩니다. 보관기간이 지나면 조회할 수 없으며 자동삭제 대상이 됩니다. 필요한 자료는 만료 전에 PDF로 저장해 주세요.",
  ],
] as const;

const focusByCourseId: Record<string, string> = {
  dui: "음주상황, 이동수단 선택, 음주운전 예방행동 기록",
  "fraud-prevention": "금전거래 판단, 책임 있는 의사결정, 재범예방 실천 기록",
  "violence-prevention": "분노·갈등상황, 감정조절, 비폭력적 대처행동 기록",
  "gambling-relapse-prevention": "도박 충동, 위험환경 회피, 일상관리 실천 기록",
  "sexual-offense-prevention": "타인의 권리 존중, 위험상황 인식, 자기통제 실천 기록",
  "prostitution-prevention": "접근 충동과 위험경로, 관계 존중, 차단행동 기록",
  "drug-rehab-prevention": "갈망과 재사용 위험상황, 접근 차단, 도움 요청 실천 기록",
  "digital-crime": "온라인 위험행동, 기기 사용환경, 책임 있는 디지털 실천 기록",
  "reckless-retaliatory-driving-prevention": "운전 중 분노와 갈등상황, 감정조절, 안전운전 실천 기록",
  "defamation-insult-prevention": "감정적 표현 충동, 게시 전 점검, 책임 있는 소통 실천 기록",
  "unlicensed-driving-prevention": "면허상태 확인, 차량 접근 차단, 대체 이동수단 실천 기록",
  "hangover-driving-prevention": "전날 음주상황, 숙취 확인, 다음 날 운전 회피 실천 기록",
  "voice-phishing-prevention": "범죄 제안과 금전 유혹, 가담 위험 인식, 연락 차단 실천 기록",
  "digital-sexual-crime-prevention": "디지털 경계와 동의, 위험 콘텐츠 차단, 기기 사용관리 기록",
  "legal-compliance-awareness": "법규 위반 위험상황, 책임 있는 판단, 준법 실천 기록",
};

export function getDailyReflectionFocus(courseId: string) {
  return focusByCourseId[courseId] || "위험상황, 책임 있는 판단, 재범예방 실천 기록";
}
