// Body classes for the public readability styles (app/globals.css: body.reset-user-ui,
// body.readability-boost). They must be on <body> before the first paint: applying them
// after hydration enlarged the text and shifted course pages (CLS ~0.1-0.2 on mobile).
// The inline script in app/layout.tsx and ReadabilityRouteClass (client navigation)
// share this logic.
export const PRINT_LIKE_ROUTES = ["/certificate", "/prevention-documents", "/resources"] as const;

export function readabilityBodyClasses(pathname: string) {
  const normalized = pathname.replace(/\/$/, "") || "/";
  const isAdminRoute = normalized === "/admin" || normalized.startsWith("/admin/");
  const printLike = PRINT_LIKE_ROUTES.some((route) => normalized === route || normalized.startsWith(route + "/"));
  const shouldBoost = normalized !== "/" && !printLike;
  return {
    "reset-user-ui": !isAdminRoute,
    "reset-admin-route": isAdminRoute,
    "readability-boost": shouldBoost && !isAdminRoute,
  };
}

// Same rules as readabilityBodyClasses, inlined so it runs before React loads.
export const readabilityBodyClassScript = `(function(){try{var p=location.pathname.replace(/\\/$/,"")||"/";var a=p==="/admin"||p.indexOf("/admin/")===0;var r=${JSON.stringify(PRINT_LIKE_ROUTES)};var k=r.some(function(x){return p===x||p.indexOf(x+"/")===0});var c=document.body.classList;c.toggle("reset-user-ui",!a);c.toggle("reset-admin-route",a);c.toggle("readability-boost",p!=="/"&&!k&&!a);}catch(e){}})();`;
