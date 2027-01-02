import Link from "next/link";
import type { Metadata } from "next";
import CourseListLinks from "@/app/components/course-list-links";
import CoursePremiumContent from "@/app/components/course-premium-content";
import HomePicker from "@/app/components/home/home-picker";
import styles from "@/app/components/home/home.module.css";
import { homePickCourses } from "@/lib/course/home-picker";
import { platformCourseCategories } from "@/lib/course/platform-courses";
import { pageMetadata } from "@/lib/seo/page-metadata";
import { shareCard } from "@/lib/seo/share-image";
import "./course-premium.css";

export const metadata: Metadata = pageMetadata({
  title: "교육과정 | 리셋 재범방지교육센터",
  description: `${platformCourseCategories.length}개 사건유형별 재범방지교육 과정. 기본 수료·심화이수·심리상담 과정별 교육비와 발급 양형자료를 비교하세요.`,
  path: "/courses/",
  image: shareCard("courses", "사건유형별 재범방지교육"),
});

// The same courses, names and order as the list on the page.
const listedCourses = homePickCourses.map(({ id }) => platformCourseCategories.find((course) => course.id === id)!);
const courseListJsonLd = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  itemListElement: listedCourses.map((course, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: course.title,
    url: `https://resetedu.kr/courses/${course.slug}/`,
    image: shareCard(course.slug, course.title).url,
  })),
};

export default function CoursesPage() {
  return (
    <main className={styles.home}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(courseListJsonLd).replace(/</g, "\\u003c") }} />
      <CourseListLinks slugs={Object.fromEntries(platformCourseCategories.map((course) => [course.id, course.slug]))} />
      {/* The same picker as the home page. */}
      <HomePicker courses={homePickCourses} pageTitle="나에게 맞는 재범방지교육을 선택하세요" />

      <section className={styles.section} aria-labelledby="course-list">
        <div className={styles.inner}>
          <h2 id="course-list" className={styles.title}>사건유형별 교육과정 {platformCourseCategories.length}개</h2>
          <p className={styles.lead}>교육 이름을 누르면 배우는 내용과 받는 서류를 자세히 볼 수 있어요.</p>
          <ul className={styles.courseSummaries}>
            {listedCourses.map((course) => (
              <li key={course.id}>
                <h3><Link href={`/courses/${course.slug}/`} prefetch={false}>{course.title}</Link></h3>
                <p>{course.summary}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className={`${styles.section} ${styles.pale}`}>
        <div className={styles.inner}><CoursePremiumContent /></div>
      </div>
    </main>
  );
}
