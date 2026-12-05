"use client";

import Link from "next/link";
import { type ReactNode } from "react";
import CourseGuideLink from "./course-guide-link";
import { publicCourseGuide } from "@/lib/course/public-course-guide";

type MobileCourse = { id: string; slug: string; shortTitle: string };

const priorityIds = ["dui", "sexual-offense-prevention", "digital-sexual-crime-prevention", "violence-prevention", "fraud-prevention", "prostitution-prevention", "voice-phishing-prevention", "gambling-relapse-prevention"];

const courseImageSrc: Record<string, string> = {
  "property-crime-prevention": "/images/%EC%9E%AC%EC%82%B0%EB%B2%94%EC%A3%84.png",
  "gambling-venue-prevention": "/images/gambling-venue-prevention-icon.webp",
  "corporate-crime-prevention": "/images/corporate-crime-prevention-icon.webp",
  "school-violence-prevention": "/images/%ED%95%99%EA%B5%90%ED%8F%AD%EB%A0%A5.png",
  "domestic-violence-prevention": "/images/%EA%B0%80%EC%A0%95%ED%8F%AD%EB%A0%A5.png",
};

export function CourseIcon({ id }: { id: string }) {
  if (courseImageSrc[id]) {
    return <img src={courseImageSrc[id]} alt="" aria-hidden="true" className="h-full w-full object-contain" />;
  }
  const paths: Record<string, ReactNode> = {
    dui: <><path d="M5 15l1.5-5h11l1.5 5M6 15h12v4H6z"/><circle cx="8" cy="18" r="1"/><circle cx="16" cy="18" r="1"/></>,
    "sexual-offense-prevention": <><path d="M12 3 19 6v5c0 4.4-2.8 7.8-7 10-4.2-2.2-7-5.6-7-10V6z"/><path d="m9 12 2 2 4-5"/></>,
    "digital-sexual-crime-prevention": <><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10 6h4M11 18h2"/></>,
    "violence-prevention": <><path d="M7 12V7a1.5 1.5 0 0 1 3 0v4-6a1.5 1.5 0 0 1 3 0v6-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v5c0 4-2.5 7-7 7-4 0-7-2.5-7-6v-2a1.5 1.5 0 0 1 2-1z"/></>,
    "fraud-prevention": <><path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h4"/><path d="m9 9 1.5 1.5L13 8"/></>,
    "prostitution-prevention": <><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.5-4 2.5-6 6-6s5.5 2 6 6M14 15c3-.5 5 1 6 4"/></>,
    "voice-phishing-prevention": <><path d="M7 3h3l1.5 4-2 1.5a15 15 0 0 0 6 6l1.5-2 4 1.5v3c0 2-1.5 4-4 4C9 20 4 15 3 7c0-2.5 2-4 4-4z"/></>,
    "gambling-relapse-prevention": <><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="8" cy="8" r=".7"/><circle cx="16" cy="8" r=".7"/><circle cx="12" cy="12" r=".7"/><circle cx="8" cy="16" r=".7"/><circle cx="16" cy="16" r=".7"/></>,
    "drug-rehab-prevention": <><path d="M4 13h4l2-6 4 11 2-5h4"/></>,
    "digital-crime": <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></>,
    "unlicensed-driving-prevention": <><path d="M5 15l1.5-5h11l1.5 5M6 15h12v4H6z"/><path d="m4 4 16 16"/></>,
    "hangover-driving-prevention": <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    "reckless-retaliatory-driving-prevention": <><path d="M4 15a8 8 0 0 1 16 0"/><path d="m12 15 4-5M7 18h10"/></>,
    "defamation-insult-prevention": <><path d="M4 4h16v13H9l-5 4z"/><path d="M12 8v4M12 15h.01"/></>,
    "obstruction-public-duty-prevention": <><path d="M12 3 19 6v5c0 4.4-2.8 7.8-7 10-4.2-2.2-7-5.6-7-10V6z"/><path d="M9 10h6M9 14h6M12 7v10"/></>,
    "legal-compliance-awareness": <><path d="M12 3v18M5 7h14M5 7l-3 6h6zM19 7l-3 6h6zM8 21h8"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[id] || paths["legal-compliance-awareness"]}</svg>;
}

export default function MobileCourseGrid({ courses }: { courses: MobileCourse[] }) {
  const ordered = [...courses].sort((a, b) => {
    const ai = priorityIds.indexOf(a.id); const bi = priorityIds.indexOf(b.id);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
  });
  return <section id="mobile-course-grid" className="scroll-mt-24 bg-[#F5F7FA] px-3 py-8 md:hidden" aria-labelledby="mobile-course-title">
    <div className="mx-auto max-w-md">
      <h2 id="mobile-course-title" className="text-[22px] font-black tracking-[-0.025em] text-[#16243A]">사건유형을 선택하세요</h2>
      <p className="mt-2 text-sm leading-6 text-[#627188]">해당 교육을 누르면 과정과 가격을 바로 비교할 수 있습니다.</p>
      <div className="mt-5 grid grid-cols-4 gap-1">
        {ordered.map((course) => <CourseGuideLink key={course.id} href={`/courses/${course.slug}/`} tooltip={publicCourseGuide[course.id]?.tooltip} className="flex h-[106px] min-w-0 flex-col items-center justify-center gap-2.5 rounded-xl border border-[#D7E0EA] bg-white px-0.5 text-center text-[#23476C] shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-[#23476C]/15">
          <span className="h-[34px] w-[34px]"><CourseIcon id={course.id}/></span>
          <span className="line-clamp-2 break-keep text-[13.5px] font-extrabold leading-[1.24] tracking-[-0.04em] text-[#16243A]">{publicCourseGuide[course.id]?.displayName ?? course.shortTitle}</span>
        </CourseGuideLink>)}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#DFE5EC] pt-4">
        <Link href="/family-education/" className="flex min-h-14 items-center justify-center gap-2.5 rounded-xl bg-[#172B45] px-3 text-center text-base font-extrabold !text-white">
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c.5-4 2.5-6 5-6s4.5 2 5 6M14 15c3-.5 5 1 6 4"/></svg>
          <span>가족교육</span>
        </Link>
        <Link href="/prison-education/" className="flex min-h-14 items-center justify-center gap-2.5 rounded-xl border border-[#172B45] bg-white px-3 text-center text-base font-extrabold text-[#172B45]">
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z"/><path d="m15.2 10.7 1.3 1.3 2.5-3"/></svg>
          <span>수용자교육</span>
        </Link>
      </div>
    </div>
  </section>;
}
