"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export default function ReadabilityRouteClass() {
  const pathname = usePathname() || "/";

  useEffect(() => {
    const normalizedPathname = pathname.replace(/\/$/, "") || "/";
    const isAdminRoute = normalizedPathname === "/admin" || normalizedPathname.startsWith("/admin/");
    const printLikeRoutes = ["/certificate", "/prevention-documents", "/resources"];
    const shouldBoost = normalizedPathname !== "/" && !printLikeRoutes.some((route) => normalizedPathname === route || normalizedPathname.startsWith(route + "/"));
    document.body.classList.toggle("reset-user-ui", !isAdminRoute);
    document.body.classList.toggle("reset-admin-route", isAdminRoute);
    document.body.classList.toggle("readability-boost", shouldBoost && !isAdminRoute);
    return () => {
      document.body.classList.remove("reset-user-ui");
      document.body.classList.remove("reset-admin-route");
      document.body.classList.remove("readability-boost");
    };
  }, [pathname]);

  return null;
}
