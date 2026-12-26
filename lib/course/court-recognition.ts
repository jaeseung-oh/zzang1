// Published judgments and press reports in which a court named voluntary education
// as a favourable circumstance. Shown on the home page (components/home/home-court-cases.tsx).
//
// Rules: `quote` is the judgment's or article's own wording, never rewritten.
// Add a case only after checking the wording, case number and sentence in a judgment
// database; law-firm or education-company advertising is not a source. These are not our students' cases.
// Checked 2026-12-26 in LBOX, CaseNote and BigCase excerpts and in the named articles.
export type CourtCase = { topic: string; quote: string; court: string; caseNumber: string; date: string; result: string };
export const courtCases: readonly CourtCase[] = [
  {
    topic: "음주운전",
    quote: "재범 방지를 위하여 음주운전 근절교육 프로그램을 이수하였고",
    court: "인천지방법원(항소심)",
    caseNumber: "2021노3269",
    date: "2022. 5. 27.",
    result: "징역 1년, 집행유예 2년",
  },
  {
    topic: "음주운전",
    quote: "스스로 교통안전교육을 이수하는 등",
    court: "서울서부지방법원",
    caseNumber: "2022고단2153",
    date: "2022. 11. 17.",
    result: "징역 1년 6개월, 집행유예 3년",
  },
  {
    topic: "음주·무면허운전",
    quote: "스스로 음주운전 근절교육을 이수한 점",
    court: "인천지방법원 부천지원",
    caseNumber: "2022고단2840",
    date: "2023. 4. 20.",
    result: "벌금형",
  },
  {
    topic: "청소년성보호법 위반",
    quote: "성범죄 재범예방 교육을 받고, 앞으로 재범하지 않을 것을 다짐하고 있고",
    court: "서울남부지방법원",
    caseNumber: "2023고합509",
    date: "2024. 3. 15.",
    result: "징역 10개월, 집행유예 2년",
  },
];

/** Shown first on the home page, in this order and without the sentence (user request 2026-12-26). */
export const homeCourtCaseNumbers: readonly string[] = ["2021노3269", "2022고단2840", "2023고합509"];

export type PressReport = { outlet: string; date: string; quote: string; court: string; result: string };
export const pressReports: readonly PressReport[] = [
  // https://lawtalknews.co.kr/article/P17ZA5VNQ8F9
  { outlet: "로톡뉴스", date: "2026. 12. 1.", quote: "성범죄 예방교육을 이수하는 등 재범 방지에 노력하는 모습", court: "울산지방법원", result: "징역 1년 6개월, 집행유예 2년 확정" },
  // https://v.daum.net/v/VmuoWSCEa4
  { outlet: "조선비즈", date: "2026. 7. 12.", quote: "자진해 성폭력 예방교육을 이수하는 등 재범 방지를 위해 노력하고 있다", court: "부산지방법원 동부지원", result: "징역 2년 6개월, 집행유예 3년" },
  // https://news.nate.com/view/20250831n14128
  { outlet: "세계일보", date: "2025. 8. 31.", quote: "스스로 성범죄 재범방지 교육을 이수하는 등", court: "청소년성보호법 위반 사건", result: "선고유예" },
];
