import { duiPreventionCourseProduct, formatKrw } from "@/lib/course/product";
import { alcoholPersonalCourse, familyComprehensiveProducts, familyCourses } from "@/lib/course/family-education";

export type CourseModule = {
  id: string;
  title: string;
  minutes: number;
  summary: string;
  highlights: string[];
  actionChecklist: string[];
  secureVideoPath?: string;
  cloudflareStreamUid?: string;
  sourceCourseId?: string;
  sourceFileName?: string;
};

export type CourseDefinition = {
  id: string;
  categoryId?: string;
  productId?: string;
  canonicalCourseId?: string;
  planId?: "basic" | "premium" | "advanced" | "family-basic" | "family-practice" | "included";
  level?: "basic" | "advanced";
  title: string;
  certificateTitle?: string;
  subtitle: string;
  durationMinutes: number;
  priceKrw: number;
  priceLabel: string;
  caseTypes: string[];
  outputs: string[];
  accessValidMonths: number;
  accessValidLabel: string;
  modules: CourseModule[];
  documents?: Array<{ type: "course-certificate" | "cbt-completion" | "cbt-detail"; title: string; courseId?: string }>;
};

export const courseCatalog: CourseDefinition[] = [
  {
    id: duiPreventionCourseProduct.courseId,
    title: duiPreventionCourseProduct.courseTitle,
    subtitle: duiPreventionCourseProduct.description,
    durationMinutes: 40,
    priceKrw: duiPreventionCourseProduct.price,
    priceLabel: formatKrw(duiPreventionCourseProduct.price),
    accessValidMonths: 3,
    accessValidLabel: `결제일로부터 ${duiPreventionCourseProduct.durationDays}일`,
    caseTypes: ["음주운전"],
    outputs: ["음주운전 재범방지교육 수료증", "재발방지계획서", "음주예방실천계획서", "음주운전 재발방지 서약서"],
    modules: [
      {
        id: "dui-lesson-1",
        title: "음주운전의 실제 위험과 사고 흐름 이해",
        minutes: 10,
        summary: "음주운전이 단순 실수가 아니라 예측 가능한 위험 행동이라는 점을 사고 흐름 중심으로 정리합니다. 한 번의 선택이 본인, 동승자, 보행자, 가족에게 어떤 연쇄 영향을 만드는지 차분히 살펴봅니다.",
        highlights: [
          "음주운전이 발생하는 전형적 상황과 사고 전개 구조 이해",
          "사소한 거리, 늦은 시간, 익숙한 길이라는 자기합리화 점검",
          "피해가 개인 문제를 넘어 타인 안전 문제로 확장되는 이유 정리",
        ],
        actionChecklist: [
          "내가 음주 후 운전을 가볍게 여겼던 표현을 3가지 적어보기",
          "최근 6개월 내 음주 후 이동 결정 패턴 돌아보기",
          "다시 같은 상황이 오면 선택을 바꿀 대안을 한 문장으로 정리하기",
        ],
        secureVideoPath: "course-videos/rapid-sentencing-prep/lesson-1.mp4",
        cloudflareStreamUid: "18e5e8580ae0f6fab571db2d5193bb6d",
      },
      {
        id: "dui-lesson-2",
        title: "알코올이 판단력과 운전능력에 미치는 영향",
        minutes: 10,
        summary: "알코올이 반응속도, 시야, 거리감, 주의집중, 위험판단에 어떤 저하를 만드는지 이해합니다. 스스로 멀쩡하다고 느끼는 상태와 실제 수행능력 사이의 차이를 점검합니다.",
        highlights: [
          "취기 자각과 실제 운전 수행능력 저하가 다른 이유 이해",
          "반응 지연, 충동성 증가, 자신감 과잉이 위험해지는 과정 파악",
          "숙취 상태와 다음 날 운전 위험성까지 함께 점검",
        ],
        actionChecklist: [
          "술자리 후 스스로 괜찮다고 판단했던 기준 적어보기",
          "운전 대신 선택 가능한 귀가 수단 3개 정리하기",
          "숙취 운전 가능성까지 포함한 개인 금지 기준 세우기",
        ],
        secureVideoPath: "course-videos/rapid-sentencing-prep/lesson-2.mp4",
        cloudflareStreamUid: "7a574f444f3b34eb603494501a9ed21e",
      },
      {
        id: "dui-lesson-3",
        title: "사고 사례와 법적·사회적 책임 구조",
        minutes: 10,
        summary: "음주운전 사고가 발생했을 때 생기는 형사적 책임, 민사적 부담, 직장과 가족 관계의 손상 등 현실적인 결과를 사례 흐름으로 살펴봅니다. 결과를 두려움으로만 보는 것이 아니라 책임 인식의 출발점으로 정리합니다.",
        highlights: [
          "사고 유무와 관계없이 발생할 수 있는 법적 책임 범위 이해",
          "보험, 직장 신뢰, 가족 관계, 대외 평판에 미치는 영향 파악",
          "사건 이후 반복되는 변명 패턴과 책임 회피 언어 점검",
        ],
        actionChecklist: [
          "내 행동으로 영향받은 사람을 개인별로 적어보기",
          "사과가 필요한 대상과 방식 정리하기",
          "책임 회피성 표현 대신 사용할 문장 2개 적어보기",
        ],
        secureVideoPath: "course-videos/rapid-sentencing-prep/lesson-3.mp4",
        cloudflareStreamUid: "5771bda4237604069dd86e86913a7029",
      },
      {
        id: "dui-lesson-4",
        title: "인지행동기반 재발방지: 자동사고와 고위험 상황 점검",
        minutes: 10,
        summary: "음주 후 운전으로 이어지는 자동사고, 감정 반응, 행동 선택의 연결고리를 CBT 관점에서 점검합니다. 반복되는 고위험 상황을 구체적으로 분해하고 다른 선택을 준비합니다.",
        highlights: [
          "음주운전으로 이어지는 자동사고와 합리화 언어 파악",
          "감정, 장소, 관계, 시간대가 위험 행동에 미치는 영향 점검",
          "고위험 상황별 대안 사고와 행동 차단 전략 설계",
        ],
        actionChecklist: [
          "내가 반복해 온 자동사고 문장 3가지 적어보기",
          "고위험 상황을 감정, 사람, 장소 기준으로 분류하기",
          "위험 신호가 보일 때 사용할 대체 행동 2가지 정하기",
        ],
        secureVideoPath: "course-videos/rapid-sentencing-prep/lesson-4.mp4",
        cloudflareStreamUid: "7a35985c171706e94c26829f56f962fe",
      },
    ],
  },
];

export const defaultCourse = courseCatalog[0];

export const DUI_CBT_ADVANCED_COURSE_ID = "dui-cbt-advanced";
export const duiBasicModules = defaultCourse.modules;
export const duiCbtAdvancedModules: CourseModule[] = [
      {
        id: "dui-renewal-cbt-lesson-1",
        title: "인지행동기반 재발방지교육 1강",
        minutes: 10,
        summary: "CBT 기반 대처기술을 활용해 음주 약속 전후의 행동 기준, 도움 요청, 대체 이동수단, 자기점검 루틴을 재발방지 계획으로 정리합니다.",
        highlights: [
          "충동과 갈망이 올라오는 순간의 대처기술 이해",
          "실패 가능성을 전제로 한 2차, 3차 안전 계획 구성",
          "가족·직장과 공유할 재발방지 점검 루틴 설계",
        ],
        actionChecklist: [
          "위험 상황에서 사용할 멈춤 문장과 도움 요청 문장 만들기",
          "대리운전 실패 시 사용할 2차, 3차 대안 정리하기",
          "한 달간 점검할 CBT 재발방지 루틴 작성하기",
        ],
        secureVideoPath: "course-videos/rapid-sentencing-prep/lesson-5.mp4",
        cloudflareStreamUid: "69078c2f07f46678408c443910dd90fb",
      },
      {
        id: "dui-renewal-cbt-lesson-2",
        title: "인지행동기반 재발방지교육 2강",
        minutes: 10,
        summary: "자동사고와 인지 왜곡을 점검하고 위험 상황에서 사용할 대안 사고를 학습합니다.",
        highlights: ["자동사고 점검", "인지 왜곡 구분", "대안 사고 연습"],
        actionChecklist: ["위험 생각 기록", "대안 문장 작성", "실천 기준 점검"],
        cloudflareStreamUid: "0a1ea4e993bf77150188b4f1d2b50b07",
      },
      {
        id: "dui-renewal-cbt-lesson-3",
        title: "인지행동기반 재발방지교육 3강",
        minutes: 10,
        summary: "고위험 상황을 차단하고 지속 가능한 재발방지 실천계획을 완성합니다.",
        highlights: ["고위험 상황 차단", "도움 요청 계획", "재발방지 계획"],
        actionChecklist: ["차단 행동 정하기", "도움 요청 대상 정하기", "실천계획 작성"],
        cloudflareStreamUid: "14f0ca5fabcf5327c42a22a78c1d5183",
      },
];


export const CBT_COMPLETION_MODULES: CourseModule[] = duiCbtAdvancedModules.map((module, index) => ({
  ...module,
  title: "인지행동치료 " + (index + 1) + "강",
  sourceCourseId: DUI_CBT_ADVANCED_COURSE_ID,
}));


const preventionStreamUids = {
  violence: process.env.NEXT_PUBLIC_STREAM_UID_VIOLENCE_PREVENTION || "",
  gambling: process.env.NEXT_PUBLIC_STREAM_UID_GAMBLING_RELAPSE_PREVENTION || "",
  sexualOffense: process.env.NEXT_PUBLIC_STREAM_UID_SEXUAL_OFFENSE_PREVENTION || "",
  drug: process.env.NEXT_PUBLIC_STREAM_UID_DRUG_REHAB_PREVENTION || "",
  drugAddiction: process.env.NEXT_PUBLIC_STREAM_UID_DRUG_ADDICTION_RELAPSE_PREVENTION || process.env.NEXT_PUBLIC_STREAM_UID_DRUG_REHAB_PREVENTION || "9e7a8bca74cc08b48622a4dcf8df070f",
  digitalCrime: process.env.NEXT_PUBLIC_STREAM_UID_DIGITAL_CRIME_PREVENTION || "6ace367027be3fe294639343739e9af5",
  fraud: process.env.NEXT_PUBLIC_STREAM_UID_FRAUD_PREVENTION || "c3ee448bc45d30d329b76a89e2d1a547",
  unlicensedDriving: process.env.NEXT_PUBLIC_STREAM_UID_UNLICENSED_DRIVING_PREVENTION || "f581475c91de7f8574391ec5daebc008",
  hangoverDriving: process.env.NEXT_PUBLIC_STREAM_UID_HANGOVER_DRIVING_PREVENTION || "0a451904c6baea91ab32155f1df3e748",
  recklessRetaliatoryDriving: process.env.NEXT_PUBLIC_STREAM_UID_RECKLESS_RETALIATORY_DRIVING_PREVENTION || "d9d7d67167f1874a7b93a964746fb1a8",
  defamationInsult: process.env.NEXT_PUBLIC_STREAM_UID_DEFAMATION_INSULT_PREVENTION || "23341942e913deae11baabedcd24d95b",
  legalComplianceAwareness: process.env.NEXT_PUBLIC_STREAM_UID_LEGAL_COMPLIANCE_AWARENESS || "a2b66d1b575d82d361f7680ec1e7e48b",
  voicePhishing: process.env.NEXT_PUBLIC_STREAM_UID_VOICE_PHISHING_PREVENTION || "40db2b4735841194439c22e90d9665be",
  digitalSexualCrime: process.env.NEXT_PUBLIC_STREAM_UID_DIGITAL_SEXUAL_CRIME_PREVENTION || "fa6e84899afa4f5f1314b6c145c27feb",
  prostitution: process.env.NEXT_PUBLIC_STREAM_UID_PROSTITUTION_PREVENTION || "d01b607c43e0c6232706656082d044b8",
};

const LEGAL_COMPLIANCE_RENEWED_STREAM_UIDS = [
  "03e146cde3a00b1660abf2be6cb14557",
  "81b65f0dd5768938de2211905593c24f",
  "91df3554ec34a36a1908ef6c4528383b",
] as const;


const legalComplianceAwarenessModules: CourseModule[] = [
  {
    id: "legal-compliance-awareness-addon-lesson-1",
    title: "준법의식 교육 1강: 법질서와 사회적 책임",
    minutes: 10,
    summary: "법질서와 사회적 규범의 의미를 이해하고 개인의 선택이 타인의 권리와 사회적 신뢰에 미치는 영향을 점검합니다.",
    highlights: ["준법의식의 의미 이해", "법적 권리와 의무 점검", "사회적 책임 인식"],
    actionChecklist: ["내가 지켜야 할 핵심 법규 적기", "타인에게 미칠 영향 점검하기", "책임 있는 선택 기준 정하기"],
    cloudflareStreamUid: LEGAL_COMPLIANCE_RENEWED_STREAM_UIDS[0],
    sourceCourseId: "legal-compliance-awareness-basic",
    sourceFileName: "legal-compliance-awareness-part-1.mp4",
  },
  {
    id: "legal-compliance-awareness-addon-lesson-2",
    title: "준법의식 교육 2강: 자기합리화와 위험판단 점검",
    minutes: 10,
    summary: "위법행동으로 이어질 수 있는 자기합리화와 예외 만들기 사고를 살펴보고 올바른 판단 기준을 연습합니다.",
    highlights: ["자기합리화 파악", "예외 만들기 사고 점검", "행동 결과 예측"],
    actionChecklist: ["위험한 생각 기록하기", "대안 판단 문장 만들기", "행동 전 결과 확인하기"],
    cloudflareStreamUid: LEGAL_COMPLIANCE_RENEWED_STREAM_UIDS[1],
    sourceCourseId: "legal-compliance-awareness-basic",
    sourceFileName: "legal-compliance-awareness-part-2.mp4",
  },
  {
    id: "legal-compliance-awareness-addon-lesson-3",
    title: "준법의식 교육 3강: 준법 실천계획 수립",
    minutes: 10,
    summary: "위험 상황에서 멈추고 기준을 확인하며 필요한 도움을 요청하는 생활 속 준법 실천계획을 수립합니다.",
    highlights: ["위험 상황 멈춤", "법적 기준 확인", "도움 요청과 점검 루틴"],
    actionChecklist: ["멈춤 기준 정하기", "확인할 기관과 사람 정하기", "정기적인 준법 점검계획 작성하기"],
    cloudflareStreamUid: LEGAL_COMPLIANCE_RENEWED_STREAM_UIDS[2],
    sourceCourseId: "legal-compliance-awareness-basic",
    sourceFileName: "legal-compliance-awareness-part-3.mp4",
  },
];

function withLegalComplianceAddonModules(seed: PreventionCategorySeed, modules: CourseModule[]) {
  if (seed.categoryId === "legal-compliance-awareness") return modules;
  return [...modules, ...legalComplianceAwarenessModules];
}

function withLegalComplianceAddonOutputs(seed: PreventionCategorySeed, outputs: string[]) {
  if (seed.categoryId === "legal-compliance-awareness") return outputs;
  return [...outputs, "준법의식 교육", "준법의식 교육 수료증"];
}

function withLegalComplianceAddonDocuments(seed: PreventionCategorySeed, documents: NonNullable<CourseDefinition["documents"]>) {
  if (seed.categoryId === "legal-compliance-awareness") return documents;
  return [...documents, { type: "course-certificate" as const, title: "준법의식 교육 수료증", courseId: "legal-compliance-awareness-basic" }];
}

const digitalCrimeAdvancedModules: CourseModule[] = [
  {
    id: "digital-crime-cbt-lesson-1",
    title: "인지행동치료 감정·생각·온라인 행동 연결 과정",
    minutes: 10,
    summary: "디지털범죄로 이어질 수 있는 감정, 자동적 생각, 정당화, 온라인 행동의 연결 과정을 점검하고 대안 행동을 정리합니다.",
    highlights: ["분노·질투·수치심·외로움 등 위험감정 파악", "온라인 행동 직전의 자동적 생각과 책임 회피 사고 점검", "충동이 생겼을 때 사용할 멈춤 행동 설계"],
    actionChecklist: ["내 위험감정 3가지 적기", "자주 떠오르는 정당화 문장 바꾸기", "30분 멈춤과 도움 요청 순서 정하기"],
    sourceCourseId: "digital-crime-advanced",
    cloudflareStreamUid: "7c452891a700328cdb8f56cb39260970",
    sourceFileName: "cbt-relapse-prevention-lesson-1.mp4",
  },
  {
    id: "digital-crime-cbt-lesson-2",
    title: "인지행동치료 디지털 환경관리와 피해자 보호계획",
    minutes: 10,
    summary: "위험 계정, 사이트, 채팅방, 야간 사용, 음주 후 사용 같은 환경 요인을 관리하고 피해자 접촉과 2차 피해를 방지하는 계획을 세웁니다.",
    highlights: ["위험 계정·사이트·채팅방 관리", "피해자 접촉과 2차 피해 방지 원칙", "30일 실천계획과 도움 요청 체계 구성"],
    actionChecklist: ["위험한 온라인 환경 목록 작성", "접촉 금지 행동 기준 정리", "4주 실천계획 점검표 만들기"],
    sourceCourseId: "digital-crime-advanced",
    cloudflareStreamUid: "afa89d104a50e779ee12112f1ec59655",
    sourceFileName: "cbt-relapse-prevention-lesson-2.mp4",
  },
];

type PreventionCategorySeed = {
  categoryId: string;
  productPrefix: string;
  basicProductId?: string;
  advancedProductId?: string;
  canonicalCourseId?: string;
  baseLessonId: string;
  dedicatedBasicForAllMembers?: boolean;
  title: string;
  caseType: string;
  streamUid: string;
  sourceFileName: string;
  documentTitles: string[];
};

const RENEWED_CBT_STREAM_UIDS = [
  "69078c2f07f46678408c443910dd90fb",
  "0a1ea4e993bf77150188b4f1d2b50b07",
  "14f0ca5fabcf5327c42a22a78c1d5183",
] as const;

const renewedCourseStreamUids: Record<string, readonly string[]> = {
  "digital-crime": ["b3924217097692f0d6c91c3da25850b3", "08bfbfc01c6ae2e7f5298643f14fa8ee", "dc8118b59add16c762e01f4a852e7e62"],
  "hangover-driving-prevention": ["4fe8e93717e2eb7ba5023a1a54d4410b", "76d871ec7849bcfc1c604dbf93d10cef", "a012607e177a2b1d33ef10d9280e2daa"],
  "obstruction-public-duty-prevention": ["ca09f6b9b6a10265854defb5d1410189", "2be6e80dcb6683c127c6c60defd3cc43", "20d4390dae083bf9b3b147bfb3444427"],
  "sexual-offense-prevention": ["638dad183f865cbd3eb1088719dd0e65", "c95ba0f18b791797d853a4eb38f4df98", "4a15f40ea2b9ad36dd04793db21bfd3c"],
  "digital-sexual-crime-prevention": ["481343cb43d6314ca14c4a01d81e47ce", "620513c6cf298425ab9f14163b6d14b9", "796374135e9ea8f03d482bb09a4473c6", "9805d05942533748ab59626f19018af2"],
  "legal-compliance-awareness": LEGAL_COMPLIANCE_RENEWED_STREAM_UIDS,
  "violence-prevention": ["6704125cc3c842e7ad93c8fce20c1d0d", "62875dc43a434f7d91c1cd486e06f8ca", "25b76d09cfc80491c0a298d2bb42befa"],
  "voice-phishing-prevention": ["fa406452fe96d8760b32cf29f7dae639", "25b529f1d50332850d97bf0a64465757", "3c945a9e5c663c7b9e25a518723ff89d"],
  "prostitution-prevention": ["3dc794300edc56256af0b8df1a346706", "8286951df469c6987c283cf83fba58dd", "5a05b0688a11ce36e5d00e0b7de291b2"],
  "fraud-prevention": ["d42c1e53cd4a52c5a6b0f89562897aca", "1fe55d4dab67829701c1705d645ca7e6"],
  "gambling-venue-prevention": ["e8cd5620055fe7b890740ea14df0c016", "32e2485798f8ce1ebd669763046e6c66", "03b6ee81ad4b7ef0873a0957cb090959"],
  "corporate-crime-prevention": ["79eb2d55a5e3e30c148936ebfdb50158", "42448f5db206d32661e9795f684c85c2", "9e96d11370c92a5485aa9667a5d1fb5d"],
  "property-crime-prevention": ["2d0da5e5928aefb95d676e5071a0e6f2", "ab6d48b86e4950d3dcfef7fc89442357", "ebf19dbd79620e1d193e85c896b53a32"],
  "school-violence-prevention": ["7628afd495b479d76331f78c27ce3de5", "a9042d52dc6289cdc07038b1a270339a", "b715d844c8d7a88a70b5a87ba907e3b6", "8a087a59760de540ed7ef7d890ddf560"],
  "domestic-violence-prevention": ["251515823d3c29f113255d2f19345fcb", "9944493ce83b7cc97b8a0103acdcc10e", "dfd43c7b44c676a52a837d4e3027b434", "6e1f24e223c5713aa17ab8f9a3506224"],
  "gambling-relapse-prevention": ["685dbab9daf884cc22a500233ee4f995", "3fb8eb7c921a814de36f309833609b30", "073eec027813365500760a003625c9b3"],
  "defamation-insult-prevention": ["a0221ac500b085a6767c1d96752c8cd9", "515f656206e0dcf0127d438811297dd9", "bdc7a3f07685c2d7f95cfab21917f020"],
  "unlicensed-driving-prevention": ["2f59dc57a8f226037fdaebe17a02bbe1", "c577532f6a11863aa8a9f8891e7e3b49", "3bc47e388922e16ecfd07e765844d5a9", "01a0a979ba2db42f5c802b8699938ce0"],
  "drug-rehab-prevention": ["c10039be1ce7cf9377103276744449a5", "320a5e5d977de621b4c390c71bb92e23", "59a2d0e60a43ac807a3c0c595b5caa67"],
  "reckless-retaliatory-driving-prevention": ["392c08db687ed1145357f3d17f9669a5", "4bc74895c1b0cf874f8bac9dc0e8e655", "8ea1106c4640b6e1b268b0f03f104735"],
};

export const COURSE_UPDATE_SIGNUP_AT = Date.parse("2026-12-01T12:54:43Z");

const previousBasicModules = new Map<string, CourseModule[]>();

export const renewedCourseCurricula: Record<string, readonly string[]> = {
  dui: ["음주운전의 개념과 주요 위험성", "혈중알코올농도와 형사·행정적 책임", "음주가 판단력과 운전능력에 미치는 영향", "숙취운전의 위험성과 예방 필요성", "음주운전 반복 과정과 재발 위험 요인", "음주운전을 정당화하는 인지왜곡 점검", "고위험 상황별 대체 교통수단 및 대응계획", "음주운전 재발방지 실천계획 수립"],
  "reckless-retaliatory-driving": ["난폭운전과 보복운전의 개념 및 차이", "주요 위험운전 유형과 법적 책임", "교통사고 피해 및 형사·행정처분 이해", "운전 중 분노 유발 요인과 위험 신호", "적대적 사고와 인지왜곡 점검", "분노 및 충동조절 방법 학습", "STOP 기법과 안전운전 행동훈련", "재범방지를 위한 30일 실천계획"],
  "domestic-violence": ["가정폭력의 개념과 주요 유형", "가정폭력 발생 실태 및 반복 위험성", "폭력의 순환고리와 재발 요인 이해", "배우자·자녀·가족에게 미치는 피해", "폭력 위험행동 및 자기점검", "분노조절과 비폭력적 갈등 해결", "존중과 공감에 기반한 의사소통", "가정폭력 재발방지 실천계획 수립"],
  gambling: ["도박의 개념과 법적 책임 이해", "도박의 위험성과 중독 발생 구조", "뇌 보상회로와 도파민의 작용", "손실 추격과 통제 착각 등 인지왜곡", "도박 충동 및 고위험 상황 파악", "도박으로 인한 경제적·사회적 피해", "STOP 기법과 도박 접근 차단 전략", "재발방지를 위한 30일 실천계획"],
  "digital-sexual-crime": ["디지털성범죄의 개념과 주요 유형", "성적 자기결정권과 동의의 중요성", "불법촬영·유포·소지의 법적 책임", "딥페이크 범죄의 위험성과 피해", "디지털성범죄 피해 및 2차 피해 이해", "성적 충동과 인지왜곡 점검", "STOP 기법과 디지털 위험행동 차단", "디지털성범죄 재발방지 실천계획"],
  drug: ["마약류의 종류와 주요 특성", "마약류 사용·소지·유통의 법적 책임", "마약류 범죄의 개인적·사회적 피해", "중독과 뇌 보상체계 및 도파민 작용", "약물 갈망과 재사용 위험 요인", "중독 관련 인지왜곡과 합리화 점검", "STOP 기법과 약물 유혹 차단 전략", "재사용 예방을 위한 30일 실천계획"],
  "unlicensed-driving": ["무면허운전의 개념과 주요 유형", "운전면허 취소·정지 등 자격 기준", "무면허운전의 형사처벌과 법적 책임", "교통사고 발생 위험 및 사회적 피해", "무면허운전을 유발하는 인지왜곡", "위험 상황별 안전한 대체 이동방법", "STOP 기법을 활용한 행동중단 훈련", "무면허운전 재발방지 실천계획"],
  "voice-phishing": ["보이스피싱 범죄의 구조와 주요 수법", "현금수거·전달 등 범죄 가담 유형", "범죄 가담행위별 형사책임 이해", "피해자의 경제적·심리적 피해 인식", "범죄 가담을 유발하는 위험 신호", "범죄행동의 합리화와 인지왜곡 점검", "STOP 기법과 범죄 제안 거절훈련", "범죄 재가담 방지를 위한 실천계획"],
  fraud: ["사기범죄의 개념과 주요 구성요건", "기망행위와 재산상 피해의 이해", "사기범죄의 유형과 형사책임", "사기행위가 피해자에게 미치는 영향", "범행을 정당화하는 인지왜곡 점검", "실제 사례를 통한 위험행동 분석", "STOP 기법과 합법적 대안 선택훈련", "사기범죄 재발방지 30일 실천계획"],
  prostitution: ["성매매의 개념과 주요 범죄 유형", "성매매·알선·강요·착취의 법적 구분", "성매매 관련 형사처벌과 법적 책임", "성매매 및 성착취의 개인·사회적 영향", "성매매를 유발하는 심리적 위험 요인", "성매매 관련 인지왜곡과 합리화 점검", "STOP 기법과 위험환경 회피 전략", "성매매 재발방지 30일 실천계획"],
  "sexual-offense": ["성폭력의 개념과 주요 범죄 유형", "성적 자기결정권과 동의의 중요성", "타인의 경계 존중과 권력관계 이해", "성범죄 발생 과정과 행동사슬 분석", "성적 충동 및 인지왜곡 점검", "디지털성범죄와 2차 피해 예방", "STOP 기법과 건강한 의사소통 훈련", "성범죄 재발방지 실천계획 수립"],
  "defamation-insult": ["악플·모욕·명예훼손의 개념과 차이", "표현의 자유와 정당한 비판의 범위", "형법 및 정보통신망법상 법적 책임", "온라인 게시물 확산과 피해의 심각성", "허위사실 유포 및 명예훼손 위험성", "실제 사례를 통한 위법행동 판단훈련", "ABC 사고 점검과 STOP 충동조절 기법", "올바른 온라인 표현 및 재발방지 실천계획"],
  "gambling-venue": ["도박장 개설과 가담 책임", "도박중독과 이용자·가족의 피해", "재가담 위험요인과 실천계획", "경제적 압박과 고수익 제안", "범죄 관련 관계와 생활환경 점검", "범죄행동의 합리화 점검", "STOP 기법과 불법 제안 거절", "합법적 경제활동과 30일 실천계획"],
  "corporate-crime": ["횡령·배임·담합과 업무상 책임", "부정행위 삼각형과 이해관계자의 피해", "준법경영과 내부통제", "업무 권한과 이해충돌 점검", "공정한 거래와 의사결정", "압박과 범죄행동의 합리화 점검", "업무 보류·확인·검토 요청·기록", "피해회복과 30일 준법 실천계획"],
  "property-crime": ["재산범죄의 개념과 주요 유형", "절도·횡령·배임·손괴·장물범죄의 차이", "재산범죄의 형사처벌과 법적 책임", "피해자의 경제적 손실과 신뢰 훼손", "재산범죄를 유발하는 심리적 위험 요인", "범죄행동의 합리화와 인지왜곡 점검", "STOP 기법과 합법적 대안 선택훈련", "재산범죄 재발방지 30일 실천계획"],
  "legal-compliance-awareness": ["법치주의의 개념과 준법의식의 중요성", "법적 권리와 의무 및 사회적 책임", "법 이해·권리 존중·결과 예측 등 핵심 역량", "형사사법체계 개편과 기관별 역할 이해", "위법행위에 따른 형사·민사·행정적 책임", "위법행동을 유발하는 인지왜곡 점검", "실제 사례를 통한 준법 판단 및 충동조절", "LAWFUL 점검과 재범방지 실천계획"],
  violence: ["폭력의 개념과 주요 유형", "신체적·언어적·정서적 폭력의 이해", "폭력행위의 형사처벌과 법적 책임", "폭력행동의 반복 과정과 위험 요인", "피해자의 신체적·심리적 피해 인식", "분노조절과 공격적 사고의 인지적 점검", "STOP 기법과 비폭력적 갈등 해결훈련", "폭력 재발방지를 위한 행동 실천계획"],
  "school-violence": ["학교폭력의 개념과 주요 유형", "장난·갈등·학교폭력의 차이 이해", "학교폭력 발생 실태와 반복 위험성", "학교폭력이 피해학생에게 미치는 영향", "사이버폭력의 유형과 온라인 피해 예방", "학교폭력 반복 과정과 위험행동 점검", "STOP 기법과 건강한 갈등 해결·의사소통", "학교폭력 재발방지 실천계획 수립"],
};

export function getRenewedCourseCurriculum(courseId?: string | null) {
  const normalized = String(courseId || "");
  const keys = Object.keys(renewedCourseCurricula).filter((key) => key !== "dui").sort((a, b) => b.length - a.length);
  const key = keys.find((item) => normalized.includes(item)) || (normalized.includes("dui") ? "dui" : "");
  return key ? renewedCourseCurricula[key] : null;
}

export const preventionCategorySeeds: PreventionCategorySeed[] = [
  {
    categoryId: "violence-prevention",
    productPrefix: "violence",
    baseLessonId: "violence-prevention-lesson-1",
    title: "폭력범죄 재범방지교육",
    caseType: "폭력범죄",
    streamUid: preventionStreamUids.violence,
    sourceFileName: "폭력방지교육_vrew_내보내기.mp4",
    documentTitles: ["폭력범죄 재범방지계획서", "폭력예방 실천계획서", "폭력범죄 재범방지 서약서"],
  },
  {
    categoryId: "gambling-relapse-prevention",
    productPrefix: "gambling",
    baseLessonId: "gambling-relapse-prevention-lesson-1",
    title: "도박중독 재발방지교육",
    caseType: "도박중독",
    streamUid: preventionStreamUids.gambling,
    sourceFileName: "도박중독재범방지_vrew_내보내기.mp4",
    documentTitles: ["도박중독 재발방지계획서", "도박예방 실천계획서", "도박중독 재발방지 서약서"],
  },
  {
    categoryId: "sexual-offense-prevention",
    productPrefix: "sexual-offense",
    baseLessonId: "sexual-offense-prevention-lesson-1",
    title: "성범죄 재범방지교육",
    caseType: "성범죄",
    streamUid: preventionStreamUids.sexualOffense,
    sourceFileName: "성폭력재벙예방교육_vrew_내보내기.mp4",
    documentTitles: ["성범죄 재범방지계획서", "성범죄예방 실천계획서", "성범죄 재범방지 서약서"],
  },
  {
    categoryId: "prostitution-prevention",
    productPrefix: "prostitution",
    baseLessonId: "prostitution-prevention-lesson-1",
    title: "성매매 재범방지교육",
    caseType: "성매매",
    streamUid: preventionStreamUids.prostitution,
    sourceFileName: "prostitution-prevention.mp4",
    documentTitles: ["성매매 재발방지계획서", "성매매 예방 실천계획서", "성매매 재범방지 서약서"],
  },
  {
    categoryId: "drug-rehab-prevention",
    productPrefix: "drug-addiction",
    basicProductId: "drug-addiction-basic",
    advancedProductId: "drug-addiction-premium",
    canonicalCourseId: "drug-addiction-relapse-prevention",
    baseLessonId: "drug-addiction-relapse-prevention-lesson-1",
    title: "마약중독 재범방지교육",
    caseType: "마약중독",
    streamUid: preventionStreamUids.drugAddiction,
    sourceFileName: "마약중독.mp4",
    documentTitles: ["마약범죄 재범방지계획서", "마약범죄 재범방지서약서", "마약범죄 재범방지실천계획서"],
  },
  {
    categoryId: "digital-crime",
    productPrefix: "digital-crime",
    baseLessonId: "digital-crime-main-lecture",
    title: "디지털범죄 재범방지교육",
    caseType: "디지털범죄",
    streamUid: preventionStreamUids.digitalCrime,
    sourceFileName: "digital-crime-prevention.mp4",
    documentTitles: ["디지털범죄 재발방지계획서", "디지털범죄 재범방지 실천계획서", "디지털범죄 재범방지 실천서약서"],
  },
  {
    categoryId: "fraud-prevention",
    productPrefix: "fraud",
    baseLessonId: "fraud-prevention-lesson-1",
    title: "사기 재범방지교육",
    caseType: "사기범죄",
    streamUid: preventionStreamUids.fraud,
    sourceFileName: "fraud-prevention.mp4",
    documentTitles: ["사기범죄 재범방지계획서", "사기범죄 예방 실천계획서", "사기범죄 재범방지 서약서"],
  },
  {
    categoryId: "unlicensed-driving-prevention",
    productPrefix: "unlicensed-driving",
    baseLessonId: "unlicensed-driving-prevention-lesson-1",
    title: "무면허운전 재범방지교육",
    caseType: "무면허운전",
    streamUid: preventionStreamUids.unlicensedDriving,
    sourceFileName: "unlicensed-driving-prevention.mp4",
    documentTitles: ["무면허운전 재범방지계획서", "무면허운전 예방 실천계획서", "무면허운전 재범방지 서약서"],
  },
  {
    categoryId: "hangover-driving-prevention",
    productPrefix: "hangover-driving",
    baseLessonId: "hangover-driving-prevention-lesson-1",
    title: "숙취운전 재발방지교육",
    caseType: "숙취운전",
    streamUid: preventionStreamUids.hangoverDriving,
    sourceFileName: "hangover-driving-prevention.mp4",
    documentTitles: ["숙취운전 재발방지계획서", "숙취운전 예방 실천계획서", "숙취운전 재발방지 서약서"],
  },
  {
    categoryId: "obstruction-public-duty-prevention",
    productPrefix: "obstruction-public-duty",
    baseLessonId: "obstruction-public-duty-prevention-lesson-1",
    title: "공무집행방해 재범방지교육",
    caseType: "공무집행방해",
    streamUid: "ca09f6b9b6a10265854defb5d1410189",
    sourceFileName: "obstruction-public-duty-prevention.mp4",
    documentTitles: ["공무집행방해 재발방지계획서", "공무집행방해 재발방지실천계획서", "공무집행방해 재발방지서약서"],
  },
  {
    categoryId: "reckless-retaliatory-driving-prevention",
    productPrefix: "reckless-retaliatory-driving",
    baseLessonId: "reckless-retaliatory-driving-prevention-lesson-1",
    title: "난폭·보복운전 재범방지교육",
    caseType: "난폭·보복운전",
    streamUid: preventionStreamUids.recklessRetaliatoryDriving,
    sourceFileName: "reckless-retaliatory-driving-prevention.mp4",
    documentTitles: ["난폭·보복운전 재범방지계획서", "난폭·보복운전 예방 실천계획서", "난폭·보복운전 재범방지 서약서"],
  },
  {
    categoryId: "defamation-insult-prevention",
    productPrefix: "defamation-insult",
    baseLessonId: "defamation-insult-prevention-lesson-1",
    title: "악플·모욕·명예훼손 재범방지교육",
    caseType: "악플·모욕·명예훼손",
    streamUid: preventionStreamUids.defamationInsult,
    sourceFileName: "defamation-insult-prevention.mp4",
    documentTitles: ["악플·모욕·명예훼손 재범방지계획서", "악플·모욕·명예훼손 예방 실천계획서", "악플·모욕·명예훼손 재범방지 서약서"],
  },
  {
    categoryId: "voice-phishing-prevention",
    productPrefix: "voice-phishing",
    baseLessonId: "voice-phishing-prevention-lesson-1",
    title: "보이스피싱 재범방지교육",
    caseType: "보이스피싱",
    streamUid: preventionStreamUids.voicePhishing,
    sourceFileName: "voice-phishing-prevention.mp4",
    documentTitles: ["보이스피싱 재범방지계획서", "보이스피싱 예방 실천계획서", "보이스피싱 재범방지 서약서"],
  },
  {
    categoryId: "digital-sexual-crime-prevention",
    productPrefix: "digital-sexual-crime",
    baseLessonId: "digital-sexual-crime-prevention-lesson-1",
    title: "디지털성범죄 재범방지교육",
    caseType: "디지털성범죄",
    streamUid: preventionStreamUids.digitalSexualCrime,
    sourceFileName: "digital-sexual-crime-prevention.mp4",
    documentTitles: ["디지털성범죄 재범방지계획서", "디지털성범죄 예방 실천계획서", "디지털성범죄 재범방지 서약서"],
  },
  {
    categoryId: "legal-compliance-awareness",
    productPrefix: "legal-compliance-awareness",
    baseLessonId: "legal-compliance-awareness-lesson-1",
    title: "준법의식 교육",
    caseType: "준법의식",
    streamUid: preventionStreamUids.legalComplianceAwareness,
    sourceFileName: "legal-compliance-awareness.mp4",
    documentTitles: ["준법의식 개선계획서", "준법생활 실천계획서", "준법의식 실천 서약서"],
  },
  {
    categoryId: "gambling-venue-prevention", productPrefix: "gambling-venue", baseLessonId: "gambling-venue-prevention-lesson-1",
    dedicatedBasicForAllMembers: true,
    title: "도박장개설죄 재범방지교육", caseType: "도박장개설죄", streamUid: "e8cd5620055fe7b890740ea14df0c016", sourceFileName: "gambling-venue-prevention.mp4",
    documentTitles: ["도박장 개설 재발방지계획서", "도박장 개설 재발방지 실천계획서", "도박장 개설 재발방지서약서"],
  },
  {
    categoryId: "corporate-crime-prevention", productPrefix: "corporate-crime", baseLessonId: "corporate-crime-prevention-lesson-1",
    dedicatedBasicForAllMembers: true,
    title: "횡령,배임,담합 등 기업범죄 재범방지교육", caseType: "기업범죄", streamUid: "79eb2d55a5e3e30c148936ebfdb50158", sourceFileName: "corporate-crime-prevention.mp4",
    documentTitles: ["기업범죄 재발방지계획서", "기업범죄 재발방지 실천계획서", "기업범죄 재발방지서약서"],
  },
  {
    categoryId: "property-crime-prevention", productPrefix: "property-crime", baseLessonId: "property-crime-prevention-lesson-1",
    title: "재산범죄 재범방지교육", caseType: "재산범죄", streamUid: "", sourceFileName: "property-crime-prevention.mp4",
    documentTitles: ["재산범죄 재범방지계획서", "재산범죄 예방 실천계획서", "재산범죄 재범방지 서약서"],
  },
  {
    categoryId: "school-violence-prevention", productPrefix: "school-violence", baseLessonId: "school-violence-prevention-lesson-1",
    title: "학교폭력 재발방지교육", caseType: "학교폭력", streamUid: "", sourceFileName: "school-violence-prevention.mp4",
    documentTitles: ["학교폭력 재발방지계획서", "학교폭력 예방 실천계획서", "학교폭력 재발방지 서약서"],
  },
  {
    categoryId: "domestic-violence-prevention", productPrefix: "domestic-violence", baseLessonId: "domestic-violence-prevention-lesson-1",
    title: "가정폭력 재발방지교육", caseType: "가정폭력", streamUid: "", sourceFileName: "domestic-violence-prevention.mp4",
    documentTitles: ["가정폭력 재발방지계획서", "가정폭력 예방 실천계획서", "가정폭력 재발방지 서약서"],
  },
];

function buildPreventionModule(seed: PreventionCategorySeed): CourseModule {
  return {
    id: seed.baseLessonId,
    title: seed.title,
    minutes: 30,
    summary: seed.title + "입니다. 사건 이후 위험요인을 점검하고 재범·재발 방지를 위한 실천 기준을 정리합니다.",
    highlights: [
      seed.caseType + " 관련 위험상황과 반복 패턴 점검",
      "책임 인식과 피해 예방 관점 정리",
      "재범·재발 방지를 위한 구체적 실천 계획 수립",
    ],
    actionChecklist: [
      "반복 위험상황을 3가지로 정리하기",
      "위험 신호가 보일 때 사용할 중단 행동 정하기",
      "재범·재발 방지를 위한 생활 기준 한 문장 작성하기",
    ],
    cloudflareStreamUid: seed.streamUid,
    sourceFileName: seed.sourceFileName,
  };
}

function buildRenewedPreventionModules(seed: PreventionCategorySeed) {
  const dedicatedUids = renewedCourseStreamUids[seed.categoryId];
  if (!dedicatedUids) return null;
  const curriculum = getRenewedCourseCurriculum(seed.productPrefix) || [];
  const dedicated = dedicatedUids.map((uid, index) => ({
    ...buildPreventionModule(seed),
    id: `${seed.productPrefix}-renewal-lesson-${index + 1}`,
    title: `${seed.title} ${index + 1}강${curriculum[index] ? `: ${curriculum[index]}` : ""}`,
    minutes: 10,
    cloudflareStreamUid: uid,
    sourceFileName: `${seed.productPrefix}-renewal-lesson-${index + 1}.mp4`,
  }));
  const common = RENEWED_CBT_STREAM_UIDS.map((uid, index) => ({
    id: `${seed.productPrefix}-renewal-cbt-lesson-${index + 1}`,
    title: `인지행동기반 재발방지교육 ${index + 1}강${curriculum[Math.max(dedicatedUids.length, 5) + index] ? `: ${curriculum[Math.max(dedicatedUids.length, 5) + index]}` : ""}`,
    minutes: 10,
    summary: "인지행동기반으로 위험 생각과 행동 패턴을 점검하고 재발방지 실천계획을 세웁니다.",
    highlights: ["자동사고 점검", "고위험 상황 구분", "대안 행동 설계"],
    actionChecklist: ["위험 신호 기록", "대안 행동 정하기", "실천계획 점검"],
    cloudflareStreamUid: uid,
    sourceCourseId: seed.productPrefix + "-advanced",
    sourceFileName: `renewal-cbt-lesson-${index + 1}.mp4`,
  }));
  return { dedicated, common };
}

export const newPreventionCourseCatalog: CourseDefinition[] = preventionCategorySeeds.flatMap((seed) => {
  const baseModule = buildPreventionModule(seed);
  const renewedModules = buildRenewedPreventionModules(seed);
  const basicProductId = seed.basicProductId || seed.productPrefix + "-basic";
  const advancedProductId = seed.advancedProductId || seed.productPrefix + "-advanced";
  const basicModules = renewedModules?.dedicated || [baseModule];
  if (renewedModules && !seed.dedicatedBasicForAllMembers) {
    previousBasicModules.set(basicProductId, [...basicModules, ...renewedModules.common]);
  }
  const advancedModules = withLegalComplianceAddonModules(
    seed,
    [...basicModules, ...(renewedModules?.common || CBT_COMPLETION_MODULES)],
  );
  const common = {
    categoryId: seed.categoryId,
    canonicalCourseId: seed.canonicalCourseId,
    certificateTitle: seed.title,
    subtitle: seed.title + " 온라인 교육과 수료증 발급 과정입니다.",
    accessValidMonths: 3,
    accessValidLabel: "결제일로부터 90일",
    caseTypes: [seed.caseType],
  };
  return [
    {
      ...common,
      id: basicProductId,
      productId: basicProductId,
      planId: "basic" as const,
      level: "basic" as const,
      title: seed.title + " 기본 수료과정",
      certificateTitle: seed.title,
      durationMinutes: basicModules.reduce((total, module) => total + module.minutes, 0),
      priceKrw: 49000,
      priceLabel: formatKrw(49000),
      outputs: [seed.title + " 수료증", ...seed.documentTitles],
      modules: basicModules,
      documents: [{ type: "course-certificate" as const, title: seed.title + " 수료증" }],
    },
    {
      ...common,
      id: advancedProductId,
      productId: advancedProductId,
      planId: seed.advancedProductId === "drug-addiction-premium" ? "premium" as const : "advanced" as const,
      level: "advanced" as const,
      title: seed.title + " 심화이수과정",
      certificateTitle: seed.title,
      durationMinutes: advancedModules.reduce((total, module) => total + module.minutes, 0),
      priceKrw: 99000,
      priceLabel: formatKrw(99000),
      outputs: withLegalComplianceAddonOutputs(seed, [seed.title + " 수료증", ...seed.documentTitles, "인지행동기반 재발방지교육 이수증", "재범방지 교육 이수 상세 내역서"]),
      modules: advancedModules,
      documents: withLegalComplianceAddonDocuments(seed, [
        { type: "course-certificate" as const, title: seed.title + " 수료증" },
        { type: "cbt-completion" as const, title: "인지행동기반 재발방지교육 이수증", courseId: advancedProductId },
        { type: "cbt-detail" as const, title: "재범방지 교육 이수 상세 내역서", courseId: advancedProductId },
      ]),
    },
  ];
});

export const familyCourseCatalog: CourseDefinition[] = [
  ...familyCourses.map((course) => ({
    id: course.courseId,
    categoryId: course.categoryId,
    productId: course.courseId + "-basic",
    planId: "family-basic" as const,
    level: "basic" as const,
    title: course.title,
    certificateTitle: course.title,
    subtitle: course.description,
    durationMinutes: 30,
    priceKrw: 39000,
    priceLabel: formatKrw(39000),
    caseTypes: [course.title.replace(" 재범방지 가족교육", "")],
    outputs: [course.title + " 수료증", course.planTitle, course.petitionTitle],
    accessValidMonths: 3,
    accessValidLabel: "결제일로부터 90일",
    modules: [{ id: course.courseId + "-lesson-1", title: course.title, minutes: 30, summary: course.description, highlights: course.core.slice(0, 3), actionChecklist: course.core.slice(3), cloudflareStreamUid: course.streamConfigured ? course.streamUid : "", sourceFileName: course.title + ".mp4" }],
    documents: [{ type: "course-certificate" as const, title: course.title + " 수료증" }],
  })),
  {
    id: alcoholPersonalCourse.courseId, categoryId: "alcohol-relapse-prevention", productId: alcoholPersonalCourse.courseId,
    planId: "included", level: "basic", title: alcoholPersonalCourse.title, certificateTitle: alcoholPersonalCourse.title,
    subtitle: "알코올 문제와 재발 위험요인을 점검하고 생활관리 및 실천계획을 세우는 본인 대상 교육입니다.",
    durationMinutes: 30, priceKrw: 0, priceLabel: "패키지 포함", caseTypes: ["알코올 문제"], outputs: [alcoholPersonalCourse.title + " 수료증"],
    accessValidMonths: 3, accessValidLabel: "결제일로부터 90일",
    modules: [{ id: "alcohol-relapse-prevention-lesson-1", title: alcoholPersonalCourse.title, minutes: 30, summary: "알코올 문제 이해, 음주습관 점검, 위험상황 인식과 재발예방 실천을 학습합니다.", highlights: [...alcoholPersonalCourse.topics.slice(0, 3)], actionChecklist: [...alcoholPersonalCourse.topics.slice(3)], cloudflareStreamUid: alcoholPersonalCourse.streamUid, sourceFileName: "알코올사용장애 교육.mp4" }],
    documents: [{ type: "course-certificate", title: alcoholPersonalCourse.title + " 수료증" }],
  },
];

export const familyComprehensiveCourseCatalog: CourseDefinition[] = familyComprehensiveProducts.map((bundle) => {
  const base = bundle.baseCourseId === DUI_CBT_ADVANCED_COURSE_ID
    ? { ...defaultCourse, id: DUI_CBT_ADVANCED_COURSE_ID, modules: getCourseModules(DUI_CBT_ADVANCED_COURSE_ID) }
    : newPreventionCourseCatalog.find((course) => course.id === bundle.baseCourseId)!;
  return {
    ...base,
    id: bundle.courseId,
    categoryId: bundle.categoryId,
    productId: bundle.id,
    planId: "family-practice",
    title: bundle.title,
    subtitle: "당사자의 교육·상담·재범방지 노력에 가족의 교육과 구체적인 재범방지 실천까지 더한 통합과정입니다.",
    priceKrw: bundle.price,
    priceLabel: formatKrw(bundle.price),
    outputs: [...base.outputs, "가족참여형 재범방지교육", "가족교육 수료증", "가족 재범방지 실천계획서", "가족 탄원서 작성 및 예시자료"],
  };
});

export const allCourseCatalog = [...courseCatalog, ...newPreventionCourseCatalog, ...familyCourseCatalog, ...familyComprehensiveCourseCatalog];
export const managedCourseCatalog = allCourseCatalog;

export function getCourseDefinition(courseId?: string | null) {
  const catalogId = courseId === "drug-basic" ? "drug-addiction-basic"
    : courseId === "drug-advanced" ? "drug-addiction-premium"
    : courseId;
  return allCourseCatalog.find((course) => course.id === catalogId) || null;
}

export function getCourseModules(courseId?: string | null) {
  if (courseId === DUI_CBT_ADVANCED_COURSE_ID) return [...duiBasicModules, ...duiCbtAdvancedModules, ...legalComplianceAwarenessModules];
  if (!courseId || courseId === defaultCourse.id) return duiBasicModules;
  return getCourseDefinition(courseId)?.modules || duiBasicModules;
}

export function getMemberCourseModules(courseId: string, accountCreatedAt?: string) {
  if (accountCreatedAt && Date.parse(accountCreatedAt) >= COURSE_UPDATE_SIGNUP_AT) return getCourseModules(courseId);

  if (courseId === defaultCourse.id) return [...duiBasicModules, ...duiCbtAdvancedModules];
  const catalogId = getCourseDefinition(courseId)?.id || courseId;
  return previousBasicModules.get(catalogId) || getCourseModules(courseId);
}

export function isKnownCourseId(courseId?: string | null) {
  return courseId === DUI_CBT_ADVANCED_COURSE_ID || Boolean(getCourseDefinition(courseId));
}

export function getCourseCertificateTitle(courseId?: string | null) {
  const course = getCourseDefinition(courseId);
  return course?.certificateTitle || course?.title || defaultCourse.title;
}

export function getCourseApplyHref(courseId?: string | null) {
  const course = getCourseDefinition(courseId);
  if (course?.categoryId && course.productId) return `/courses/apply/?category=${course.categoryId}&productId=${course.productId}`;
  if (courseId === DUI_CBT_ADVANCED_COURSE_ID) return "/courses/apply/?category=dui&productId=dui-cbt-advanced";
  return "/courses/apply/";
}
