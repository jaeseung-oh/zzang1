import Link from "next/link";
import { platformCourseCategories } from "@/lib/course/platform-courses";
import { homeCourseRank } from "@/lib/course/home-course-order";

// Compact, visible link list at the very bottom of the home page (user request 2026-12-15, replacing the
// four-card intent section). Each link names what its destination section really contains and points
// at it: the course's 재발방지교육 section and its 수료증·이수증 section. Plain visible links only —
// no hidden or low-contrast keyword text (Google spam policy, Naver search guide).
export default function HomeSearchIntentGuide() {
  const courses = [...platformCourseCategories].sort((a, b) => homeCourseRank(a.id) - homeCourseRank(b.id));
  return (
    <nav className="keep-korean border-t border-[#E2E8F0] bg-white px-5 pt-8 pb-[calc(96px+env(safe-area-inset-bottom))] md:px-6 md:pb-10 lg:px-8" aria-labelledby="home-course-links-title">
      <div className="mx-auto max-w-[430px] md:max-w-7xl">
        <h2 id="home-course-links-title" className="text-[14px] font-black text-[#334155]">
          사건유형별 재발방지교육·수료증·이수증 바로가기
        </h2>
        <ul className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1.5 text-[13px] leading-6 text-[#475569] sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const compliance = course.id === "legal-compliance-awareness";
            const name = compliance ? "준법의식 교육" : course.shortTitle;
            return (
              <li key={course.slug} className="break-keep">
                {compliance ? null : (
                  <>
                    <Link href={`/courses/${course.slug}/#course-relapse-prevention`} className="!text-[#475569] hover:!underline">
                      {name} 재발방지교육
                    </Link>
                    <span aria-hidden="true"> · </span>
                  </>
                )}
                <Link href={`/courses/${course.slug}/#course-completion-proof`} className="!text-[#475569] hover:!underline">
                  {name} 수료증·이수증
                </Link>
              </li>
            );
          })}
          <li className="break-keep">
            <Link href="/education-certificates/" className="!text-[#475569] hover:!underline">재범방지교육 수료증·이수증 발급 안내</Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}
