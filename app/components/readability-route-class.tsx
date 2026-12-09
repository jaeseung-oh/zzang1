"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { readabilityBodyClasses } from "@/lib/readability-route";

// The first page load gets these classes from the inline script in app/layout.tsx
// (before paint); this keeps them right on client-side navigation.
export default function ReadabilityRouteClass() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    for (const [name, on] of Object.entries(readabilityBodyClasses(pathname))) {
      document.body.classList.toggle(name, on);
    }
    return () => {
      document.body.classList.remove("reset-user-ui");
      document.body.classList.remove("reset-admin-route");
      document.body.classList.remove("readability-boost");
    };
  }, [pathname]);

  return null;
}
