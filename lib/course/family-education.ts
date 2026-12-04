export const FAMILY_EDUCATION_PRICES = {
  BASIC: 39000,
  PRACTICE: 55000,
  COMPREHENSIVE: 255000,
} as const;

export type FamilyCourseKey =
  | "dui"
  | "sexual-offense"
  | "digital-sexual-crime"
  | "violence"
  | "property-crime"
  | "alcohol-drug";

export type FamilyCourse = {
  key: FamilyCourseKey;
  categoryId: string;
  courseId: string;
  title: string;
  description: string;
  core: string[];
  streamUid: string;
  streamConfigured: boolean;
  petitionTitle: string;
  planTitle: string;
};

export const familyCourses: FamilyCourse[] = [
  {
    key: "dui",
    categoryId: "family-dui",
    courseId: "family-dui-prevention",
    title: "음주운전 재범방지 가족교육",
    description:
      "음주운전의 위험성과 재범 위험요인을 이해하고, 가족이 일상생활에서 음주관리와 재범방지를 어떻게 지원할 수 있는지 학습하는 가족교육입니다.",
    core: [
      "음주운전 재범 위험 이해",
      "가족의 올바른 대응",
      "음주 및 차량 이용 관리",
      "위험상황 대응",
      "가족과 함께하는 재범방지 실천",
    ],
    streamUid: "ed0793d80b25e48884ef3b912029dcd1",
    streamConfigured: true,
    petitionTitle: "음주운전 재범방지 가족 탄원서 작성 및 예시자료",
    planTitle: "음주운전 재범방지 가족 실천계획서",
  },
  {
    key: "sexual-offense",
    categoryId: "family-sexual-offense",
    courseId: "family-sexual-offense-prevention",
    title: "성범죄 재범방지 가족교육",
    description:
      "성범죄 및 문제행동의 특성과 재범 위험요인을 이해하고, 가족이 적절한 경계와 지지를 통해 교육대상자의 재범방지 노력을 함께 지원할 수 있도록 구성한 교육입니다.",
    core: [
      "재범 위험요인 이해",
      "가족의 역할과 적절한 경계",
      "위험상황 관리",
      "생활환경 점검",
      "지속적인 재범방지 지원",
    ],
    streamUid: "af2765fb104a7d26fef063998fc91e9a",
    streamConfigured: true,
    petitionTitle: "성범죄 재범방지 가족 탄원서 작성 및 예시자료",
    planTitle: "성범죄 재범방지 가족 실천계획서",
  },
  {
    key: "digital-sexual-crime",
    categoryId: "family-sexual-offense",
    courseId: "family-sexual-offense-prevention",
    title: "디지털성범죄 관련 가족교육",
    description:
      "별도 디지털성범죄 영상이 없는 현재 구조에서 성범죄 재범방지 가족교육을 통해 디지털 환경의 위험요인과 가족의 대응방법을 함께 학습하는 자료입니다.",
    core: [
      "디지털 환경의 위험요인",
      "동의와 사생활 존중",
      "촬영·저장·전송·공유의 책임",
      "온라인 위험환경 회피",
      "가족의 책임 있는 지원",
    ],
    streamUid: "af2765fb104a7d26fef063998fc91e9a",
    streamConfigured: true,
    petitionTitle: "디지털성범죄 관련 가족 탄원서 작성 및 예시자료",
    planTitle: "디지털성범죄 관련 가족 실천계획서",
  },
  {
    key: "violence",
    categoryId: "family-violence",
    courseId: "family-violence-prevention",
    title: "폭력범죄 재범방지 가족교육",
    description:
      "폭력행동의 위험요인과 감정·갈등 상황의 특성을 이해하고, 가족이 교육대상자의 감정조절과 비폭력적 문제해결, 재범방지 노력을 지원할 수 있도록 구성한 교육입니다.",
    core: [
      "폭력 위험요인 이해",
      "분노 및 갈등상황 점검",
      "감정조절 지원",
      "비폭력적 문제해결",
      "위험상황 발생 시 가족 대응",
    ],
    streamUid: "c5aabec1d93ff771f481f746d93c5505",
    streamConfigured: true,
    petitionTitle: "폭력범죄 재범방지 가족 탄원서 작성 및 예시자료",
    planTitle: "폭력범죄 재범방지 가족 실천계획서",
  },
  {
    key: "property-crime",
    categoryId: "family-property-crime",
    courseId: "family-property-crime-prevention",
    title: "재산범죄 재범방지 가족교육",
    description:
      "재산범죄와 관련된 문제행동과 재범 위험요인을 이해하고, 가족이 건전한 경제생활과 책임 있는 의사결정, 재범방지 실천을 지원할 수 있도록 구성한 교육입니다.",
    core: [
      "재산범죄 위험요인 이해",
      "경제적 위험상황 점검",
      "책임 있는 의사결정",
      "경제생활 관리",
      "가족과 함께하는 재범방지",
    ],
    streamUid: "FAMILY_PROPERTY_CRIME_VIDEO_ID",
    streamConfigured: false,
    petitionTitle: "재산범죄 재범방지 가족 탄원서 작성 및 예시자료",
    planTitle: "재산범죄 재범방지 가족 실천계획서",
  },
  {
    key: "alcohol-drug",
    categoryId: "family-alcohol-drug",
    courseId: "family-alcohol-drug-prevention",
    title: "알코올·약물중독 가족참여형 재범방지교육",
    description:
      "가족이 알코올·약물중독과 재발 위험요인을 이해하고, 잘못을 감싸거나 축소하지 않으면서 일상에서 회복과 재범방지 실천을 지원하는 방법을 배우는 가족교육입니다.",
    core: [
      "알코올·약물중독과 재발 위험요인 이해",
      "사용·음주로 이어질 수 있는 위험상황 이해",
      "잘못을 감싸거나 축소하지 않는 가족의 태도",
      "가족의 적절한 대응과 의사소통",
      "일상생활 속 재범방지 실천 지원",
      "지속적인 교육과 자기관리 지원",
    ],
    streamUid: "f89f7b0312ec19196b766b9a7ed22c5a",
    streamConfigured: true,
    petitionTitle: "재범방지 가족 탄원서 작성 및 예시자료",
    planTitle: "가족 재범방지 실천계획서",
  },
];

export const alcoholPersonalCourse = {
  courseId: "alcohol-relapse-prevention",
  title: "알코올 문제 이해 및 재발예방교육",
  streamUid: "ff834bae5ff79e1f1aeea1bddb0b79a6",
  topics: [
    "알코올 문제 이해",
    "자신의 음주습관 점검",
    "위험상황 인식",
    "재발 위험요인",
    "재발예방",
    "생활관리 및 실천",
  ],
} as const;

export const familyBasicIncludes = ["가족교육 영상", "가족 명의 교육 수료증"];
export const familyPracticeIncludes = [
  ...familyBasicIncludes,
  "가족 재범방지 실천계획서",
  "가족 탄원서 작성 및 예시자료",
];

export const familyComprehensiveProducts = [
  {
    id: "dui-family-counseling-comprehensive",
    price: 255000,
    categoryId: "dui",
    courseId: "dui-family-counseling-comprehensive",
    title: "음주운전 가족참여 심리상담 종합과정",
    familyCourseId: "family-dui-prevention",
    baseCourseId: "dui-cbt-advanced",
    includesAlcoholCourse: true,
    description:
      "심리상담 종합과정 전체에 가족참여형 재범방지교육을 더한 과정입니다. 당사자는 전문 심리상담과 재발방지교육을 받고, 가족은 음주운전 재발을 막기 위한 구체적인 대응·지원방법을 함께 배웁니다.",
    cardIncludes: [
      "심리상담 종합과정 전체",
      "전문 심리상담 및 맞춤형 상담자료",
      "알코올 문제 이해 및 재발예방교육·수료증",
      "음주운전 가족참여형 재범방지교육·가족 명의 수료증",
      "가족 재범방지 실천계획서",
      "가족 탄원서 작성 및 예시자료",
    ],
  },
  {
    id: "sexual-offense-family-counseling-comprehensive",
    price: 255000,
    displayDescription: "심리상담 종합과정 전체에 가족참여형 재범방지교육을 더한 과정입니다. 당사자는 전문 심리상담과 재범방지교육을 받고, 가족은 재범 위험요인을 이해하고 일상에서 필요한 대응·지원방법을 함께 배웁니다.",
    categoryId: "sexual-offense-prevention",
    courseId: "sexual-offense-family-counseling-comprehensive",
    title: "성범죄 가족참여 심리상담 종합과정",
    familyCourseId: "family-sexual-offense-prevention",
    baseCourseId: "sexual-offense-advanced",
    includesAlcoholCourse: false,
    description:
      "기존 심리상담 종합과정에 가족의 참여와 실천을 더한 리셋재범방지교육센터의 최상위 과정입니다. 전문 심리상담을 통해 교육대상자의 사건 경위와 현재 상태, 생활환경 및 재범방지 노력을 살펴보고, 가족도 별도의 재범방지교육에 참여하여 재범 위험요인을 이해하고 일상에서 적절한 경계와 지원방법을 실천할 수 있도록 합니다. 교육대상자의 변화 노력뿐 아니라 가족의 교육 참여와 구체적인 재범방지 지원·실천계획까지 다양한 자료에 충실히 담아 제공합니다.",
    cardIncludes: [
      "심리상담 종합과정 전체",
      "전문 심리상담 및 맞춤형 상담자료",
      "성범죄 심화 재범방지교육 및 이수자료",
      "성범죄 가족참여형 재범방지교육·가족 명의 수료증",
      "가족 재범방지 실천계획서",
      "가족 탄원서 작성 및 예시자료",
    ],
  },
  {
    id: "digital-sexual-crime-family-counseling-comprehensive",
    price: 255000,
    displayDescription: "심리상담 종합과정 전체에 가족참여형 재범방지교육을 더한 과정입니다. 당사자는 전문 심리상담과 재범방지교육을 받고, 가족은 디지털 환경의 위험요인을 이해하고 올바른 기기 이용과 재범방지를 위한 지원방법을 함께 배웁니다.",
    categoryId: "digital-sexual-crime-prevention",
    courseId: "digital-sexual-crime-family-counseling-comprehensive",
    title: "디지털성범죄 가족참여 심리상담 종합과정",
    familyCourseId: "family-sexual-offense-prevention",
    baseCourseId: "digital-sexual-crime-advanced",
    includesAlcoholCourse: false,
    description:
      "기존 심리상담 종합과정에 가족의 참여와 실천을 더한 리셋재범방지교육센터의 최상위 과정입니다. 전문 심리상담을 통해 교육대상자의 사건 경위와 현재 상태, 생활환경 및 재범방지 노력을 살펴보고, 가족도 재범방지교육에 참여하여 디지털 환경에서의 위험요인을 이해하고 일상에서 올바른 기기 이용과 재범방지를 지원할 수 있도록 합니다. 교육대상자의 변화 노력뿐 아니라 가족의 교육 참여와 구체적인 재범방지 지원·실천계획까지 다양한 자료에 충실히 담아 제공합니다.",
    cardIncludes: [
      "심리상담 종합과정 전체",
      "전문 심리상담 및 맞춤형 상담자료",
      "디지털성범죄 심화 재범방지교육 및 이수자료",
      "가족참여형 재범방지교육·가족 명의 수료증",
      "가족 재범방지 실천계획서",
      "가족 탄원서 작성 및 예시자료",
    ],
  },
  {
    id: "violence-family-counseling-comprehensive",
    price: 255000,
    displayDescription: "심리상담 종합과정 전체에 가족참여형 재범방지교육을 더한 과정입니다. 당사자는 전문 심리상담과 재범방지교육을 받고, 가족은 분노·갈등 등 위험상황을 이해하고 재범을 예방하기 위한 대응·지원방법을 함께 배웁니다.",
    categoryId: "violence-prevention",
    courseId: "violence-family-counseling-comprehensive",
    title: "폭력범죄 가족참여 심리상담 종합과정",
    familyCourseId: "family-violence-prevention",
    baseCourseId: "violence-advanced",
    includesAlcoholCourse: false,
    description:
      "기존 심리상담 종합과정에 가족의 참여와 실천을 더한 리셋재범방지교육센터의 최상위 과정입니다. 전문 심리상담을 통해 교육대상자의 사건 경위와 현재 상태, 생활환경 및 재범방지 노력을 살펴보고, 가족도 별도의 재범방지교육에 참여하여 분노·갈등 등 재범 위험상황을 이해하고 일상에서 비폭력적인 문제해결과 재범방지를 지원할 수 있도록 합니다. 교육대상자의 변화 노력뿐 아니라 가족의 교육 참여와 구체적인 재범방지 지원·실천계획까지 다양한 자료에 충실히 담아 제공합니다.",
    cardIncludes: [
      "심리상담 종합과정 전체",
      "전문 심리상담 및 맞춤형 상담자료",
      "폭력범죄 심화 재범방지교육 및 이수자료",
      "폭력범죄 가족참여형 재범방지교육·가족 명의 수료증",
      "가족 재범방지 실천계획서",
      "가족 탄원서 작성 및 예시자료",
    ],
  },
] as const;

export const familyRelations = [
  "부",
  "모",
  "배우자",
  "자녀",
  "형제",
  "자매",
  "조부",
  "조모",
  "기타",
] as const;
