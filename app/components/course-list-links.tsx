"use client";

import { useEffect } from "react";

// Older links open the list with a case in the address (/courses/?category=dui); send them to that course.
export default function CourseListLinks({ slugs }: { slugs: Record<string, string> }) {
  useEffect(() => {
    const slug = slugs[new URLSearchParams(window.location.search).get("category") || ""];
    if (slug) window.location.replace(`/courses/${slug}/`);
  }, [slugs]);
  return null;
}
