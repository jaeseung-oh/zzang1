import type { Metadata } from "next";
import { shareCard } from "@/lib/seo/share-image";
import PrisonEducationRedesign from "@/app/components/prison-education-redesign";
import { prisonEducationProducts } from "@/lib/course/application-products";

const title = "수용자 재범방지교육·구치소 교도소 서면교육 | 리셋 재범방지교육센터";
const description =
  "구치소·교도소 수용자를 위한 서면 재범방지교육. 자체 개발 교재로 학습하고 수료증 등 양형자료를 준비하며 가족·변호인이 대리신청합니다.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/prison-education/" },
  openGraph: { title, description, url: "https://resetedu.kr/prison-education/", siteName: "리셋 재범방지교육센터", locale: "ko_KR", type: "website", images: [shareCard("prison-education", "수용자 재범방지교육")] },
  twitter: { card: "summary_large_image", title, description, images: [shareCard("prison-education", "수용자 재범방지교육")] },
};

const url = "https://resetedu.kr/prison-education/";
// Facts shown on the page: written self-study course, products and prices from the catalog.
const schema = [
  {
    "@context": "https://schema.org",
    "@type": "Course",
    name: "수용자 재범방지교육(서면교육)",
    description,
    url,
    inLanguage: "ko",
    provider: { "@type": "EducationalOrganization", name: "리셋 재범방지교육센터", url: "https://resetedu.kr/" },
    offers: prisonEducationProducts.map((product) => ({ "@type": "Offer", name: product.title, price: product.price, priceCurrency: "KRW", category: "Paid", url })),
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "Correspondence" },
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "리셋 재범방지교육센터", item: "https://resetedu.kr/" },
      { "@type": "ListItem", position: 2, name: "수용자 재범방지교육", item: url },
    ],
  },
];

export default function PrisonEducationPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <PrisonEducationRedesign />
    </>
  );
}
