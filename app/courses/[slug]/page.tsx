import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonClass, type ButtonVariant } from "@/app/components/ui/button-styles";
import CourseViewEvent from "@/app/components/analytics/course-view-event";
import CourseDetailRedesign from "@/app/components/course-detail-redesign";
import { columnHref, getColumnsForCourse } from "@/lib/columns/catalog";
import { siteOrigin } from "@/lib/seo/public-pages";
import { getCourseSeo } from "@/lib/seo/course-seo";
import MobileProductSelector from "@/app/components/mobile-product-selector";
import { productTierButtonClass, productTierCardClass, productTierDescriptionClass, productTierPriceClass, productTierTitleClass, type ProductTier } from "@/app/components/product-tier-styles";
import { COUNSELING_PRODUCT_DESCRIPTION, COUNSELING_PRODUCT_HIGHLIGHT, COUNSELING_PRODUCT_SUBTITLE, formatApplicationKrw, isCounselingProductId, type ApplicationProduct } from "@/lib/course/application-products";
import { DAILY_REFLECTION_FEATURES, getDailyReflectionFocus } from "@/lib/course/daily-reflection-marketing";
import { commonFaqs, getApplyHref, getMainProductPair, getPlatformCourseBySlug, getPlatformCourseProducts, platformCourseCategories, processSteps, type CourseCategory } from "@/lib/course/platform-courses";
import { COLUMNS_LINKED } from "@/lib/columns/visibility";

export function generateStaticParams() {
  return platformCourseCategories.map((course) => ({ slug: course.slug }));
}

type CourseIntroPageProps = { params: Promise<{ slug: string }> };
type ComparisonRow = readonly [string, boolean, boolean, boolean];

function Icon({ included = true, className = "h-5 w-5" }: { included?: boolean; className?: string }) {
  if (!included) return <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-sm font-black text-slate-400">-</span>;
  return <svg viewBox="0 0 24 24" className={className + " fill-none stroke-current"} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>;
}

function getProductIncludeClass(item: string, isAdvanced: boolean, isCounseling: boolean) {
  const isCounselingOnly = isCounseling && (item.includes("심리상담") || item.includes("상담기관") || item.includes("종합 평가") || item.includes("일일기록"));
  const isAdvancedOnly = isAdvanced && !isCounselingOnly && (item.includes("심화이수과정 전체 포함") || item.includes("충실 준비과정 전체 포함") || item.includes("충실준비과정 전체 포함") || item.includes("인지행동") || item.includes("CBT") || item.includes("상세 내역서") || item.includes("상세내역서") || item.includes("이수증") || item.includes("소감문") || item.includes("반성문") || item.includes("준법의식"));
  if (isCounselingOnly) return "font-black text-[#b91c1c]";
  if (isAdvancedOnly) return "font-black text-[#173968]";
  return undefined;
}

function SectionTitle({ eyebrow, title, body }: { eyebrow?: string; title: string; body?: string }) {
  return <div className="max-w-3xl">{eyebrow ? <p className="text-xs font-black uppercase tracking-[0.16em] text-[#176b68]">{eyebrow}</p> : null}<h2 className="mt-2 text-2xl font-black leading-tight text-slate-950 sm:text-3xl">{title}</h2>{body ? <p className="mt-3 text-sm leading-7 text-slate-700 sm:text-base">{body}</p> : null}</div>;
}

function getCounselingProduct(products: ApplicationProduct[]) {
  return products.find((product) => product.planId === "counseling" || isCounselingProductId(product.id)) || null;
}

function getHeroProducts(course: CourseCategory) {
  const products = getPlatformCourseProducts(course);
  const { basic, advanced } = getMainProductPair(course);
  const counseling = getCounselingProduct(products);
  return [basic, advanced, counseling].filter(Boolean) as ApplicationProduct[];
}

function getLearningAreas(course: CourseCategory) {
  if (course.id === "dui") return [
    { title: "음주운전의 위험성과 재범 위험요인 이해", body: "음주가 판단과 행동에 미치는 영향과 반복되는 음주운전의 위험상황을 살펴봅니다." },
    { title: "나의 음주·운전 습관 점검", body: "음주 빈도, 차량 이용습관, 숙취운전 등 개인의 위험요인을 점검합니다." },
    { title: "위험상황별 재발방지 방법", body: "음주 예정일 차량 미이용, 대리운전·대중교통 이용 등 실제 대응방법을 학습합니다." },
    { title: "나만의 재발방지 계획 수립", body: "교육내용을 실제 생활에서 지속할 수 있도록 구체적인 행동계획을 정리합니다." },
  ];
  const points = course.learningPoints;
  const groups = [[0, 1], [2, 3], [4, 5], [6]];
  return groups.map((indexes) => {
    const items = indexes.map((index) => points[index]).filter(Boolean);
    return { title: items[0], body: items[1] ? items[1] + "까지 함께 학습합니다." : "교육내용을 생활 속 실천계획으로 정리합니다." };
  }).filter((item) => item.title);
}

function getRecommendedFor(course: CourseCategory) {
  if (course.id === "dui") return [
    "음주운전 사건 이후 재범방지교육이 필요한 분",
    "자신의 음주·운전 습관을 체계적으로 점검하고 싶은 분",
    "음주운전 사건 관련 양형자료를 준비하시는 분",
  ];
  return [
    course.targetAudience,
    `${course.tags[0]}을 체계적으로 점검하고 싶은 분`,
    `${course.shortTitle} 관련 양형자료를 준비하시는 분`,
  ];
}

function getCourseOutcomes(course: CourseCategory) {
  if (course.id === "dui") return [
    ["교육 이수", "교육과정을 정상적으로 이수하고 교육 참여내용을 확인할 수 있습니다."],
    ["재범위험 자기점검", "자신의 음주·운전 습관과 재범으로 이어질 수 있는 위험요인을 돌아봅니다."],
    ["재발방지 실천계획", "음주와 차량 이용을 분리하고 숙취운전 등을 예방하기 위한 행동계획을 정리합니다."],
    ["교육·실천자료", "교육 이수와 구체적인 재범방지 노력을 체계적으로 정리하는 양형자료를 준비합니다."],
  ] as const;
  return [
    ["교육 이수", `${course.title}을 정상적으로 이수하고 교육 참여내용을 확인할 수 있습니다.`],
    ["재범위험 자기점검", `${course.tags.slice(0, 2).join("과 ")} 등 반복 위험요인을 구체적으로 돌아봅니다.`],
    ["재범방지 실천계획", `${course.tags.slice(1).join("과 ")}을 실제 생활에서 지킬 수 있는 행동계획으로 정리합니다.`],
    ["교육·실천자료", "교육 이수와 구체적인 재범방지 노력을 체계적으로 정리하는 양형자료를 준비합니다."],
  ] as const;
}

function getMaterialTiers(course: CourseCategory) {
  const products = getPlatformCourseProducts(course);
  const familyProduct = products.find((product) => product.planId === "family-counseling");
  return [
    ["기본 수료과정", `${course.certificateTitle} · 재범방지계획서 · 실천계획서 · 서약서`],
    ["심화이수과정", "기본과정 전체 + 인지행동기반 심화교육 및 이수자료 · 준법의식 교육 및 이수자료 · 반성문 자기점검 및 작성 참고자료 · 교육소감문 · 교육이수 상세내역서"],
    ["심리상담 종합과정", "심화과정 전체 + 전문 심리상담 · 상담의견서 · 기관 탄원서 · 재범방지 실천·성찰 일일기록지"],
    ...(familyProduct ? [["가족참여 심리상담 종합과정", "기존 심리상담 종합과정 전체 + 가족참여형 재범방지교육 · 가족교육 수료증 · 가족 실천계획서 · 가족 탄원서 작성 참고자료"]] : []),
  ];
}

function getProductSummary(product: ApplicationProduct, course: CourseCategory) {
  if (product.planId === "family-counseling") return product.includes.join(" · ");
  if (isCounselingProductId(product.id)) return "심화과정 전체 · 전문 심리상담 · 상담의견서 · 기관 탄원서 · 재범방지 실천·성찰 일일기록지";
  if (product.id === course.advancedProductId || product.id.endsWith("advanced")) return "기본과정 전체 · 인지행동기반 심화교육 및 이수자료 · 준법의식 교육 및 이수자료 · 반성문 자기점검 및 작성 참고자료 · 교육소감문 · 교육이수 상세내역서";
  return `${course.certificateTitle} · 재범방지계획서 · 실천계획서 · 서약서`;
}

function getCtaVariant(product: ApplicationProduct, advanced: ApplicationProduct | null | undefined): ButtonVariant {
  if (product.planId === "counseling" || isCounselingProductId(product.id)) return "warning";
  if (advanced && product.id === advanced.id) return "darkPrimary";
  return "darkSecondary";
}

function buildComparisonRows(course: CourseCategory): ComparisonRow[] {
  if (course.id === "dui") {
    return [
      ["음주운전 재범방지교육", true, true, true],
      ["음주운전 재범방지교육 수료증", true, true, true],
      ["음주운전 전용 작성자료", true, true, true],
      ["인지행동 개선교육", false, true, true],
      ["인지행동기반 재발방지교육 이수증", false, true, true],
      ["준법의식교육 및 수료증", false, true, true],
      ["반성문 자기점검 및 작성 참고자료", false, true, true],
      ["교육소감문", false, true, true],
      ["교육이수 상세내역서", false, true, true],
      ["심화이수과정 전체 포함", false, false, true],
      ["전문 심리상담 진행", false, false, true],
      ["사건 경위 및 현재 심리상태 상담", false, false, true],
      ["생활환경 및 재발위험 요인 점검", false, false, true],
      ["재발방지를 위한 노력 및 향후 실천계획 확인", false, false, true],
      ["맞춤형 심리상담 의견서 발급", false, false, true],
      ["상담내용을 반영한 기관 탄원서 발급", false, false, true],
      ["재범방지 실천·성찰 일일기록", false, false, true],
    ];
  }

  return [
    [course.title, true, true, true],
    [course.certificateTitle, true, true, true],
    [course.shortTitle + " 전용 작성자료", true, true, true],
    ["인지행동 개선교육", false, true, true],
    ["인지행동기반 재발방지교육 이수증", false, true, true],
    ...(course.id === "legal-compliance-awareness" ? [] : [["준법의식교육 및 수료증", false, true, true]] as ComparisonRow[]),
    ["반성문 자기점검 및 작성 참고자료", false, true, true],
    ["교육소감문", false, true, true],
    ["교육이수 상세내역서", false, true, true],
    ["심화이수과정 전체 포함", false, false, true],
    ["전문 심리상담 진행", false, false, true],
    ["사건 경위 및 현재 심리상태 상담", false, false, true],
    ["생활환경 및 재발위험 요인 점검", false, false, true],
    ["재발방지를 위한 노력 및 향후 실천계획 확인", false, false, true],
    ["맞춤형 심리상담 의견서 발급", false, false, true],
    ["상담내용을 반영한 기관 탄원서 발급", false, false, true],
    ["재범방지 실천·성찰 일일기록", false, false, true],
  ];
}

function CourseCtaLinks({ course, products, advanced, focusOffsetClass }: { course: CourseCategory; products: ApplicationProduct[]; advanced?: ApplicationProduct | null; focusOffsetClass: string }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {products.map((product) => {
        const variant = getCtaVariant(product, advanced);
        const isCounseling = variant === "warning";
        return (
          <Link key={product.id} href={getApplyHref(course, product.id)} className={buttonClass(variant, "lg", `w-full min-w-0 whitespace-normal break-keep rounded-xl px-2 text-center text-xs font-black leading-5 sm:px-4 sm:text-sm lg:text-base ${isCounseling ? "!border-[#B8860B] !bg-[#B8860B] !text-white hover:!border-[#9A7109] hover:!bg-[#9A7109] hover:!text-white" : focusOffsetClass}`)}>
            {product.title} {formatApplicationKrw(product.price)} 신청
          </Link>
        );
      })}
    </div>
  );
}

function ProductComparison({ course }: { course: CourseCategory }) {
  const products = getPlatformCourseProducts(course);

  return (
    <section id="products" className="bg-white px-4 py-14 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionTitle eyebrow="Products" title="과정 선택" body="기본 수료과정, 심화이수과정, 심리상담 종합과정 중 필요한 범위에 맞게 신청할 수 있습니다." />
        <p className="mt-3 break-keep text-sm font-bold text-[#173968]">재범방지 실천·성찰 일일기록: 기본·심화 미제공 / 심리상담 종합과정 제공 · 15개 사건유형 맞춤 질문 · 날짜별 기록관리 · A4 PDF 저장</p>
        <div className="mt-8 grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const isCounseling = isCounselingProductId(product.id);
            const isAdvanced = isCounseling || product.id === course.advancedProductId || product.id.endsWith("advanced");
            const tier: ProductTier = isCounseling ? "counseling" : isAdvanced ? "advanced" : "basic";
            return (
              <Link key={product.id} href={getApplyHref(course, product.id)} className={`group flex min-h-full flex-col rounded-2xl p-5 transition sm:p-6 focus:outline-none focus:ring-4 focus:ring-[#2563EB]/20 ${productTierCardClass[tier]}`} aria-label={product.title + " 신청하기"}>
                <div className="flex flex-col items-start gap-3"><h3 className={`text-xl font-black leading-snug ${productTierTitleClass[tier]}`}>{product.title}</h3>{isCounseling ? <p className="break-keep text-sm font-black leading-6 text-[#E2C48B]">{product.subtitle || COUNSELING_PRODUCT_SUBTITLE}</p> : null}</div>
                <p className={`mt-3 text-[30px] font-black leading-none sm:text-3xl ${productTierPriceClass[tier]}`}>{formatApplicationKrw(product.price)}</p>
                <p className={`mt-3 break-keep text-sm leading-7 ${productTierDescriptionClass[tier]}`}>{product.planId === "family-counseling" ? product.description : isCounseling ? COUNSELING_PRODUCT_DESCRIPTION : product.description}</p>
                <div className={`mt-5 flex-1 rounded-xl p-4 ${tier === "counseling" ? "border border-white/10 bg-white/5" : "bg-white/70"}`}><p className={`text-xs font-black ${productTierDescriptionClass[tier]}`}>핵심 제공내용</p><p className={`mt-2 break-keep text-sm font-semibold leading-7 ${productTierDescriptionClass[tier]}`}>{getProductSummary(product, course)}</p></div>{isCounseling ? <div className="mt-4 rounded-xl border border-[#D4B174]/45 bg-white/5 p-4"><p className="break-keep text-sm font-black leading-6 text-[#E2C48B]">{product.highlight || COUNSELING_PRODUCT_HIGHLIGHT}</p></div> : null}
                <span className={`mt-6 flex min-h-12 w-full items-center justify-center rounded-xl px-3 text-center font-black leading-5 transition ${productTierButtonClass[tier]}`}>교육 신청하기</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export async function generateMetadata({ params }: CourseIntroPageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = getPlatformCourseBySlug(slug);
  if (!course) return { title: "교육과정 | 리셋 재범방지교육센터" };
  const { title, description } = getCourseSeo(course);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/courses/" + course.slug + "/" },
    openGraph: { title, description, url: "https://resetedu.kr/courses/" + course.slug + "/", siteName: "리셋 재범방지교육센터", locale: "ko_KR", type: "website" },
  };
}

export default async function CourseIntroPage({ params }: CourseIntroPageProps) {
  const { slug } = await params;
  const course = getPlatformCourseBySlug(slug);
  if (!course) notFound();
  const relatedColumns = (COLUMNS_LINKED ? await getColumnsForCourse(course.slug) : []).map((column) => ({ href: columnHref(column.slug), title: column.title, summary: column.summary }));
  const url = siteOrigin + "/courses/" + course.slug + "/";
  const offers = getHeroProducts(course).map((product) => ({ "@type": "Offer", name: product.title, price: product.price, priceCurrency: "KRW", category: "Paid", url }));
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      name: course.title,
      description: getCourseSeo(course).description,
      url,
      inLanguage: "ko",
      provider: { "@type": "EducationalOrganization", name: "리셋 재범방지교육센터", url: siteOrigin + "/" },
      offers,
      educationalCredentialAwarded: course.certificateTitle,
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online" },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "홈", item: siteOrigin + "/" },
        { "@type": "ListItem", position: 2, name: "교육과정", item: siteOrigin + "/courses/" },
        { "@type": "ListItem", position: 3, name: course.title, item: url },
      ],
    },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <CourseDetailRedesign course={course} relatedColumns={relatedColumns} />
    </>
  );
}

async function LegacyCourseIntroPage({ params }: CourseIntroPageProps) {
  const { slug } = await params;
  const course = getPlatformCourseBySlug(slug);
  if (!course) notFound();
  const { basic, advanced } = getMainProductPair(course);
  const heroProducts = getHeroProducts(course);
  const primaryMobileProduct = advanced || basic;

  return (
    <main className="mobile-course-detail keep-korean min-h-screen bg-slate-50 text-slate-950"><CourseViewEvent courseId={course.id} courseName={course.title} />
      <MobileProductSelector courseId={course.id} courseTitle={course.title} courseSummary={course.summary} products={heroProducts} learning={getLearningAreas(course)} recommended={getRecommendedFor(course)} materials={getMaterialTiers(course)} faqs={commonFaqs} />
      <section className="relative overflow-hidden bg-[#06101b] text-white"><div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(23,107,104,0.38),transparent_36%),linear-gradient(135deg,#06101b,#10213f)]" /><div className="relative mx-auto grid max-w-7xl gap-8 px-4 pb-14 pt-16 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:px-8 lg:pb-20 lg:pt-24"><div><Link href="/courses" className={buttonClass("darkSecondary", "sm", "rounded-full px-4 focus:ring-offset-[#06101b]")}>교육과정으로 이동</Link><p className="mt-8 text-sm font-bold uppercase tracking-[0.24em] text-[#9be0d5]">{course.heroLabel}</p><h1 className="mt-4 break-keep text-4xl font-black leading-tight sm:text-5xl lg:text-6xl">{course.title}</h1><p className="mt-6 max-w-3xl break-keep text-base leading-8 text-slate-200 sm:text-lg">{course.summary}</p><div className="mt-8"><CourseCtaLinks course={course} products={heroProducts} advanced={advanced} focusOffsetClass="focus:ring-offset-[#06101b]" /></div></div><div className="grid content-center gap-4"><div className="rounded-[1.25rem] border border-white/10 bg-white/10 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.22)] backdrop-blur"><p className="text-sm font-black text-[#9be0d5]">교육 및 수료자료 준비 흐름</p><div className="mt-4 grid gap-3">{["온라인 교육 수강", course.certificateTitle, advanced ? "인지행동기반 재발방지교육 이수증" : "교육 이수 확인", "출력 및 PDF 저장"].map((item) => <div key={item} className="flex items-center gap-3 rounded-xl bg-white/10 p-3 text-sm font-bold text-white"><Icon className="h-5 w-5 shrink-0 text-[#9be0d5]" />{item}</div>)}</div></div></div></div></section>
      <section className="bg-white px-4 py-14 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl"><SectionTitle eyebrow="Learning" title="주요 학습 내용" /><div className="mt-8 grid gap-4 md:grid-cols-2">{getLearningAreas(course).map((item) => <article key={item.title} className="rounded-[1rem] border border-slate-200 bg-slate-50 p-5"><Icon className="h-5 w-5 text-[#176b68]" /><h3 className="mt-3 text-base font-black leading-snug text-slate-950">{item.title}</h3><p className="mt-2 text-sm leading-7 text-slate-700">{item.body}</p></article>)}</div></div></section>
      <section className="px-4 py-14 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl"><SectionTitle title="이런 분께 권합니다" /><div className="mt-8 grid gap-4 md:grid-cols-3">{getRecommendedFor(course).map((item) => <div key={item} className="flex gap-3 rounded-[1rem] border border-slate-200 bg-white p-5 text-sm font-bold leading-7 text-slate-800 shadow-sm"><Icon className="h-5 w-5 shrink-0 text-[#176b68]" />{item}</div>)}</div></div></section>
      <section className="bg-white px-4 py-14 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl"><SectionTitle title="교육 후 준비할 수 있는 것" /><div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">{getCourseOutcomes(course).map(([title, body]) => <article key={title} className="rounded-[1rem] border border-slate-200 bg-slate-50 p-5"><h3 className="text-base font-black text-slate-950">{title}</h3><p className="mt-2 text-sm leading-7 text-slate-700">{body}</p></article>)}</div></div></section>
      <section className="px-4 py-14 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl"><SectionTitle title="과정별 제공자료" body="실제 제공자료는 그대로 유지하면서 과정별 핵심 구성을 이해하기 쉽게 묶어 안내합니다." /><div className="mt-8 grid gap-4 md:grid-cols-2">{getMaterialTiers(course).map(([title, body]) => <article key={title} className="rounded-[1rem] border border-slate-200 bg-white p-5 shadow-sm"><h3 className="text-base font-black text-[#173968]">{title}</h3><p className="mt-2 break-keep text-sm font-semibold leading-7 text-slate-700">{body}</p></article>)}</div></div></section>
      <section className="px-4 pb-14 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl rounded-2xl border border-[#c8d8e8] bg-[#f5f9fc] p-6 sm:p-8"><p className="text-xs font-black tracking-[0.14em] text-[#176b68]">심리상담 종합과정 추가 서비스</p><h2 className="mt-2 break-keep text-2xl font-black text-slate-950 sm:text-3xl">수료증은 교육이수를, 일일기록은 실천과정을 보여줍니다.</h2><p className="mt-4 max-w-4xl break-keep text-sm leading-7 text-slate-700 sm:text-base">교육에서 배운 재범예방 내용을 일상에서 실천하고, 자신의 행동과 성찰을 날짜별로 기록할 수 있습니다. 작성한 기록은 원하는 기간별로 묶어 PDF로 저장할 수 있습니다.</p><p className="mt-3 break-keep text-sm font-bold text-[#173968]">{getDailyReflectionFocus(course.id)}</p><ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{DAILY_REFLECTION_FEATURES.map((feature) => <li key={feature} className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-700">✓ {feature}</li>)}</ul></div></section>
      <ProductComparison course={course} />
      <section className="px-4 py-14 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl"><SectionTitle title="수강 방법" body="온라인 즉시 수강 및 수료증 등 양형자료 즉시 출력·PDF 저장이 가능합니다." /><div className="mt-8 grid gap-4 md:grid-cols-4">{processSteps.map(([title, body], index) => <article key={title} className="rounded-[1rem] border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm font-black text-[#176b68]">0{index + 1}</p><h3 className="mt-2 text-lg font-black">{title}</h3><p className="mt-3 text-sm leading-7 text-slate-700">{body}</p></article>)}</div></div></section>
      <section className="px-4 py-14 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl"><SectionTitle title="자주 묻는 질문" /><div className="mt-8 grid gap-4 lg:grid-cols-2">{commonFaqs.map(([q, a]) => <details key={q} className="rounded-[1rem] border border-slate-200 bg-white p-5 shadow-sm"><summary className="cursor-pointer text-base font-black text-slate-950">{q}</summary><p className="mt-3 text-sm leading-7 text-slate-700">{a}</p></details>)}</div></div></section>
      <section className="px-4 pb-16 sm:px-6 lg:px-8"><div className="mx-auto max-w-7xl rounded-[1.5rem] bg-[#07111f] p-6 text-white shadow-[0_20px_60px_rgba(7,17,31,0.24)] sm:p-8"><h2 className="text-2xl font-black sm:text-3xl">{course.title} 과정을 확인하세요</h2><p className="mt-3 max-w-3xl text-sm leading-7 text-slate-200">기본 수료과정, 심화이수과정, 심리상담 종합과정 중 필요한 교육 범위에 맞게 신청할 수 있습니다.</p><div className="mt-6"><CourseCtaLinks course={course} products={heroProducts} advanced={advanced} focusOffsetClass="focus:ring-offset-[#07111f]" /></div></div></section>
      {primaryMobileProduct ? <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-12px_30px_rgba(15,23,42,0.16)] backdrop-blur lg:hidden"><div className="mx-auto grid max-w-md grid-cols-[minmax(0,1fr)_auto] items-center gap-3"><div className="min-w-0"><p className="truncate text-xs font-black text-slate-600">{course.shortTitle} {primaryMobileProduct.title}</p><p className="mt-0.5 text-lg font-black text-[#10213f]">{formatApplicationKrw(primaryMobileProduct.price)}</p></div><Link href={getApplyHref(course, primaryMobileProduct.id)} className={buttonClass("primary", "md", "min-h-12 shrink-0 rounded-xl px-5 font-black")}>바로 결제</Link></div></div> : null}
    </main>
  );
}
