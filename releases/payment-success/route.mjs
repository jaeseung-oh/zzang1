const success = "/payment/success/";
const successPaths = new Set([success, "/payment/success", "/payment/success.txt", "/payment/success/index.txt"]);
const pinnedPages = /^https:\/\/[a-f0-9]{8}\.[a-z0-9-]+\.pages\.dev$/;
const namespace = /^\/__payment-release-[a-z0-9-]+$/;

export async function routePaymentRelease(request, env, fetchAsset = fetch) {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const origin = env.PAYMENT_RELEASE_ORIGIN;
  const prefix = env.PAYMENT_RELEASE_ASSET_PREFIX;
  if (!pinnedPages.test(origin ?? "") || !namespace.test(prefix ?? "")) return null;

  const url = new URL(request.url);
  const asset = url.pathname.startsWith(prefix + "/_next/static/");
  if (!asset) {
    if (env.PAYMENT_RELEASE_ENABLED !== "true" || !successPaths.has(url.pathname)) return null;
    const orderHints = ["paymentId", "categoryId", "category", "productId", "courseId"];
    if (orderHints.some((key) => url.searchParams.getAll(key).some((id) =>
      id.trim().toLowerCase().startsWith("prison-")
    ))) return null;
    if (url.pathname !== success) {
      url.pathname = success;
      url.searchParams.delete("_rsc");
      return new Response(null, { status: 307, headers: { Location: url.href, "Cache-Control": "no-store" } });
    }
  }

  // Pages holds static files. Never pass the browser's query, credentials, or RSC headers upstream.
  try {
    const response = await fetchAsset(new Request(origin + (asset ? url.pathname : success), {
      method: request.method,
      redirect: "manual",
    }));
    if (!asset && (!response.ok || !response.headers.get("Content-Type")?.includes("text/html"))) return null;
    if (asset && !response.ok) return new Response(null, { status: response.status === 404 ? 404 : 502 });
    const headers = new Headers(response.headers);
    headers.delete("Set-Cookie");
    if (!asset) {
      headers.set("Cache-Control", "no-store");
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      headers.set("X-Robots-Tag", "noindex, noarchive");
      headers.set("X-Content-Type-Options", "nosniff");
    }
    return new Response(request.method === "HEAD" ? null : response.body, { status: response.status, headers });
  } catch {
    return asset ? new Response(null, { status: 502 }) : null;
  }
}
