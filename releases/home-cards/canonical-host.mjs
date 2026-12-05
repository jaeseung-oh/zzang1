// www.resetedu.kr is attached to the Pages project as a custom domain but has
// no purpose of its own. Send page views to the apex host with a permanent
// redirect, keeping the path and every query parameter (gclid, n_*, utm_*,
// PortOne return values). Only GET and HEAD move: a 301 can turn a POST into
// a GET, so other methods keep reaching the origin exactly as before.
export const CANONICAL_HOST = "resetedu.kr";
const aliasHosts = new Set(["www.resetedu.kr"]);

export function canonicalHostRedirect(request) {
    const url = new URL(request.url);
    if (!aliasHosts.has(url.hostname.toLowerCase())) return null;
    if (request.method !== "GET" && request.method !== "HEAD") return null;
    const target = new URL(url.pathname + url.search, `https://${CANONICAL_HOST}`);
    return new Response(null, {
        status: 301,
        headers: { Location: target.href, "Cache-Control": "public, max-age=3600" },
    });
}
