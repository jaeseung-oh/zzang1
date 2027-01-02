import content from "./content.json";
import { canonicalHostRedirect } from "./canonical-host.mjs";
import { generalPublicPages, generalReleaseRoute, validateStaticAsset, withoutPreviewNoindex } from "./general-release.mjs";
import { addShareImage } from "./share-image.mjs";

import installCards from "./install-cards.txt";
import courseIcons from "./course-icons.txt";
import coursePremiumCss from "../../app/courses/course-premium.css";
import coursePremiumContent from "./course-premium-content.txt";
import installCoursePremium from "./install-course-premium.txt";
import accountBarCss from "../../app/components/account-bar.css";
import accountBarLegacyCss from "./account-bar-legacy.txt";
import accountBarMarkup from "./account-bar-markup.txt";
import installAccountBar from "./install-account-bar.txt";
import preventionPlanSample from "../../public/재발방지계획서 최종.jpg";
import actionPlanSample from "../../public/실천계획서 최종.jpg";
import pledgeSample from "../../public/서약서 최종.jpg";
import naverSiteVerification from "../../public/navere19d2541b21449aba7bb0c8cbfa1202a.html";

// Naver Search Advisor ownership file. Pages redirects *.html to the extensionless path,
// so the router answers this exact path itself with the committed file's bytes.
const naverSiteVerificationPath = "/navere19d2541b21449aba7bb0c8cbfa1202a.html";

const markup = `<style>[data-home-card-original]{display:none!important}${content.css}</style>
<template id="approved-desktop-cards">${content.desktop}</template>
<template id="approved-mobile-cards">${content.mobile}</template>
<script>${installCards}</script>`;

function publicAccountBar(rewriter) {
    return rewriter
        .on("head", { element(element) {
            element.append(`<style id="resetedu-account-bar-style">${accountBarCss}\n${accountBarLegacyCss}</style>`, { html: true });
        } })
        .on("body", { element(element) {
            element.append(`${accountBarMarkup}<script>${installAccountBar}</script>`, { html: true });
        } });
}

function rewriteHtml(response, rewriter) {
    const headers = new Headers(response.headers);
    headers.delete("ETag");
    headers.delete("Content-Length");
    return rewriter.transform(new Response(response.body, { status: response.status, headers }));
}

const prisonAdminMenu = `<script>(() => {
    const href = "/admin/prison-education/";
    function addMenuItem() {
        const heading = Array.from(document.querySelectorAll("aside h1"))
            .find((element) => element.textContent.trim() === "관리자 페이지");
        const menu = heading?.closest("aside")?.querySelector("nav");
        if (!menu || Array.from(menu.querySelectorAll("a")).some((link) =>
            new URL(link.href).pathname.replace(/\\/?$/, "/") === href)) return;
        const template = menu.querySelector('a[href="/admin/counseling"]') || menu.querySelector("a");
        if (!template || template.children.length < 2) return;
        const link = template.cloneNode(true);
        link.href = href;
        link.className = "min-w-0 rounded-xl px-3 py-2.5 text-sm font-semibold transition lg:px-4 lg:py-3 bg-[#f8fafc] text-slate-700 hover:bg-[#eef4ff]";
        link.children[0].textContent = "교육관리";
        link.children[1].textContent = "수용자교육 관리";
        menu.firstElementChild.after(link);
    }
    new MutationObserver(addMenuItem).observe(document.body, { childList: true, subtree: true });
    addMenuItem();
})();</script>`;

const prisonPages = new Set([
    "/prison-education/", "/prison-education/checkout/", "/prison-education/payment/success/",
    "/admin/prison-education/", "/verify-document/",
]);

const courseGuidePages = new Set([
    "/", "/verify-document/",
    ...[
        "dui-prevention", "fraud-prevention", "violence-prevention",
        "gambling-relapse-prevention", "sexual-offense-prevention",
        "prostitution-prevention", "drug-addiction-relapse-prevention",
        "digital-crime-prevention", "reckless-retaliatory-driving-prevention",
        "defamation-insult-prevention", "unlicensed-driving-prevention",
        "hangover-driving-prevention", "voice-phishing-prevention",
        "digital-sexual-crime-prevention", "legal-compliance-awareness",
        "obstruction-public-duty-prevention", "gambling-venue-prevention",
        "corporate-crime-prevention", "property-crime-prevention",
        "school-violence-prevention", "domestic-violence-prevention",
    ].map((slug) => `/courses/${slug}/`),
]);

const courseGuideImages = new Map([
    [encodeURI("/재발방지계획서 최종.jpg"), preventionPlanSample],
    [encodeURI("/실천계획서 최종.jpg"), actionPlanSample],
    [encodeURI("/서약서 최종.jpg"), pledgeSample],
]);

function forward(request, origin, pathname) {
    const destination = new URL(request.url);
    const target = new URL(origin);
    destination.protocol = target.protocol;
    destination.host = target.host;
    destination.pathname = pathname;
    const headers = new Headers(request.headers);
    headers.delete("Cookie");
    return fetch(new Request(destination, request), { headers, redirect: "manual" });
}

// Prison builds share the /__prison-release namespace. The pinned prison original serves most pages and
// PRISON_ASSET_ORIGINS adds builds pinned for single pages (PRISON_ADMIN_PAGES_ORIGIN, PRISON_PUBLIC_PAGES_ORIGIN). Asset names are
// content hashed, so falling through to the next build cannot mix files from different builds.
function prisonAssetOrigins(env) {
    try {
        const origins = JSON.parse(env.PRISON_ASSET_ORIGINS || "[]");
        return Array.isArray(origins) ? origins.filter((origin) => typeof origin === "string" && /^https:\/\/[a-z0-9-]+\.zzang1\.pages\.dev$/.test(origin)) : [];
    } catch {
        return [];
    }
}

// A 304 answers a browser revalidation (normal reload) for a file this build has; treating it as a miss
// fell through to builds without the file and returned their 404 page, so pages broke until a hard reload.
const isPrisonAssetHit = (response) => response.status === 304 || (response.ok && !response.headers.get("Content-Type")?.includes("text/html"));

async function servePrisonAsset(request, env, path) {
    let response = await forward(request, env.PRISON_PAGES_ORIGIN, path);
    for (const origin of prisonAssetOrigins(env)) {
        if (isPrisonAssetHit(response)) return response;
        response = await forward(request, origin, path);
    }
    return response;
}

function servePrisonRelease(request, env, url) {
    if (!env.PRISON_PAGES_ORIGIN) return null;
    const path = url.pathname;
    if (!["GET", "HEAD"].includes(request.method)) return null;
    if (/^\/__prison-release\/(?:_next|images|fonts)\//.test(path)) {
        return servePrisonAsset(request, env, path.slice("/__prison-release".length));
    }
    const pagePath = path.replace(/\/index\.(?:html|txt)$/, "/").replace(/\/?$/, "/");
    if (prisonPages.has(pagePath) && !generalPublicPages(env).has(pagePath)) {
        if (pagePath === "/prison-education/payment/success/" &&
            !url.searchParams.get("paymentId")?.startsWith("prison-") &&
            !url.searchParams.get("code")) {
            // A visit without a payment number (crawler, bookmark) is refused and kept out of search.
            return new Response("수용자교육 결제번호를 확인해 주세요.", {
                status: 400,
                headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
            });
        }
        if (path === pagePath.slice(0, -1)) {
            const location = new URL(url);
            location.pathname = pagePath;
            return Response.redirect(location, 308);
        }
        // Single pages may move to their own pinned prison build. Checkout and payment success move together
        // (PRISON_PAYMENT_PAGES_ORIGIN), so one build both records the checkout and reports the purchase.
        const pageOrigin = pagePath === "/admin/prison-education/" && env.PRISON_ADMIN_PAGES_ORIGIN
            ? env.PRISON_ADMIN_PAGES_ORIGIN
            : pagePath === "/prison-education/" && env.PRISON_PUBLIC_PAGES_ORIGIN
                ? env.PRISON_PUBLIC_PAGES_ORIGIN
                : (pagePath === "/prison-education/checkout/" || pagePath === "/prison-education/payment/success/") && env.PRISON_PAYMENT_PAGES_ORIGIN
                    ? env.PRISON_PAYMENT_PAGES_ORIGIN : env.PRISON_PAGES_ORIGIN;
        return forward(request, pageOrigin, path).then((response) => {
            const headers = new Headers(response.headers);
            headers.set("Cache-Control", "no-store");
            headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
            headers.set("X-Content-Type-Options", "nosniff");
            headers.set("X-Frame-Options", "DENY");
            headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
            headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
            headers.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
            headers.set("X-ResetEdu-Prison-Release", "scoped");
            if (!env.PREVIEW_ORIGIN && pagePath === "/prison-education/") {
                headers.delete("X-Robots-Tag");
            } else if (pagePath === "/admin/prison-education/") {
                headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
            }
            return new Response(response.body, { status: response.status, headers });
        });
    }
    return null;
}

async function serveCourseGuideRelease(request, env, url) {
    if (!["GET", "HEAD"].includes(request.method)) return null;
    const path = url.pathname;
    const image = courseGuideImages.get(path);
    if (image) {
        return new Response(request.method === "HEAD" ? null : image, {
            headers: {
                "Content-Type": "image/jpeg",
                "Content-Length": String(image.byteLength),
                "Cache-Control": "no-store",
            },
        });
    }
    if (!env.COURSE_GUIDE_PAGES_ORIGIN) return null;
    const assetPrefix = "/__course-guide-release";
    if (path.startsWith(assetPrefix + "/_next/")) {
        return forward(request, env.COURSE_GUIDE_PAGES_ORIGIN, path.slice(assetPrefix.length));
    }
    const pagePath = path.replace(/\/index\.(?:html|txt)$/, "/").replace(/\/?$/, "/");
    if (!courseGuidePages.has(pagePath)) return null;
    if (path === pagePath.slice(0, -1)) {
        const location = new URL(url);
        location.pathname = pagePath;
        return Response.redirect(location, 308);
    }
    const response = await forward(request, env.COURSE_GUIDE_PAGES_ORIGIN, path);
    if (!response.ok) return null;
    const headers = new Headers(response.headers);
    headers.set("X-ResetEdu-Course-Guide", "scoped");
    headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    if (!env.PREVIEW_ORIGIN) headers.delete("X-Robots-Tag");
    return new Response(response.body, { status: response.status, headers });
}

export default {
    async fetch(request, env) {
        const hostRedirect = canonicalHostRedirect(request);
        if (hostRedirect) return hostRedirect;
        if (new URL(request.url).hostname.toLowerCase() === "www.resetedu.kr") return fetch(request);
        const url = new URL(request.url);
        if (url.pathname === naverSiteVerificationPath && ["GET", "HEAD"].includes(request.method)) {
            return new Response(request.method === "HEAD" ? null : naverSiteVerification, {
                headers: {
                    "Content-Type": "text/html; charset=utf-8",
                    "Cache-Control": "no-cache",
                    "X-Content-Type-Options": "nosniff",
                    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
                },
            });
        }
        const cutover = generalReleaseRoute(request, env, prisonPages);
        if (cutover?.redirect) {
            return new Response(null, { status: 307, headers: { Location: cutover.redirect, "Cache-Control": "no-store" } });
        }
        if (cutover?.asset) {
            if (!cutover.origin) return new Response(null, { status: 404 });
            return validateStaticAsset(await forward(request, cutover.origin, cutover.asset), cutover.asset);
        }
        if (cutover && !cutover.origin) return new Response(null, { status: 503 });
        if (cutover?.general) {
            env = { ...env, COURSE_GUIDE_PAGES_ORIGIN: cutover.origin };
        }
        if (cutover?.admin) {
            const upstream = await forward(request, cutover.origin, url.pathname);
            if (!upstream.ok || request.method !== "GET" || !upstream.headers.get("Content-Type")?.includes("text/html")) return upstream;
            const rewriter = new HTMLRewriter().on("body", {
                element(element) { element.append(prisonAdminMenu, { html: true }); },
            });
            const headers = new Headers(upstream.headers);
            headers.set("Cache-Control", "no-store");
            return rewriteHtml(new Response(upstream.body, { status: upstream.status, headers }), rewriter);
        }
        if (cutover?.origin && url.pathname === "/naver-tracking/") {
            return forward(request, cutover.origin, url.pathname);
        }
        if (url.pathname === "/naver-tracking/") return fetch(request);
        // These routes must load the document for their own build before fetching chunks.
        const flightPath = url.pathname.replace(/(?:\/index)?\.txt$/, "/");
        if (!cutover?.general && request.method === "GET" && request.headers.get("RSC") === "1" &&
            flightPath !== url.pathname && (flightPath === "/courses/" || prisonPages.has(flightPath))) {
            url.pathname = flightPath;
            url.searchParams.delete("_rsc");
            return new Response(null, { status: 307, headers: { Location: url.href, "Cache-Control": "no-store" } });
        }
        const courseGuideResponse = await serveCourseGuideRelease(request, env, url);
        const isHome = request.method === "GET" && url.pathname === "/";
        const isCourseList = request.method === "GET" && url.pathname === "/courses/";
        const adminPath = /^\/admin(?:\/|$)/.test(url.pathname);
        const needsAccountBar = request.method === "GET" && !adminPath;
        function rewriteAccountBar(response) {
            response = withoutPreviewNoindex(response, cutover?.general, env.PREVIEW_ORIGIN);
            if (!needsAccountBar || !response.ok || !response.headers.get("Content-Type")?.includes("text/html")) return response;
            const rewriter = publicAccountBar(new HTMLRewriter());
            return rewriteHtml(response, url.pathname === "/prison-education/" ? addShareImage(rewriter) : rewriter);
        }
        if (courseGuideResponse && !isHome) return rewriteAccountBar(courseGuideResponse);
        const prisonResponse = servePrisonRelease(request, env, url);
        if (prisonResponse) return Promise.resolve(prisonResponse).then(rewriteAccountBar);
        const isAdmin = request.method === "GET" && adminPath && request.headers.get("Accept")?.includes("text/html");
        if (isAdmin && !env.PREVIEW_ORIGIN) {
            const upstream = await fetch(request);
            if (!upstream.ok || !upstream.headers.get("Content-Type")?.includes("text/html")) return upstream;
            const response = new HTMLRewriter()
                .on("body", { element(element) { element.append(prisonAdminMenu, { html: true }); } })
                .transform(upstream);
            const headers = new Headers(response.headers);
            headers.set("Cache-Control", "no-store");
            headers.delete("ETag");
            headers.delete("Content-Length");
            return new Response(response.body, { status: response.status, headers });
        }
        if (!env.PREVIEW_ORIGIN && !isHome && !isCourseList) {
            const generalResponse = env.COURSE_GUIDE_PAGES_ORIGIN
                ? await forward(request, env.COURSE_GUIDE_PAGES_ORIGIN, url.pathname)
                : await fetch(request);
            return rewriteAccountBar(generalResponse);
        }
        if (env.PREVIEW_ORIGIN) {
            const previewOrigin = new URL(env.PREVIEW_ORIGIN);
            url.host = previewOrigin.host;
        }
        const upstream = withoutPreviewNoindex(courseGuideResponse || (env.COURSE_GUIDE_PAGES_ORIGIN
            ? await forward(request, env.COURSE_GUIDE_PAGES_ORIGIN, url.pathname)
            : await fetch(new Request(url, request))), cutover?.general, env.PREVIEW_ORIGIN);
        if (!isHome && !isCourseList) return rewriteAccountBar(upstream);
        if (!upstream.ok || !upstream.headers.get("Content-Type")?.includes("text/html")) return upstream;
        const rewriter = publicAccountBar(new HTMLRewriter());
        if (isCourseList) {
            const catalogStyles = `
<style id="course-type-icons">${courseIcons}</style>
<style id="course-premium-styles">${coursePremiumCss}</style>`;
            rewriter.on("head", { element(element) { element.append(catalogStyles, { html: true }); } });
        }
        // New general builds render the approved cards in React. Cloning those
        // nodes before hydration races the client and invalidates its tree.
        const pageMarkup = isHome ? (cutover?.general ? "" : markup) : `
${coursePremiumContent}
<script>${installCoursePremium}</script>`;
        if (pageMarkup) {
            rewriter.on("body", { element(element) { element.append(pageMarkup, { html: true }); } });
        }
        const response = rewriter.transform(upstream);
        const headers = new Headers(response.headers);
        headers.set("Cache-Control", "no-store");
        if (isHome) headers.set("X-ResetEdu-Home-Cards", "approved");
        headers.delete("ETag");
        headers.delete("Content-Length");
        return new Response(response.body, { status: response.status, headers });
    },
};
