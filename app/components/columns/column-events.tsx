"use client";

import Link from "next/link";
import { useEffect, useRef, type ComponentProps } from "react";
import { trackEvent } from "@/lib/analytics/ga";

type ColumnEvent = "column_click" | "column_education_click";

export function ColumnLink({ event, slug, ...props }: ComponentProps<typeof Link> & { event?: ColumnEvent; slug: string }) {
  return <Link {...props} onClick={() => { if (event) trackEvent(event, { column_slug: slug }); }} />;
}

export function ColumnReadEvents({ slug }: { slug: string }) {
  const viewed = useRef("");
  const completed = useRef("");
  useEffect(() => {
    if (viewed.current !== slug) {
      viewed.current = slug;
      trackEvent("column_view", { column_slug: slug });
    }
    const body = document.getElementById("column-body");
    if (!body) return;
    const check = () => {
      const bounds = body.getBoundingClientRect();
      if (completed.current === slug || bounds.top + bounds.height * 0.9 > window.innerHeight) return;
      completed.current = slug;
      trackEvent("column_scroll_complete", { column_slug: slug });
      window.removeEventListener("scroll", check);
    };
    window.addEventListener("scroll", check, { passive: true });
    check();
    return () => window.removeEventListener("scroll", check);
  }, [slug]);
  return null;
}
