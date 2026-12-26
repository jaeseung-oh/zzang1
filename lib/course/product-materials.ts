import type { ApplicationProduct } from "@/lib/course/application-products";
import type { HomePickMaterial } from "@/lib/course/home-picker-types";

// What a product gives, read from the catalog. Used by the pickers and the order page, so both list the same things.
const WRITTEN = /계획서|서약서|소감문|반성문|일일기록지/;

export function getProductMaterials(categoryId: string, product: ApplicationProduct): HomePickMaterial[] {
  return product.includes
    .filter((item) => item !== "온라인 재범방지교육" && item !== "인쇄 및 PDF 저장")
    // The base course is already the 준법의식 education, so no second one is issued
    // (same rule as the course page, components/course-detail-redesign.tsx).
    .filter((item) => !(categoryId === "legal-compliance-awareness" && item === "준법의식교육 및 수료증"))
    .map((item) => ({ label: item.replace(/ (?:PDF )?발급$/, ""), written: WRITTEN.test(item) }));
}
