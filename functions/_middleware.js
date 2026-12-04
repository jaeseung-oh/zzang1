export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  // Old static exports can outlive an administrator's change of visibility.
  const columnPath = url.pathname.replace(/%([0-9a-f]{2})/gi, (_, byte) => String.fromCharCode(parseInt(byte, 16)));
  const column = /^\/columns\/([a-z0-9-]+)(?:\/index\.(?:html|txt)|\.html|\/?)$/.exec(columnPath);
  const checkVisibility = column && env?.COLUMN_PUBLIC_API_URL;
  if (checkVisibility) {
    try {
      const endpoint = new URL(env.COLUMN_PUBLIC_API_URL);
      endpoint.searchParams.set("slug", column[1]);
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) throw new Error("Column visibility unavailable");
      const { columns } = await response.json();
      if (!columns.some((entry) => entry.slug === column[1] && entry.status === "published")) {
        return new Response("칼럼을 찾을 수 없습니다.", { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
      }
    } catch {
      return new Response("칼럼을 일시적으로 불러올 수 없습니다.", { status: 503, headers: { "Cache-Control": "no-store" } });
    }
  }
  if (url.pathname === "/naver-tracking/") {
    const response = await next();
    const result = new Response(response.body, response);
    result.headers.delete("X-Frame-Options");
    result.headers.set("Content-Security-Policy", "frame-ancestors 'self'; base-uri 'none'; object-src 'none'");
    return result;
  }

  const flightPath = /\/index\.txt\/?$/.test(url.pathname);

  if (flightPath) {
    const isRouterRequest = request.headers.get("RSC") === "1"
      && request.headers.get("Sec-Fetch-Mode") !== "navigate";

    if (!isRouterRequest) {
      url.pathname = url.pathname.replace(/index\.txt\/?$/, "");
      url.searchParams.delete("_rsc");
      return new Response(null, {
        status: 307,
        headers: {
          Location: url.toString(),
          "Cache-Control": "no-store",
          Vary: "RSC, Sec-Fetch-Mode",
        },
      });
    }
  }

  const response = await next();
  if (!flightPath && url.pathname !== "/" && !checkVisibility) return response;

  const result = new Response(response.body, response);
  result.headers.set("Cache-Control", "no-store");
  if (flightPath) result.headers.append("Vary", "RSC, Sec-Fetch-Mode");
  return result;
}
