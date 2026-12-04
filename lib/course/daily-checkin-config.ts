export type PracticeResponse = "done" | "not_done" | "not_applicable";

export type PracticeQuestion = { id: string; question: string };

const questions: Record<string, string[]> = {
  dui: ["음주 가능성이 있는 날 차량 이용을 피하기 위한 계획을 세웠는가?", "음주 후 차량 운전을 하지 않았는가?", "필요한 경우 대리운전·택시·대중교통 등 대체 이동수단을 이용했는가?", "다음 날 숙취운전 위험을 고려했는가?"],
  hangover: ["전날 음주에 따른 다음 날 운전 위험을 고려했는가?", "운전 가능 여부가 불확실한 경우 운전을 피했는가?", "대체 이동수단을 마련했는가?"],
  unlicensed: ["운전 자격과 제한사항을 확인했는가?", "자격 없이 차량을 운전하지 않았는가?", "이동이 필요할 때 합법적인 교통수단을 이용했는가?"],
  reckless: ["운전 중 분노·보복 충동의 신호를 인식했는가?", "상대 차량에 대한 보복행동을 하지 않았는가?", "감정이 격해졌을 때 안전한 거리 확보와 진정 방법을 활용했는가?"],
  sexual: ["타인의 동의와 신체적·개인적 경계를 존중했는가?", "자신의 충동이나 왜곡된 생각을 인식하고 점검했는가?", "경계를 침해할 위험이 있는 상황을 피하거나 중단했는가?", "필요한 경우 상담 또는 적절한 도움을 활용했는가?"],
  digitalSexual: ["촬영·저장·전송·공유 전 타인의 동의와 법적 기준을 고려했는가?", "불법적이거나 동의 없는 촬영·저장·유포행동을 하지 않았는가?", "위험한 디지털 이용습관을 점검하고 필요한 제한조치를 실천했는가?"],
  violence: ["분노와 신체적 긴장 등 초기 경고신호를 인식했는가?", "갈등상황에서 폭력 대신 거리두기·진정 등 안전한 대처를 선택했는가?", "타인을 위협하거나 강압적인 표현을 피했는가?", "갈등 이후 자신의 행동을 돌아보았는가?"],
  fraud: ["금전거래나 약속 전에 실제 이행 가능성을 확인했는가?", "상대방에게 중요한 정보를 사실에 근거하여 설명했는가?", "무리한 약속이나 자기합리화가 나타나는지 점검했는가?", "필요한 거래기록을 정확하게 남겼는가?"],
  voicePhishing: ["의심스러운 고수익 제안이나 금융거래 요청의 위험성을 점검했는가?", "타인의 계좌·금전·개인정보를 부적절하게 취급하지 않았는가?", "범죄 관련성이 의심되는 제안을 거절하거나 적절한 기관에 확인했는가?"],
  property: ["타인의 재산권과 소유권을 존중했는가?", "충동적인 취득이나 사용을 피했는가?", "경제적 어려움에 대해 합법적인 해결방법을 검토했는가?"],
  prostitution: ["재범과 연결될 수 있는 상황이나 유발요인을 인식했는가?", "관련 위험환경을 피하고 행동을 중단했는가?", "타인의 권리와 존엄을 존중하는 행동을 실천했는가?"],
  drug: ["약물 사용 욕구와 유발요인을 인식했는가?", "사용과 연결될 수 있는 환경·관계를 피하기 위해 노력했는가?", "충동이 있을 때 안전한 대처방법이나 전문적 도움을 활용했는가?", "치료·상담 계획이 있다면 실제 이행 여부를 점검했는가?"],
  gambling: ["도박 충동이나 위험한 상황을 인식했는가?", "도박 접근을 줄이기 위한 조치를 실천했는가?", "충동적 금전사용을 피하고 재정관리 기준을 확인했는가?", "필요한 경우 상담 또는 도움을 요청했는가?"],
  defamation: ["감정적인 글이나 발언을 하기 전에 멈추고 생각했는가?", "상대방의 명예와 인격권을 고려했는가?", "게시·전송 전 표현의 사실관계와 적절성을 검토했는가?"],
  digital: ["온라인 행동의 적법성과 타인의 권리를 고려했는가?", "개인정보와 디지털 자료를 책임 있게 다루었는가?", "위험하거나 불법적인 온라인 활동을 중단·회피했는가?"],
  compliance: ["오늘 지켜야 할 법적·사회적 기준을 인식했는가?", "충동적 행동 전에 결과와 책임을 생각했는가?", "책임 있는 선택과 준법행동을 실제로 실천했는가?"],
};

export function getDailyCheckinCategory(courseId = "", productId = "") {
  const id = `${courseId} ${productId}`.toLowerCase();
  if (id.includes("digital-sexual")) return "digitalSexual";
  if (id.includes("sexual") || id.includes("prostitution") === false && id.includes("sex")) return "sexual";
  if (id.includes("hangover")) return "hangover";
  if (id.includes("unlicensed")) return "unlicensed";
  if (id.includes("reckless") || id.includes("retaliatory")) return "reckless";
  if (id.includes("violence")) return "violence";
  if (id.includes("voice-phishing")) return "voicePhishing";
  if (id.includes("fraud")) return "fraud";
  if (id.includes("property")) return "property";
  if (id.includes("prostitution")) return "prostitution";
  if (id.includes("drug")) return "drug";
  if (id.includes("gambling")) return "gambling";
  if (id.includes("defamation") || id.includes("insult")) return "defamation";
  if (id.includes("digital-crime")) return "digital";
  if (id.includes("legal-compliance")) return "compliance";
  return "dui";
}

export function getDailyPracticeQuestions(courseId = "", productId = ""): PracticeQuestion[] {
  return questions[getDailyCheckinCategory(courseId, productId)].map((question, index) => ({ id: `${getDailyCheckinCategory(courseId, productId)}-${index + 1}`, question }));
}
