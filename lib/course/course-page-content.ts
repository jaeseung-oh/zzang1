// What each course page says about its own case: who it is for, what to write in the plan, the documents
// it provides and the pages worth reading next. The page layout is components/course-detail-redesign.tsx.
import { platformCourseCategories, type CourseCategory } from "@/lib/course/platform-courses";
import { getPreventionDocumentsForCourse } from "@/lib/course/prevention-documents";
import { publicCourseGuide } from "@/lib/course/public-course-guide";

export type CourseDocument = { title: string; description: string };

const intents: Record<
  string,
  { headline: string; actions: string }
> = {
  dui: {
    headline: "음주운전 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions:
      "음주 시 차량 미이용, 대리운전·대중교통 이용, 숙취운전 예방, 차량 열쇠관리",
  },
  "sexual-offense-prevention": {
    headline: "성범죄 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "성적 자기결정권 존중, 동의와 경계 이해, 충동조절, 위험상황 회피",
  },
  "prostitution-prevention": {
    headline: "성매매 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "성매매 관련 위험상황 차단, 불법행위 예방, 인식개선 및 행동계획",
  },
  "digital-sexual-crime-prevention": {
    headline: "디지털성범죄 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions:
      "동의 없는 촬영·저장·유포 예방, 디지털 성적 침해 방지, 위험행동 차단",
  },
  "violence-prevention": {
    headline: "폭력 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "분노 대처, 갈등상황 회피, 폭력행동 중단, 감정조절 및 비폭력 대응",
  },
  "fraud-prevention": {
    headline: "사기 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "금전거래 책임, 부정한 경제행위 차단, 투명한 거래 및 준법계획",
  },
  "voice-phishing-prevention": {
    headline: "보이스피싱 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions:
      "범죄조직의 가담 제안 차단, 불법 금융행위 예방, 의심스러운 지시 거절",
  },
  "drug-rehab-prevention": {
    headline: "마약류 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "약물사용 위험요인, 재사용 유발상황 회피, 치료·회복 자원 활용계획",
  },
  "gambling-relapse-prevention": {
    headline: "도박 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "도박사이트 차단, 자금관리, 충동통제, 재도박 위험상황 예방",
  },
  "digital-crime": {
    headline: "온라인 범죄 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions:
      "온라인 불법행위 예방, 개인정보 및 타인 권리 존중, 디지털 준법행동",
  },
  "unlicensed-driving-prevention": {
    headline: "무면허운전 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "면허 취득 전 운전 금지, 대체교통수단 확보, 면허상태 확인",
  },
  "reckless-retaliatory-driving-prevention": {
    headline: "난폭·보복운전 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "운전 중 분노조절, 보복행동 차단, 안전거리 및 교통법규 준수",
  },
  "defamation-insult-prevention": {
    headline: "명예훼손·모욕 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "온라인 언어폭력 예방, 명예·인격권 존중, 게시 전 판단 및 갈등대처",
  },
  "hangover-driving-prevention": {
    headline: "숙취운전 사건, 제출할 양형자료를 준비하고 계신가요?",
    actions:
      "숙취운전 위험성, 음주 다음 날 운전 금지, 대체교통수단 및 이동계획",
  },
  "legal-compliance-awareness": {
    headline: "형사사건, 제출할 양형자료를 준비하고 계신가요?",
    actions: "법규 준수, 위법행위 예방, 충동적 의사결정 개선, 준법생활계획",
  },
};

export function getCourseIntent(course: CourseCategory) {
  return intents[course.id] || {
    headline: `${course.shortTitle} 사건, 제출할 양형자료를 준비하고 계신가요?`,
    actions: course.tags.join(", "),
  };
}

/** e.g. "음주운전" or "절도·횡령 등 재산범죄", from the case types of the public course guide. */
export function getCourseAudienceType(course: CourseCategory) {
  const topic = course.id === "gambling-relapse-prevention" ? "도박 관련" : course.shortTitle;
  const caseTypes = publicCourseGuide[course.id]?.caseTypes;
  return caseTypes ? `${caseTypes.join("·")} 등 ${topic}` : topic;
}

export function getCourseDocuments(course: CourseCategory) {
  const provided = getPreventionDocumentsForCourse(course.id, {
    includeAdvancedOnly: true,
  });
  const writingDocuments = provided.filter(
    (document) => !document.advancedOnly,
  );
  // Some courses also have an advanced-only reflection-guide, listed first. Match by kind.
  const review = provided.find((document) => document.kind === "education-review");
  const basic: CourseDocument[] = [
    {
      title: course.certificateTitle,
      description: `${course.title}을 정상적으로 이수한 사실을 확인하는 수료증입니다.`,
    },
    ...writingDocuments.map((document) => ({
      title: document.title,
      description:
        course.id === "dui" && document.kind === "prevention-plan"
          ? "음주운전의 발생 원인과 재발방지 대책을 구체적으로 정리하는 자료입니다."
          : course.id === "dui" && document.kind === "action-plan"
            ? "음주 후 운전을 예방하기 위한 교통수단과 생활수칙 등 구체적인 실천계획을 정리하는 자료입니다."
            : course.id === "dui" && document.kind === "pledge"
              ? "음주운전을 반복하지 않고 재발방지 수칙을 준수하겠다는 실천 의지를 정리하는 자료입니다."
              : document.description,
    })),
  ];
  const advanced: CourseDocument[] = [
    {
      title: "인지행동기반 재발방지교육 이수증",
      description:
        "문제행동과 사고방식, 충동조절 및 행동개선에 관한 인지행동기반 재발방지교육을 수료한 사실을 확인하는 자료입니다.",
    },
    ...(course.id === "legal-compliance-awareness"
      ? []
      : [
          {
            title: "준법의식 교육 수료증",
            description:
              "법규 준수, 위법행위의 책임 및 재범 예방에 관한 준법의식교육을 이수한 사실을 확인하는 자료입니다.",
          },
        ]),
    {
      title: "반성문 자기점검 및 작성 참고자료",
      description:
        "사건에 대한 반성과 책임 인식, 재범방지 노력을 구체적으로 정리할 수 있도록 작성 예시문과 참고자료를 제공합니다.",
    },
    {
      title: review?.title || "교육소감문",
      description:
        "교육을 통해 알게 된 내용과 자신의 잘못에 대한 인식, 향후 실천할 변화계획을 정리하는 자료입니다.",
    },
    {
      title: "재범방지 교육 이수 상세 내역서",
      description:
        "실제 교육과정의 수강 강의 수와 구체적인 학습내용을 증빙할 수 있는 서류입니다.",
    },
  ];
  const counseling: CourseDocument[] = [
    {
      title: "재범방지 실천·성찰 일일기록지",
      description:
        "반성의 다짐을 넘어, 재범방지를 위해 실제로 어떤 노력을 실천하고 있는지 기록하는 자료입니다. 사건유형별 맞춤 질문을 통해 매일의 성찰과 예방행동을 기록하고, 누적된 내용을 양형자료로 정리할 수 있습니다.",
    },
    {
      title: "맞춤형 심리상담의견서",
      description:
        "실제 심리상담을 통해 확인한 개인적 상황과 심리적 특성, 반성의 태도 및 재범방지 노력을 종합적으로 반영한 전문가 의견서입니다.",
    },
    {
      title: "기관탄원서",
      description:
        "심리상담에서 확인된 개인적 상황, 반성의 태도 및 재범방지 노력 등 객관적 사실을 바탕으로 기관이 작성하는 탄원서입니다.",
    },
  ];
  return { basic, advanced, counseling };
}

// Courses about neighbouring cases, two or three each (course slugs, checked by test/course-detail-page.test.mjs).
const relatedCourseSlugs: Record<string, string[]> = {
  "dui-prevention": ["hangover-driving-prevention", "unlicensed-driving-prevention", "reckless-retaliatory-driving-prevention"],
  "hangover-driving-prevention": ["dui-prevention", "unlicensed-driving-prevention", "reckless-retaliatory-driving-prevention"],
  "unlicensed-driving-prevention": ["dui-prevention", "hangover-driving-prevention", "reckless-retaliatory-driving-prevention"],
  "reckless-retaliatory-driving-prevention": ["dui-prevention", "unlicensed-driving-prevention", "violence-prevention"],
  "sexual-offense-prevention": ["digital-sexual-crime-prevention", "prostitution-prevention"],
  "digital-sexual-crime-prevention": ["sexual-offense-prevention", "prostitution-prevention", "digital-crime-prevention"],
  "prostitution-prevention": ["sexual-offense-prevention", "digital-sexual-crime-prevention"],
  "violence-prevention": ["domestic-violence-prevention", "school-violence-prevention", "obstruction-public-duty-prevention"],
  "domestic-violence-prevention": ["violence-prevention", "school-violence-prevention"],
  "school-violence-prevention": ["violence-prevention", "defamation-insult-prevention", "domestic-violence-prevention"],
  "obstruction-public-duty-prevention": ["violence-prevention", "legal-compliance-awareness"],
  "fraud-prevention": ["voice-phishing-prevention", "property-crime-prevention", "corporate-crime-prevention"],
  "voice-phishing-prevention": ["fraud-prevention", "property-crime-prevention", "digital-crime-prevention"],
  "property-crime-prevention": ["fraud-prevention", "corporate-crime-prevention", "voice-phishing-prevention"],
  "corporate-crime-prevention": ["property-crime-prevention", "fraud-prevention", "legal-compliance-awareness"],
  "gambling-relapse-prevention": ["gambling-venue-prevention", "drug-addiction-relapse-prevention"],
  "gambling-venue-prevention": ["gambling-relapse-prevention", "digital-crime-prevention"],
  "drug-addiction-relapse-prevention": ["gambling-relapse-prevention", "legal-compliance-awareness"],
  "digital-crime-prevention": ["defamation-insult-prevention", "digital-sexual-crime-prevention", "voice-phishing-prevention"],
  "defamation-insult-prevention": ["digital-crime-prevention", "school-violence-prevention"],
  "legal-compliance-awareness": ["corporate-crime-prevention", "obstruction-public-duty-prevention"],
};

export function getRelatedCourses(slug: string) {
  return (relatedCourseSlugs[slug] ?? []).flatMap((item) => platformCourseCategories.find((course) => course.slug === item) ?? []);
}
