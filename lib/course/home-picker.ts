// Data for the course picker on the home page (#pick). Names, prices, materials and product IDs are read
// from the product catalog; nothing is assembled from naming patterns, because product IDs differ by course
// (dui-cbt-basic, drug-addiction-premium, ...).
import type { ApplicationProduct } from "@/lib/course/application-products";
import { homeCourseRank } from "@/lib/course/home-course-order";
import { getPlatformCourseProducts, platformCourseCategories, type CourseCategory } from "@/lib/course/platform-courses";
import { homePickerFirst, type HomePickCourse, type HomePickMaterial, type HomePickPlan, type HomePlanTier } from "@/lib/course/home-picker-types";
import { publicCourseGuide } from "@/lib/course/public-course-guide";

const WRITTEN = /계획서|서약서|소감문|반성문|일일기록지/;
const COUNSELING_MATERIAL = /전체 포함|일일기록지|심리상담 진행|의견서|탄원서/;

function planMaterials(course: CourseCategory, tier: HomePlanTier, product: ApplicationProduct): HomePickMaterial[] {
  return product.includes
    .filter((item) => item !== "온라인 재범방지교육" && item !== "인쇄 및 PDF 저장")
    // The base course is already the 준법의식 education, so no second one is issued
    // (same rule as the course page, components/course-detail-redesign.tsx).
    .filter((item) => !(course.id === "legal-compliance-awareness" && item === "준법의식교육 및 수료증"))
    .filter((item) => tier !== "counseling" || COUNSELING_MATERIAL.test(item))
    .map((item) => ({ label: item.replace(/ (?:PDF )?발급$/, ""), written: WRITTEN.test(item) }));
}

function planSummary(tier: HomePlanTier, materials: HomePickMaterial[]) {
  if (tier === "basic") return "교육을 듣고 수료증과 기본 작성자료를 받아요.";
  if (tier === "counseling") return "심화 전체에 개별 심리상담과 의견서를 더해요.";
  return `기본 전체에 교육 ${materials.filter(({ label }) => /교육 및 (?:이수증|수료증)/.test(label)).length}개와 상세내역서를 더해요.`;
}

function coursePlans(course: CourseCategory): HomePickPlan[] {
  const products = getPlatformCourseProducts(course);
  const find: Record<HomePlanTier, ApplicationProduct | undefined> = {
    basic: products.find((product) => product.id === course.basicProductId),
    advanced: products.find((product) => product.id === course.advancedProductId),
    counseling: products.find((product) => product.planId === "counseling"),
  };
  return (["basic", "advanced", "counseling"] as const).flatMap((tier) => {
    const product = find[tier];
    if (!product) return [];
    const materials = planMaterials(course, tier, product);
    return [{
      tier,
      productId: product.id,
      name: product.title.replace(course.title, "").trim(),
      summary: planSummary(tier, materials),
      price: product.price,
      href: `/checkout/order/?${new URLSearchParams({ categoryId: course.id, productId: product.id })}`,
      materials,
    }];
  });
}

const pickerRank = (id: string) => {
  const first = homePickerFirst.indexOf(id);
  return first === -1 ? homePickerFirst.length + homeCourseRank(id) : first;
};

export const homePickCourses: HomePickCourse[] = [...platformCourseCategories]
  .sort((a, b) => pickerRank(a.id) - pickerRank(b.id))
  .map((course) => ({
    id: course.id,
    name: publicCourseGuide[course.id]?.displayName ?? course.shortTitle,
    title: course.title,
    plans: coursePlans(course),
  }));
