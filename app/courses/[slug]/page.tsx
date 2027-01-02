import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CourseDetailRedesign from "@/app/components/course-detail-redesign";
import { columnHref, getColumnsForCourse } from "@/lib/columns/catalog";
import type { ApplicationProduct } from "@/lib/course/application-products";
import { getMainProductPair, getPlatformCourseBySlug, getPlatformCourseProducts, platformCourseCategories, type CourseCategory } from "@/lib/course/platform-courses";
import { getCourseSeo } from "@/lib/seo/course-seo";
import { siteOrigin } from "@/lib/seo/public-pages";
import { shareCard } from "@/lib/seo/share-image";

export function generateStaticParams() {
  return platformCourseCategories.map((course) => ({ slug: course.slug }));
}

type CourseIntroPageProps = { params: Promise<{ slug: string }> };

function offeredProducts(course: CourseCategory) {
  const products = getPlatformCourseProducts(course);
  const { basic, advanced } = getMainProductPair(course);
  const counseling = products.find((product) => product.planId === "counseling");
  return [basic, advanced, counseling].filter(Boolean) as ApplicationProduct[];
}

export async function generateMetadata({ params }: CourseIntroPageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = getPlatformCourseBySlug(slug);
  if (!course) return { title: "교육과정 | 리셋 재범방지교육센터" };
  const { title, description } = getCourseSeo(course);
  const image = shareCard(course.slug, course.title);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/courses/" + course.slug + "/" },
    openGraph: { title, description, url: "https://resetedu.kr/courses/" + course.slug + "/", siteName: "리셋 재범방지교육센터", locale: "ko_KR", type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function CourseIntroPage({ params }: CourseIntroPageProps) {
  const { slug } = await params;
  const course = getPlatformCourseBySlug(slug);
  if (!course) notFound();
  const relatedColumns = (await getColumnsForCourse(course.slug, 2)).map((column) => ({ href: columnHref(column.slug), title: column.title, summary: column.summary }));
  const url = siteOrigin + "/courses/" + course.slug + "/";
  const offers = offeredProducts(course).map((product) => ({ "@type": "Offer", name: product.title, price: product.price, priceCurrency: "KRW", category: "Paid", url }));
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      name: course.title,
      description: getCourseSeo(course).description,
      url,
      image: shareCard(course.slug, course.title).url,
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
        { "@type": "ListItem", position: 1, name: "리셋 재범방지교육센터", item: siteOrigin + "/" },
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
