// www.resetedu.kr is attached to the Pages project as a custom domain but has
// no purpose of its own. Send page views to the apex host with a permanent
// redirect, keeping the path and every query parameter (gclid, n_*, utm_*,
// PortOne return values). Only GET and HEAD move: a 301 can turn a POST into
// a GET, so other methods keep reaching the origin exactly as before.
export const CANONICAL_HOST = "resetedu.kr";
const aliasHosts = new Set(["www.resetedu.kr"]);

// Plain-http visits to the apex move to https the same way, so crawlers see one
// address per page (Always Use HTTPS is off in the zone settings).
export function canonicalHostRedirect(request) {
    const url = new URL(request.url);
    const host = url.hostname.toLowerCase();
    const plainHttpApex = host === CANONICAL_HOST && url.protocol === "http:";
    if (!aliasHosts.has(host) && !plainHttpApex) return null;
    if (request.method !== "GET" && request.method !== "HEAD") return null;
    // Build on a fixed origin and assign path and query separately: a path such as
    // "//example.com" must never become the redirect host.
    const target = new URL(`https://${CANONICAL_HOST}/`);
    target.pathname = url.pathname;
    target.search = url.search;
    return new Response(null, {
        status: 301,
        headers: { Location: target.href, "Cache-Control": "public, max-age=3600" },
    });
}
