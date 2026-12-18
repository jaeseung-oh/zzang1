const releaseIdPattern = /^[a-z0-9][a-z0-9-]{0,47}$/;
const assetPathPattern = /^\/__general-([a-z0-9-]+)(\/_next\/static\/.+)$/;

function isPaymentPath(path) {
    return /^\/(?:checkout|payment)(?:\/|$)/.test(path);
}

// Admin pages listed here are served by the current general release instead of the prison original.
// Every other admin page, including prison education admin, stays where it was.
function generalAdminPages(env) {
    try {
        const pages = JSON.parse(env.GENERAL_ADMIN_PAGES || "[]");
        return new Set((Array.isArray(pages) ? pages : [])
            .filter((page) => typeof page === "string" && /^\/admin\/[a-z0-9-]+\/$/.test(page)));
    } catch {
        return new Set();
    }
}

// Public information pages listed here move from their pinned builds to the current
// general release. Their checkout, payment and admin pages stay pinned.
// /prison-education/ must not move to a general build: built without
// NEXT_PUBLIC_PRISON_API_BASE_URL its apply button opens the general checkout
// (/checkout/order/) instead of the prison checkout. It needs a prison build.
const movablePublicPages = new Set(["/verify-document/"]);
export function generalPublicPages(env) {
    if (!env.GENERAL_RELEASE_ID || !releaseIdPattern.test(env.GENERAL_RELEASE_ID)) return new Set();
    try {
        const pages = JSON.parse(env.GENERAL_PUBLIC_PAGES || "[]");
        return new Set((Array.isArray(pages) ? pages : []).filter((page) => movablePublicPages.has(page)));
    } catch {
        return new Set();
    }
}

// General checkout and payment pages follow the general release only with this explicit setting.
// Removing it returns them to the pinned COURSE_GUIDE_PAGES_ORIGIN build.
function generalPaymentPages(env) {
    return env.GENERAL_PAYMENT_PAGES === "general" && releaseIdPattern.test(env.GENERAL_RELEASE_ID || "");
}

export function generalReleaseRoute(request, env, prisonPages) {
    if (!["GET", "HEAD"].includes(request.method)) return null;
    const url = new URL(request.url);
    const path = url.pathname;
    const namespaced = path.match(assetPathPattern);
    if (namespaced) {
        const [, id, asset] = namespaced;
        const origins = JSON.parse(env.GENERAL_ASSET_ORIGINS || "{}");
        return { asset, origin: Object.hasOwn(origins, id) ? origins[id] : null };
    }
    if (path.startsWith("/__general-")) return { asset: path, origin: null };
    if (!env.GENERAL_RELEASE_ID) return null;
    if (path.startsWith("/_next/static/")) {
        return { asset: path, origin: env.COURSE_GUIDE_PAGES_ORIGIN };
    }
    if (path.startsWith("/__course-guide-release/_next/static/")) {
        return { asset: path.slice("/__course-guide-release".length), origin: env.COURSE_GUIDE_PAGES_ORIGIN };
    }
    if (path.startsWith("/__prison-release/")) return null;

    const flight = request.headers.get("RSC") === "1" && path.endsWith(".txt");
    const page = path.replace(/\/index\.(?:html|txt)$/, "/").replace(/\.txt$/, "/").replace(/\/?$/, "/");
    const moved = generalPublicPages(env).has(page);
    const prison = prisonPages.has(page) && page !== "/verify-document/" && !moved;
    const admin = /^\/admin(?:\/|$)/.test(page);
    const generalAdmin = admin && !prison && releaseIdPattern.test(env.GENERAL_RELEASE_ID) && generalAdminPages(env).has(page);
    const legacy = (isPaymentPath(page) && !generalPaymentPages(env)) || /^\/api(?:\/|$)/.test(page) || (page === "/verify-document/" && !moved) || page === "/naver-tracking/";
    const isolated = prison || (admin && !generalAdmin) || legacy;
    const expected = isolated ? null : env.GENERAL_RELEASE_ID;
    // A separately pinned prison admin build must not exchange Flight data with the other admin build.
    const splitAdmin = admin && !generalAdmin && Boolean(env.PRISON_ADMIN_PAGES_ORIGIN);
    if (flight && (request.headers.get("x-deployment-id") !== expected || prison || splitAdmin)) {
        url.pathname = page;
        url.searchParams.delete("_rsc");
        return { redirect: url.href };
    }
    if (prison) return null;
    if (admin) return { origin: generalAdmin ? env.GENERAL_PAGES_ORIGIN : env.PRISON_PAGES_ORIGIN, admin };
    if (legacy) return { origin: env.COURSE_GUIDE_PAGES_ORIGIN };
    if (!releaseIdPattern.test(env.GENERAL_RELEASE_ID)) return { origin: null };
    return { origin: env.GENERAL_PAGES_ORIGIN, general: true };
}

export function validateStaticAsset(response, path) {
    const type = response.headers.get("Content-Type") || "";
    const expected = path.endsWith(".css") ? /(?:^|\s)text\/css\b/i
        : /\.(?:js|mjs)$/.test(path) ? /(?:javascript|ecmascript)/i : null;
    if (response.status === 404 || (response.status >= 300 && response.status < 400 && response.status !== 304) ||
        (response.ok && (/text\/html/i.test(type) || (expected && !expected.test(type))))) {
        return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    return response;
}

// Fixed Pages preview origins answer with "X-Robots-Tag: noindex". Production
// general pages served from them must not pass that header on to crawlers.
export function withoutPreviewNoindex(response, general, preview) {
    if (!general || preview || response.headers.get("X-Robots-Tag")?.trim().toLowerCase() !== "noindex") return response;
    const headers = new Headers(response.headers);
    headers.delete("X-Robots-Tag");
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
