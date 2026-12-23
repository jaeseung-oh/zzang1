import Link from "next/link";
import FaqAccordion from "@/app/components/faq-accordion";
import { commonCourseFaqs, getCourseFaqs } from "@/lib/faq/faq-content";
import { publicCourseGuide } from "@/lib/course/public-course-guide";
import CourseViewEvent from "@/app/components/analytics/course-view-event";
import CourseDocumentGallery, {
  type CourseDocumentGroup,
  type CourseDocumentItem,
} from "@/app/components/course-document-gallery";
import CourseTopNavigator from "@/app/components/course-top-navigator";
import {
  productTierButtonClass,
  productTierCardClass,
  productTierPriceClass,
  productTierTitleClass,
  type ProductTier,
} from "@/app/components/product-tier-styles";
import {
  formatApplicationKrw,
  isCounselingProductId,
} from "@/lib/course/application-products";
import {
  getApplyHref,
  getMainProductPair,
  getPlatformCourseProducts,
  hasCourseSpecificLearning,
  platformCourseCategories,
  type CourseCategory,
} from "@/lib/course/platform-courses";
import { getPreventionDocumentsForCourse } from "@/lib/course/prevention-documents";
import { getCourseLessonTopics } from "@/lib/course/public-curriculum";
import { CourseCompletionProofSection } from "@/app/components/course-intent-sections";
import { courseCaseLabel, drivingCourseSlugs } from "@/lib/seo/course-seo";

const intents: Record<
  string,
  { headline: string; audience: string; actions: string }
> = {
  dui: {
    headline: "음주운전 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "음주운전 적발 후 경찰 조사·재판을 앞두고 양형자료를 준비하는 분",
    actions:
      "음주 시 차량 미이용, 대리운전·대중교통 이용, 숙취운전 예방, 차량 열쇠관리",
  },
  "sexual-offense-prevention": {
    headline: "성범죄 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "성범죄 사건 관련 수사·재판을 앞두고 양형자료를 준비하는 분",
    actions: "성적 자기결정권 존중, 동의와 경계 이해, 충동조절, 위험상황 회피",
  },
  "prostitution-prevention": {
    headline: "성매매 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "성매매 사건 이후 경찰 조사·재판을 대비해 양형자료를 준비하는 분",
    actions: "성매매 관련 위험상황 차단, 불법행위 예방, 인식개선 및 행동계획",
  },
  "digital-sexual-crime-prevention": {
    headline: "디지털성범죄 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "불법촬영·유포 등 디지털성범죄 사건과 관련하여 양형자료를 준비하는 분",
    actions:
      "동의 없는 촬영·저장·유포 예방, 디지털 성적 침해 방지, 위험행동 차단",
  },
  "violence-prevention": {
    headline: "폭력 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "폭행·상해·협박 등 폭력 관련 사건으로 수사·재판을 앞두고 양형자료를 준비하는 분",
    actions: "분노 대처, 갈등상황 회피, 폭력행동 중단, 감정조절 및 비폭력 대응",
  },
  "fraud-prevention": {
    headline: "사기 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "사기 사건 관련 조사·재판 과정에서 양형자료를 준비하는 분",
    actions: "금전거래 책임, 부정한 경제행위 차단, 투명한 거래 및 준법계획",
  },
  "voice-phishing-prevention": {
    headline: "보이스피싱 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "보이스피싱 관련 사건으로 조사를 받거나 재판을 앞두고 양형자료를 준비하는 분",
    actions:
      "범죄조직의 가담 제안 차단, 불법 금융행위 예방, 의심스러운 지시 거절",
  },
  "drug-rehab-prevention": {
    headline: "마약류 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "마약류 관련 사건 이후 조사·재판을 앞두고 양형자료를 준비하는 분",
    actions: "약물사용 위험요인, 재사용 유발상황 회피, 치료·회복 자원 활용계획",
  },
  "gambling-relapse-prevention": {
    headline: "도박 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "도박 관련 사건으로 조사·재판을 앞두고 양형자료를 준비하는 분",
    actions: "도박사이트 차단, 자금관리, 충동통제, 재도박 위험상황 예방",
  },
  "digital-crime": {
    headline: "온라인 범죄 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "온라인 범죄 관련 수사·재판을 앞두고 양형자료를 준비하는 분",
    actions:
      "온라인 불법행위 예방, 개인정보 및 타인 권리 존중, 디지털 준법행동",
  },
  "unlicensed-driving-prevention": {
    headline: "무면허운전 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "무면허운전 적발 후 경찰 조사·재판을 앞두고 양형자료를 준비하는 분",
    actions: "면허 취득 전 운전 금지, 대체교통수단 확보, 면허상태 확인",
  },
  "reckless-retaliatory-driving-prevention": {
    headline: "난폭·보복운전 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "난폭운전·보복운전 사건 이후 수사·재판을 대비해 양형자료를 준비하는 분",
    actions: "운전 중 분노조절, 보복행동 차단, 안전거리 및 교통법규 준수",
  },
  "defamation-insult-prevention": {
    headline: "명예훼손·모욕 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "온라인 게시글·댓글 관련 사건으로 조사·재판을 앞두고 양형자료를 준비하는 분",
    actions: "온라인 언어폭력 예방, 명예·인격권 존중, 게시 전 판단 및 갈등대처",
  },
  "hangover-driving-prevention": {
    headline: "숙취운전 사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "숙취 상태 운전으로 적발되어 양형자료를 준비하는 분",
    actions:
      "숙취운전 위험성, 음주 다음 날 운전 금지, 대체교통수단 및 이동계획",
  },
  "legal-compliance-awareness": {
    headline: "형사사건, 제출할 양형자료를 준비하고 계신가요?",
    audience:
      "형사사건 관련 조사·재판 과정에서 준법의식교육 이수 사실과 법규 준수 노력을 양형자료로 준비하는 분",
    actions: "법규 준수, 위법행위 예방, 충동적 의사결정 개선, 준법생활계획",
  },
};

// Each course shows its own certificate, rendered from the real certificate component
// (app/certificate/certificate-paper.tsx) with that course's title and body.
const duiCertificatePreview =
  "/images/%EC%88%98%EB%A3%8C%EC%A6%9D%20%EC%B5%9C%EC%8B%A0%EC%83%98%ED%94%8C.png";
const legalComplianceCertificatePreview =
  "/images/%EC%A4%80%EB%B2%95%EC%9D%98%EC%8B%9D%EA%B5%90%EC%9C%A1%EC%88%98%EB%A3%8C%EC%A6%9D.png";

function getCertificatePreview(slug: string) {
  if (slug === "dui-prevention") return duiCertificatePreview;
  if (slug === "legal-compliance-awareness") return legalComplianceCertificatePreview;
  return `/images/certificate-samples/${slug}.png`;
}

const emphasisPattern =
  /(양형자료|수사기관·법원 등에 제출|재발방지계획서|실천계획서|상담의견서|기관탄원서)/g;

function EmphasizedCopy({ text }: { text: string }) {
  return text.split(emphasisPattern).map((part, index) =>
    [
      "양형자료",
      "수사기관·법원 등에 제출",
      "재발방지계획서",
      "실천계획서",
      "상담의견서",
      "기관탄원서",
    ].includes(part) ? (
      <strong key={`${part}-${index}`} className="font-black text-[#173968]">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

function documents(course: CourseCategory) {
  const provided = getPreventionDocumentsForCourse(course.id, {
    includeAdvancedOnly: true,
  });
  const writingDocuments = provided.filter(
    (document) => !document.advancedOnly,
  );
  // Some courses also have an advanced-only reflection-guide, listed first. Match by kind.
  const review = provided.find((document) => document.kind === "education-review");
  const basic: CourseDocumentItem[] = [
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
  const advanced: CourseDocumentItem[] = [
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
  const counseling: CourseDocumentItem[] = [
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

function ProductDocumentSection({ title, items, tone, showDescriptions = false }: { title: string; items: CourseDocumentItem[]; tone: ProductTier; showDescriptions?: boolean }) {
  const headingClass = tone === "counseling" ? "text-[#172C46]" : "text-[#172C46]";
  const textClass = tone === "counseling" ? "text-[#253247]" : "text-[#253247]";
  const labelClass = tone === "counseling" ? "border-[#B9C8DA] bg-[#F5F7FA] text-[#52657A]" : "border-[#D9E1EB] bg-[#F5F7FA] text-[#52657A]";
  const checkClass = tone === "counseling" ? "bg-[#E6F2F1] text-[#24746F]" : "bg-[#E6F2F1] text-[#24746F]";
  return (
    <section>
      <div className="flex items-center justify-between gap-3">
        <h4 className={`text-sm font-black ${headingClass}`}>{title}</h4>
        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-black ${labelClass}`}>{items.length}종</span>
      </div>
      <ul className="mt-3 grid gap-3">
        {items.map((item) => (
          <li key={item.title} className="flex gap-2.5">
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-black ${checkClass}`} aria-hidden="true">✓</span>
            <span className={`min-w-0 text-[13px] leading-5 sm:text-sm ${textClass}`}>
              <strong className="font-black">{item.title}</strong>
              {showDescriptions ? (
                <span className={`mt-1 block text-[12px] font-medium leading-[1.65] text-[#52657A] sm:text-[13px]`}>
                  {item.description}
                </span>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}


// Certificate issuance guide shown on every course page. Every line restates how the site
// actually issues documents: lesson completion at 80% watched (lib/course/progress-service.ts),
// the fields printed by app/certificate/certificate-paper.tsx, issue-number lookup at
// /verify-document/, and the per-plan documents from documents(). The certificate has no scan code.
function CourseCertificateGuide({ course, advancedDocuments }: { course: CourseCategory; advancedDocuments: CourseDocumentItem[] }) {
  const caseLabel = courseCaseLabel[course.slug];
  const intro = caseLabel
    ? `${course.title}은 ${caseLabel} 사건 당사자가 온라인으로 수강하는 재범방지교육입니다. 신청한 과정의 강의를 모두 수강해 수료요건을 충족하면 ${course.certificateTitle}이 발급됩니다.`
    : `${course.title}은 형사사건 이후 법규 준수 태도를 점검하려는 분이 온라인으로 수강하는 교육입니다. 신청한 과정의 강의를 모두 수강해 수료요건을 충족하면 ${course.certificateTitle}이 발급됩니다.`;
  const rows: [string, string][] = [
    ["발급 대상", `${course.title} 과정(기본·심화·심리상담 종합)을 신청하고 직접 수강한 본인. 교육에 참여하지 않고 수료증만 발급받을 수는 없습니다.`],
    ["수료요건", "신청한 과정의 모든 강의를 수강해야 합니다. 각 강의는 영상의 80% 이상을 시청하면 완료로 기록됩니다."],
    ["발급 시점", "수료요건을 충족하는 즉시 발급됩니다(별도 심사·대기 없음). 기본 수료과정은 약 1시간 이내에 수강할 수 있습니다."],
    ["발급·출력 방법", "로그인 후 내 강의실에서 수료증을 열어 바로 인쇄하거나 PDF로 저장합니다. 필요할 때 다시 출력할 수 있습니다."],
    ["수료증 기재 항목", "발급번호, 성명, 생년월일, 교육과정명, 수료조건(전체 교육과정 수강 완료), 수료일자, 발급일, 발급기관명과 직인"],
    ["발급번호·진위확인", "수료증마다 고유 발급번호가 기재됩니다. 제출받은 기관이나 변호인이 발급문서 진위확인 페이지에 발급번호를 입력해 실제 발급 기록을 확인할 수 있습니다."],
    ["과정별 제공 증빙", `기본 수료과정은 수료증과 재발방지계획서·실천계획서·서약서, 심화이수과정은 여기에 ${advancedDocuments.map((item) => item.title).join("·")}가 추가됩니다. 심리상담 종합과정의 상담의견서·기관탄원서는 실제 상담과 검토를 거친 뒤 작성됩니다.`],
    ["제출 시 참고", `민간 교육기관이 발급하는 교육 수료증입니다. 법원의 수강명령·이수명령이나 조건부 기소유예 지정 교육${drivingCourseSlugs.has(course.slug) ? ", 도로교통공단의 법정 교통안전교육" : ""}을 대신하지 않으며, 제출한 자료의 반영 여부는 수사기관과 법원이 판단합니다.`],
  ];
  return (
    <section id="course-certificate" className="scroll-mt-20 px-5 py-10 sm:px-6 sm:py-16" aria-labelledby="course-certificate-title">
      <div className="mx-auto max-w-[1120px]">
        <p className="text-xs font-black tracking-[.14em] text-[#176B68]">CERTIFICATE</p>
        <h2 id="course-certificate-title" className="mt-3 break-keep text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
          {course.title} 수료증 발급 안내
        </h2>
        <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#334155]">{intro}</p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px] lg:items-start">
          <dl className="grid gap-2.5 sm:grid-cols-2">
            {rows.map(([label, value]) => (
              <div key={label} className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-3">
                <dt className="text-[13px] font-black text-[#176B68]">{label}</dt>
                <dd className="mt-1 break-keep text-[14px] leading-6 text-[#334155]">
                  {label === "발급번호·진위확인" ? (
                    <>
                      {value}{" "}
                      <Link href="/verify-document/" className="font-bold text-[#2457C5] underline underline-offset-2">발급문서 진위확인 바로가기</Link>
                    </>
                  ) : value}
                </dd>
              </div>
            ))}
          </dl>
          <figure className="mx-auto w-full max-w-[240px] lg:max-w-[300px]">
            <img
              src={getCertificatePreview(course.slug)}
              alt={`${course.certificateTitle} 견본`}
              width={713}
              height={1027}
              loading="lazy"
              decoding="async"
              className="h-auto w-full rounded-xl border border-slate-200 bg-white p-2"
            />
            <figcaption className="mt-2 break-keep text-center text-[12px] leading-5 text-[#64748B]">
              {course.certificateTitle} 견본입니다. 발급번호·성명·날짜는 실제 발급 시 자동으로 기재됩니다.
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}

export type CourseRelatedColumn = { href: string; title: string; summary: string };

export default function CourseDetailRedesign({
  course,
  relatedColumns = [],
}: {
  course: CourseCategory;
  relatedColumns?: CourseRelatedColumn[];
}) {
  const lessonTopics = hasCourseSpecificLearning(course) ? [] : getCourseLessonTopics(course.slug);
  const intent = intents[course.id] || {
    headline: `${course.shortTitle} 사건, 제출할 양형자료를 준비하고 계신가요?`,
    audience: `${course.shortTitle} 관련 수사·재판을 앞두고 양형자료를 준비하는 분`,
    actions: course.tags.join(", "),
  };
  const caseTypes = publicCourseGuide[course.id]?.caseTypes;
  const audienceTopic = course.id === "gambling-relapse-prevention" ? "도박 관련" : course.shortTitle;
  const audienceType = caseTypes ? `${caseTypes.join("·")} 등 ${audienceTopic}` : audienceTopic;
  const docs = documents(course);
  const courseFaqItems = getCourseFaqs(course.slug);
  const heroDocumentNames = docs.basic
    .slice(0, 3)
    .map((document) => document.title)
    .join("·");
  const products = getPlatformCourseProducts(course).filter(
    (product) => product.planId !== "family-counseling",
  );
  const { basic, advanced } = getMainProductPair(course);
  const counseling = products.find((product) =>
    isCounselingProductId(product.id),
  );
  const productCards = [basic, advanced, counseling].filter(Boolean);
  const topProducts = productCards.map((product) => ({
    id: product!.id,
    title: product!.title,
    price: product!.price,
    tier: isCounselingProductId(product!.id)
      ? ("counseling" as const)
      : product!.id === advanced?.id
        ? ("advanced" as const)
        : ("basic" as const),
  }));
  const documentGroups: CourseDocumentGroup[] = [
    {
      id: "basic",
      tabLabel: "기본 4종",
      title: "기본 수료과정 제공자료 4종",
      note: "교육 수료증과 재발방지계획서·실천계획서·서약서를 제공합니다.",
      footer:
        "수료증은 교육 이수 후 발급됩니다. 계획서와 서약서는 제공되는 예시문을 참고해 본인 상황에 맞게 작성할 수 있습니다.",
      items: docs.basic,
    },
    {
      id: "advanced",
      tabLabel: `심화 +${docs.advanced.length}종`,
      title: `심화이수과정 추가 제공자료 ${docs.advanced.length}종`,
      note: `기본 수료과정 전체 포함 + 아래 서류 ${docs.advanced.length}종 추가`,
      footer:
        "수료증·이수증·상세내역서는 교육 이수 후 발급되며, 반성문 참고자료와 소감문 작성자료도 함께 제공됩니다.",
      items: docs.advanced,
    },
    {
      id: "counseling",
      tabLabel: `종합 +${docs.counseling.length}종`,
      title: `심리상담 종합과정 추가 제공자료 ${docs.counseling.length}종`,
      note: "심화이수과정 전체 포함 + 추가자료 3종(재범방지 실천기록 1종 · 맞춤형 상담문서 2종)",
      footer:
        "상담의견서와 기관탄원서는 실제 서면 또는 유선상담을 진행하고 상담내용에 대한 검토가 완료된 후 작성·제공됩니다.",
      items: docs.counseling,
    },
  ];
  return (
    <main className="min-h-screen bg-white text-[#102A43]">
      <CourseViewEvent courseId={course.id} courseName={course.title} />
      <section className="bg-[#F5F8FC] px-5 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto grid max-w-[1120px] gap-8 lg:grid-cols-[1.16fr_.84fr] lg:items-center">
          <div>
            <p className="text-xs font-black tracking-[.12em] text-[#176B68]">RESET EDU · 온라인 재범방지교육</p>
            <h1 className="mt-4 break-keep text-[29px] font-black leading-[1.27] tracking-[-.035em] text-[#102A43] sm:text-[40px]">
              {course.title} 온라인 과정
            </h1>
            <p className="mt-3 break-keep text-[19px] font-extrabold leading-[1.4] tracking-[-.02em] text-[#334155] sm:text-[24px]">
              <EmphasizedCopy text={intent.headline} />
            </p>
            <p className="mt-5 max-w-3xl break-keep border-l-3 border-[#A87937] pl-4 text-[15px] font-medium leading-7 text-[#475569] sm:text-base">
              <EmphasizedCopy text={`${course.title}을 이수하고 ${heroDocumentNames} 등 수사기관·법원 등에 제출할 양형자료를 준비할 수 있습니다.`} />
            </p>
            <dl className="mt-5 grid max-w-3xl grid-cols-2 gap-2 text-[13px] leading-5 sm:grid-cols-3" aria-label="과정 핵심 정보">
              {[
                ["교육비", topProducts.map((product) => formatApplicationKrw(product.price)).join(" · ")],
                ["수강시간", "기본과정 약 1시간 이내"],
                ["수강방법", "결제 후 PC·모바일 온라인 수강"],
                ["수료증", "모든 강의 이수 후 즉시 발급 · 발급번호 진위확인"],
                ["신청방법", "회원가입 → 과정 선택·결제 → 바로 수강"],
                ["운영", "심리상담사 1급 운영 기관"],
              ].map(([label, value]) => (
                <div key={label} className={`rounded-xl border border-[#D9E1EB] bg-white px-3 py-2.5 ${label === "교육비" ? "col-span-2 sm:col-span-1" : ""}`}>
                  <dt className="text-[11px] font-black text-[#176B68]">{label}</dt>
                  <dd className="mt-0.5 break-keep font-bold text-[#102A43]">{value}</dd>
                </div>
              ))}
            </dl>
            <h2 className="mt-8 text-[18px] font-black tracking-[-.02em] text-[#102A43]">
              이런 분들이 신청합니다
            </h2>
            <ul className="mt-3 grid gap-2.5 text-[14px] leading-6 text-[#475569] sm:text-[15px]">
              {[
                `${audienceType} 사건으로 경찰·검찰 조사나 재판을 앞두고 양형자료를 준비하는 분`,
                `${intent.actions} 등 사건유형별 재범방지계획을 양형자료에 구체적으로 정리하려는 분`,
                "교육 수료증 외에도 추가 교육이수증이나 상담의견서 등 필요한 양형자료를 과정별로 선택해 준비하려는 분",
              ].map((item) => (
                <li key={item} className="flex gap-3 rounded-xl border border-[#E2E8F0] bg-white/80 px-3.5 py-3 shadow-[0_5px_18px_rgba(15,23,42,.035)]">
                  <span className="font-black text-[#176B68]">✓</span>
                  <span><EmphasizedCopy text={item} /></span>
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-col gap-2 sm:flex-row">
              <a
                href="#course-documents"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#164E7A] px-5 font-black !text-white"
              >
                제공자료 확인하기
              </a>
              <a
                href="#course-products"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#164E7A] px-5 font-black text-[#164E7A]"
              >
                교육과정 신청하기
              </a>
            </div>
          </div>
          <div className="hidden justify-center lg:flex">
            <img
              src={getCertificatePreview(course.slug)}
              alt={`${course.certificateTitle} 견본`}
              className="max-h-[31rem] w-auto max-w-full rounded-xl border border-slate-200 bg-white object-contain p-3"
            />
          </div>
        </div>
      </section>

      <div className="flex flex-col">
      <section className="px-5 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-[1120px]">
          <p className="text-xs font-black tracking-[.14em] text-[#176B68]">RESET DIFFERENCE</p>
          <h2 className="mt-3 text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
            양형자료는 <span className="text-[#173968]">개수보다 내용</span>이 중요합니다.
          </h2>
          <p className="mt-4 max-w-4xl break-keep text-[15px] leading-7 text-[#334155] sm:text-base">
            형사사건에서는 잘못에 대한 <strong className="font-black text-[#B91C1C]">진지한 반성과 재범방지를 위한 구체적인 노력이 중요</strong>하게 고려될 수 있습니다. 재범방지교육 수료증,
            인지행동기반 재발방지교육 이수증과 준법의식교육 수료증은 교육에 실제
            참여한 사실을, 재발방지계획서와 실천계획서는 재범을 예방하기 위한
            구체적인 계획을 보여주는 자료입니다.
          </p>
          <p className="mt-3 max-w-4xl text-[15px] leading-7 text-[#334155]">
            리셋재범방지교육센터는 단순히 양형자료의 개수를 늘리는 데 집중하지
            않습니다. {course.shortTitle} 사건의 특성과 재범 위험요인, {intent.actions}
            등의 실천요소를 검토해 <strong className="font-black text-[#173968]">자료 하나하나의 구성과 내용을 세심하게 설계</strong>합니다. 교육생이 실제 이수한 내용과 자신의 재범방지 노력을
            구체적으로 정리할 수 있도록 <strong className="font-black text-[#173968]">충실한 양형자료와 작성 예시문</strong>을
            제공합니다.
          </p>
        </div>
      </section>

      {hasCourseSpecificLearning(course) ? (
        <section className="px-5 pb-10 sm:px-6 sm:pb-16" aria-labelledby="course-curriculum">
          <div className="mx-auto max-w-[1120px]">
            <p className="text-xs font-black tracking-[.14em] text-[#176B68]">CURRICULUM</p>
            <h2 id="course-curriculum" className="mt-3 text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
              {course.title} 주요 학습내용
            </h2>
            <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#334155]">{course.summary}</p>
            <div className="mt-6 grid gap-4 lg:grid-cols-[.9fr_1.1fr]">
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFF9F2] p-5">
                <h3 className="text-[17px] font-black text-[#102A43]">{course.shortTitle} 재범 위험요인 점검</h3>
                <ul className="mt-3 grid gap-2 text-[14px] leading-6 text-[#334155]">
                  {course.whyNeeded.map((item) => (
                    <li key={item} className="flex gap-2"><span aria-hidden="true" className="font-black text-[#A87937]">·</span><span className="break-keep">{item}</span></li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-[#E2E8F0] bg-[#F5F8FC] p-5">
                <h3 className="text-[17px] font-black text-[#102A43]">학습 순서와 실천방법</h3>
                <ol className="mt-3 grid gap-2 text-[14px] leading-6 text-[#334155] sm:grid-cols-2">
                  {course.learningPoints.map((item, index) => (
                    <li key={item} className="flex gap-2"><span className="font-black text-[#176B68]">{index + 1}.</span><span className="break-keep">{item}</span></li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>
      ) : lessonTopics.length ? (
        <section className="px-5 pb-10 sm:px-6 sm:pb-16" aria-labelledby="course-curriculum">
          <div className="mx-auto max-w-[1120px]">
            <p className="text-xs font-black tracking-[.14em] text-[#176B68]">CURRICULUM</p>
            <h2 id="course-curriculum" className="mt-3 text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
              {course.title} 주요 학습내용
            </h2>
            <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#334155]">{course.summary}</p>
            <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#F5F8FC] p-5">
              <h3 className="text-[17px] font-black text-[#102A43]">{course.shortTitle} 교육 주제</h3>
              <ol className="mt-3 grid gap-2 text-[14px] leading-6 text-[#334155] sm:grid-cols-2">
                {lessonTopics.map((item, index) => (
                  <li key={item} className="flex gap-2"><span className="font-black text-[#176B68]">{index + 1}.</span><span className="break-keep">{item}</span></li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      ) : null}


      <section
        id="course-documents"
        className="scroll-mt-20 bg-[#F5F8FC] px-5 py-10 sm:px-6 sm:py-16"
      >
        <div className="mx-auto max-w-[1120px]">
          <p className="text-xs font-black tracking-[.14em] text-[#176B68]">DOCUMENTS</p>
          <h2 className="mt-3 text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
            교육과정별 제공 양형자료와 활용 목적
          </h2>
          <p className="mt-3 text-[15px] leading-7 text-[#334155]">
            서류의 숫자가 아닌, 자료 하나하나의 충실함과 과정별 제공범위를
            확인하세요.
          </p>
          <div className="mt-6 md:mt-8">
            <CourseDocumentGallery groups={documentGroups} />
          </div>
          <Link
            href="/#mobile-documents"
            className="mt-7 flex min-h-12 w-full items-center justify-center rounded-[10px] bg-[#164E7A] px-5 text-[15px] font-bold !text-white transition hover:bg-[#123F64] md:hidden"
          >
            제공자료 이미지 자세히 보기 →
          </Link>
          <Link
            href="/#desktop-document-gallery"
            className="mt-7 hidden min-h-12 w-[300px] items-center justify-center rounded-[10px] bg-[#164E7A] px-5 text-[15px] font-bold !text-white transition hover:bg-[#123F64] md:flex"
          >
            제공자료 이미지 자세히 보기 →
          </Link>
        </div>
      </section>

      <CourseCertificateGuide course={course} advancedDocuments={docs.advanced} />
      <CourseCompletionProofSection course={course} />

      <section
        id="course-products"
        className="order-first scroll-mt-20 bg-[#F5F8FC] px-5 pt-2 pb-10 sm:px-6 sm:py-16"
      >
        <div className="mx-auto max-w-[1120px]">
          <CourseTopNavigator
            courses={platformCourseCategories.map(({ slug, title }) => ({ slug, title }))}
            currentSlug={course.slug}
            products={topProducts}
          />
          <p className="text-xs font-black tracking-[.14em] text-[#176B68]">PROGRAMS</p>
          <h2 className="mt-3 text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
            교육상품 및 결제
          </h2>
          <div className="mt-7 grid items-stretch gap-4 lg:grid-cols-3">
            {productCards.map((product) => {
              const isCounseling = isCounselingProductId(product!.id);
              const isAdvanced = product!.id === advanced?.id;
              const tier: ProductTier = isCounseling
                ? "counseling"
                : isAdvanced
                  ? "advanced"
                  : "basic";
              const button = isCounseling
                ? "종합과정 신청하기"
                : isAdvanced
                  ? "심화과정 신청하기"
                  : "기본과정 신청하기";
              const includedDocuments = isCounseling
                ? [...docs.basic, ...docs.advanced, ...docs.counseling]
                : isAdvanced
                  ? [...docs.basic, ...docs.advanced]
                  : docs.basic;
              return (
                <Link
                  key={product!.id}
                  id={`course-product-${product!.id}`}
                  href={getApplyHref(course, product!.id)}
                  aria-label={`${product!.title} ${formatApplicationKrw(product!.price)} 신청하기`}
                  className={`relative flex min-h-full scroll-mt-24 flex-col rounded-2xl p-5 outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-xl focus:ring-4 focus:ring-[#2563EB]/35 focus:ring-offset-4 sm:p-6 ${productTierCardClass[tier]}`}
                >
                  {isAdvanced ? (
                    <span className="absolute -top-3 left-5 inline-flex items-center justify-center rounded-full border-2 border-[#8CB4F4] bg-[#EAF3FF] px-3 py-1 text-xs font-black text-[#174EA6] shadow-[0_4px_12px_rgba(59,130,246,0.18)] sm:left-6">
                      추천
                    </span>
                  ) : null}
                  {isCounseling ? (
                    <span className="absolute -top-3 left-5 inline-flex items-center justify-center rounded-full border-2 border-[#E8BE55] bg-[#FFF4CC] px-3 py-1 text-xs font-black text-[#6B4E00] shadow-[0_4px_12px_rgba(232,190,85,0.22)] sm:left-6">
                      토탈솔루션
                    </span>
                  ) : null}
                  <div className="flex items-start justify-between gap-3">
                    <h3 className={`text-[18px] font-black ${productTierTitleClass[tier]}`}>{product!.title}</h3>
                    <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-black ${tier === "counseling" ? "border-[#B9C8DA] bg-[#F5F7FA] text-[#52657A]" : tier === "advanced" ? "border-[#AFC5F3] bg-[#EEF4FF] text-[#2563EB]" : "border-[#D9E1EB] bg-white text-[#52657A]"}`}>제공자료 {includedDocuments.length}종</span>
                  </div>
                  <p
                    className={`mt-3 text-2xl font-black ${productTierPriceClass[tier]}`}
                  >
                    {formatApplicationKrw(product!.price)}
                  </p>
                  <p className="mt-3 min-h-[3.25rem] break-keep text-[13px] font-semibold leading-[1.6] text-[#52657A]">
                    {tier === "basic" ? "온라인 교육과 과정별 수료증·실천자료를 함께 준비하는 기본 과정입니다." : tier === "advanced" ? "기본 제공자료에 추가 교육이수와 심화 작성자료를 더한 과정입니다." : "종합과정 단독 · 재범방지 일일기록 제공 · 매일의 실천·성찰을 기록하고 PDF로 출력"}
                  </p>
                  <div className="mt-5 flex flex-1 flex-col gap-5 border-t border-[#D9E1EB] pt-5">
                    <ProductDocumentSection title={tier === "counseling" ? "기본 교육·작성자료" : "기본 제공자료"} items={docs.basic} tone={tier} />
                    {tier !== "basic" ? <ProductDocumentSection title="심화교육 추가자료" items={docs.advanced} tone={tier} /> : null}
                    {isCounseling ? (
                      <>
                        <ProductDocumentSection title="전문 심리상담 추가자료" items={docs.counseling} tone={tier} showDescriptions />
                        <div className="rounded-xl border border-[#B9C8DA] bg-[#F5F7FA] p-3 text-[12px] font-semibold leading-[1.65] text-[#52657A]">
                          <p className="font-black text-[#172C46]">전문 심리상담 포함</p>
                          <p className="mt-1">서면 또는 유선 중 원하는 방식을 선택합니다. 상담내용과 종합평가를 바탕으로 의견서·기관탄원서를 작성합니다.</p>
                          <p className="mt-2 border-t border-[#D9E1EB] pt-2">추가자료 3종 중 상담의견서·기관탄원서 2종은 실제 상담 및 검토 후 제공되며 결제 즉시 자동 발급되지 않습니다. 결제 후 마이페이지에서 상담을 신청해 주세요.</p>
                        </div>
                      </>
                    ) : tier === "advanced" ? (
                      <p className="rounded-xl bg-[#EAF0F7] p-3 text-xs font-semibold leading-5 text-[#475569]">인지행동기반 교육 등 해당 과정의 추가 교육을 이수한 뒤 이수증과 상세내역서를 발급할 수 있습니다.</p>
                    ) : (
                      <p className="rounded-xl bg-[#F5F8FC] p-3 text-xs font-semibold leading-5 text-[#64748B]">수료조건 충족 후 수료증이 발급됩니다. 계획서·서약서는 작성 서식&예시문을 참고해 본인 상황에 맞게 쉽게 완성할 수 있으며, 자료 인쇄와 PDF 저장을 지원합니다.</p>
                    )}
                  </div>
                  <span
                    className={`mt-6 flex min-h-12 items-center justify-center rounded-xl px-4 text-center text-base font-black ${productTierButtonClass[tier]}`}
                  >
                    {button}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="px-5 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-[1120px]">
          <p className="text-xs font-black tracking-[.14em] text-[#176B68]">GUIDE</p>
          <h2 className="mt-3 text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
            심리상담 종합과정 전용자료 안내
          </h2>
          <p className="mt-3 max-w-4xl break-keep text-[15px] leading-7 text-[#334155]">
            심리상담 종합과정에서 제공하는 아래 3종 자료는 실제 기록과 상담내용을 바탕으로 준비하며, 수사기관·법원 등에 재범방지 노력과 상담 경과를 설명하는 양형자료로 제출할 수 있습니다.
          </p>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            <article className="rounded-2xl border border-[#E2E8F0] p-5">
              <h3 className="text-[17px] font-black">
                재범방지 실천·성찰 일일기록지
              </h3>
              <p className="mt-3 break-keep text-sm leading-7 text-[#334155]">
                사건유형별 맞춤 질문에 따라 매일의 성찰과 재범예방 행동을 회원이 직접 기록합니다. 누적된 기록을 기간별로 정리해 수사기관·법원 등에 양형자료로 제출할 수 있습니다.
              </p>
            </article>
            <article className="rounded-2xl border border-[#E2E8F0] p-5">
              <h3 className="text-[17px] font-black">
                맞춤형 심리상담의견서
              </h3>
              <p className="mt-3 break-keep text-sm leading-7 text-[#334155]">
                실제 서면 또는 유선상담을 통해 확인한 개인적 상황과 심리적 특성, 반성의 태도와 재범방지 노력을 종합하여 작성합니다. 상담 및 내용 검토가 완료된 후 수사기관·법원 등에 제출할 양형자료로 제공됩니다.
              </p>
            </article>
            <article className="rounded-2xl border border-[#E2E8F0] p-5">
              <h3 className="text-[17px] font-black">
                기관탄원서
              </h3>
              <p className="mt-3 break-keep text-sm leading-7 text-[#334155]">
                실제 상담에서 확인된 개인적 상황, 반성의 태도와 재범방지 노력 등 객관적으로 확인된 내용을 바탕으로 기관이 작성합니다. 상담 및 검토 후 수사기관·법원 등에 양형자료로 제출할 수 있도록 제공합니다.
              </p>
            </article>
          </div>
        </div>
      </section>

      {relatedColumns.length ? (
        <section className="px-5 py-10 sm:px-6 sm:py-14" aria-labelledby="course-related-columns">
          <div className="mx-auto max-w-[1120px]">
            <p className="text-xs font-black tracking-[.14em] text-[#176B68]">COLUMN</p>
            <h2 id="course-related-columns" className="mt-3 text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
              {course.shortTitle} 관련 전문가 칼럼
            </h2>
            <ul className="mt-6 grid gap-3 md:grid-cols-3">
              {relatedColumns.map((column) => (
                <li key={column.href} className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                  <Link href={column.href} className="break-keep text-[16px] font-black leading-6 text-[#173968] hover:underline">
                    {column.title}
                  </Link>
                  <p className="mt-2 line-clamp-3 break-keep text-sm leading-6 text-[#475569]">{column.summary}</p>
                </li>
              ))}
            </ul>
            <Link href="/columns/" className="mt-5 inline-flex min-h-11 items-center text-sm font-bold text-[#2457C5] hover:underline">
              재범방지교육·양형자료 전문가 칼럼 전체 보기
            </Link>
          </div>
        </section>
      ) : null}

      <section className="bg-[#F5F8FC] px-5 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-[1120px]">
          <p className="text-xs font-black tracking-[.14em] text-[#176B68]">FAQ</p>
          <h2 id="course-faq" className="mt-3 break-keep text-[24px] font-black tracking-[-.035em] text-[#102A43] sm:text-[30px]">
            {course.title} 자주 묻는 질문
          </h2>
          <div className="mt-6">
            <FaqAccordion items={[...courseFaqItems, ...commonCourseFaqs]} primaryCount={courseFaqItems.length || undefined} moreLabel="과정 공통 질문 더 보기" />
          </div>
        </div>
      </section>
      </div>
    </main>
  );
}
