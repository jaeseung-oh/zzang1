import { DAILY_REFLECTION_EXAMPLES } from "./examples";

export const DAILY_REFLECTION_CATEGORY_IDS = [
  "dui", "fraud-prevention", "violence-prevention", "gambling-relapse-prevention",
  "sexual-offense-prevention", "prostitution-prevention", "drug-rehab-prevention",
  "digital-crime", "reckless-retaliatory-driving-prevention",
  "defamation-insult-prevention", "unlicensed-driving-prevention",
  "hangover-driving-prevention", "voice-phishing-prevention",
  "digital-sexual-crime-prevention", "legal-compliance-awareness",
] as const;

export type DailyReflectionCategoryId = typeof DAILY_REFLECTION_CATEGORY_IDS[number];
export type DailyReflectionRiskFlag = "yes" | "no" | "unsure";
export type DailyReflectionAnswers = { q1: string; q2: string; q3: string; q4: string; q5: string };

export const DAILY_REFLECTION_QUESTIONS = [
  { key: "q1", title: "오늘의 생활과 위험요인 점검", prompt: "오늘 재범 위험과 관련된 상황이나 어려움이 있었나요? 실제 상황과 느낀 생각·감정을 적어주세요." },
  { key: "q2", title: "오늘 실천한 재범예방 행동", prompt: "같은 잘못을 반복하지 않기 위해 오늘 실제로 어떤 행동을 했나요? 실천하지 못한 부분도 사실대로 적어주세요." },
  { key: "q3", title: "자신의 행동에 대한 성찰", prompt: "오늘 하루를 돌아보며 새롭게 깨달았거나 반성한 점은 무엇인가요? 판단·책임·타인에 대한 영향을 돌아보세요." },
  { key: "q4", title: "오늘의 실천 결과와 개선할 점", prompt: "오늘 잘한 점과 앞으로 보완할 점은 무엇인가요? 실제 성취뿐 아니라 한계도 적어주세요." },
  { key: "q5", title: "다음 실천계획", prompt: "비슷한 상황에서 언제, 무엇을, 어떻게 실천하겠습니까?" },
] as const;

export const DAILY_REFLECTION_TRUTH_NOTICE = "작성 예시는 실제 작성내용이 아닌 참고문장입니다. 경험하지 않은 상황이나 실천하지 않은 행동을 그대로 옮기지 말고, 본인의 실제 경험을 자신의 표현으로 작성하세요.";
export const DAILY_REFLECTION_SELF_REPORT_NOTICE = "본 자료는 작성자가 직접 입력한 자기보고 기록입니다. 교육기관이 기재된 개별 실천사실을 검증하거나 임상적 평가를 수행했다는 의미는 아닙니다.";

export function getDailyReflectionExamples(categoryId: string, questionIndex: number) {
  const course = DAILY_REFLECTION_EXAMPLES[categoryId];
  return course?.questions[questionIndex]?.examples ?? [];
}

