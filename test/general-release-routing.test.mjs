import assert from "node:assert/strict";
import test from "node:test";
import { generalPublicPages, generalReleaseRoute, validateStaticAsset, withoutPreviewNoindex } from "../releases/home-cards/general-release.mjs";

const env = {
    GENERAL_RELEASE_ID: "r1",
    GENERAL_PAGES_ORIGIN: "https://new.pages.dev",
    COURSE_GUIDE_PAGES_ORIGIN: "https://legacy.pages.dev",
    PRISON_PAGES_ORIGIN: "https://prison.pages.dev",
    GENERAL_ASSET_ORIGINS: JSON.stringify({ r1: "https://new.pages.dev", r0: "https://older.pages.dev" }),
};
const prisonPages = new Set(["/prison-education/", "/admin/prison-education/", "/verify-document/"]);
const route = (path, headers, bindings = env) =>
    generalReleaseRoute(new Request("https://resetedu.kr" + path, { headers }), bindings, prisonPages);
const flight = (id) => id ? { RSC: "1", "x-deployment-id": id } : { RSC: "1" };

test("general documents and current Flight share the new fixed original", () => {
    assert.equal(route("/").origin, env.GENERAL_PAGES_ORIGIN);
    assert.equal(route("/courses/index.txt", flight("r1")).origin, env.GENERAL_PAGES_ORIGIN);
    assert.deepEqual(route("/courses/index.txt?_rsc=x&selected=1", flight()), {
        redirect: "https://resetedu.kr/courses/?selected=1",
    });
});

test("legacy and previously namespaced assets retain their origins through rollback", () => {
    assert.equal(route("/_next/static/chunks/old.js").origin, env.COURSE_GUIDE_PAGES_ORIGIN);
    assert.deepEqual(route("/__general-r1/_next/static/chunks/new.js"), {
        asset: "/_next/static/chunks/new.js", origin: env.GENERAL_PAGES_ORIGIN,
    });
    assert.equal(route("/__general-r0/_next/static/css/older.css", {}, { ...env, GENERAL_RELEASE_ID: "" }).origin,
        "https://older.pages.dev");
    assert.equal(route("/__general-unknown/_next/static/chunks/x.js").origin, null);
});

test("admin HTML and nested Flight are pinned together while payment retains the previous release", () => {
    assert.equal(route("/admin/").origin, env.PRISON_PAGES_ORIGIN);
    assert.equal(route("/admin/users/index.txt", flight()).origin, env.PRISON_PAGES_ORIGIN);
    assert.equal(route("/admin/index.txt", flight("r1")).redirect, "https://resetedu.kr/admin/");
    assert.equal(route("/admin/prison-education/"), null);
    assert.equal(route("/payment/success/").origin, env.COURSE_GUIDE_PAGES_ORIGIN);
    assert.equal(route("/payment/success/index.txt", flight("r1")).redirect, "https://resetedu.kr/payment/success/");
    assert.equal(route("/verify-document/").origin, env.COURSE_GUIDE_PAGES_ORIGIN);
});

test("general checkout and payment pages move only with the explicit setting; prison payment never does", () => {
    const pages = new Set([...prisonPages, "/prison-education/checkout/", "/prison-education/payment/success/"]);
    const go = (path, headers, bindings) => generalReleaseRoute(new Request("https://resetedu.kr" + path, { headers }), bindings, pages);
    const moved = { ...env, GENERAL_PAYMENT_PAGES: "general" };
    for (const path of ["/checkout/", "/checkout/order/", "/payment/", "/payment/success/", "/payment/fail/"]) {
        assert.deepEqual(go(path, {}, moved), { origin: env.GENERAL_PAGES_ORIGIN, general: true });
        for (const value of [undefined, "", "true"]) {
            assert.deepEqual(go(path, {}, { ...env, GENERAL_PAYMENT_PAGES: value }), { origin: env.COURSE_GUIDE_PAGES_ORIGIN });
        }
    }
    assert.equal(go("/checkout/index.txt", flight("r1"), moved).origin, env.GENERAL_PAGES_ORIGIN);
    // A tab opened on an older release reloads the document instead of mixing builds.
    assert.equal(go("/checkout/index.txt", flight("r0"), moved).redirect, "https://resetedu.kr/checkout/");
    assert.equal(go("/prison-education/checkout/", {}, moved), null);
    assert.equal(go("/prison-education/payment/success/", {}, moved), null);
    assert.equal(go("/api/payments/confirm", {}, moved).origin, env.COURSE_GUIDE_PAGES_ORIGIN);
});

test("assets reject HTML fallback, redirects and incorrect types", () => {
    const response = (type, status = 200) => new Response(null, { status, headers: { "Content-Type": type } });
    assert.equal(validateStaticAsset(response("text/html"), "/_next/static/x.js").status, 404);
    assert.equal(validateStaticAsset(response("application/javascript", 307), "/_next/static/x.js").status, 404);
    assert.equal(validateStaticAsset(response("application/javascript"), "/_next/static/x.css").status, 404);
    assert.equal(validateStaticAsset(response("text/css"), "/_next/static/x.css").status, 200);
});

test("production general pages drop the preview noindex header, previews and other values keep it", () => {
    const page = (value) => new Response("<html></html>", { status: 200, headers: { "Content-Type": "text/html", ...(value ? { "X-Robots-Tag": value } : {}) } });
    assert.equal(withoutPreviewNoindex(page("noindex"), true, undefined).headers.get("X-Robots-Tag"), null);
    assert.equal(withoutPreviewNoindex(page("noindex"), true, undefined).status, 200);
    assert.equal(withoutPreviewNoindex(page("noindex"), true, "https://zzang1.pages.dev").headers.get("X-Robots-Tag"), "noindex");
    assert.equal(withoutPreviewNoindex(page("noindex"), undefined, undefined).headers.get("X-Robots-Tag"), "noindex");
    assert.equal(withoutPreviewNoindex(page("noindex, nofollow"), true, undefined).headers.get("X-Robots-Tag"), "noindex, nofollow");
});

test("the router applies the noindex strip to the home and course-list branch as well", async () => {
    const fs = await import("node:fs");
    const worker = fs.readFileSync(new URL("../releases/home-cards/worker.js", import.meta.url), "utf8");
    assert.match(worker, /const upstream = withoutPreviewNoindex\(courseGuideResponse/);
    assert.match(worker, /response = withoutPreviewNoindex\(response, cutover\?\.general, env\.PREVIEW_ORIGIN\)/);
});

test("only the verification page can move to the general release; prison pages to the general release; checkout, payment and admin stay pinned", () => {
    const allPrisonPages = new Set(["/prison-education/", "/prison-education/checkout/", "/prison-education/payment/success/", "/admin/prison-education/", "/verify-document/"]);
    const route = (path, headers, bindings) =>
        generalReleaseRoute(new Request("https://resetedu.kr" + path, { headers }), bindings, allPrisonPages);
    const moved = { ...env, GENERAL_PUBLIC_PAGES: JSON.stringify(["/prison-education/", "/verify-document/", "/prison-education/checkout/", "/admin/prison-education/"]) };
    // The prison page stays pinned even when configured: a general build links its apply button to the general checkout.
    assert.equal(route("/prison-education/", {}, moved), null);
    assert.ok(route("/prison-education/index.txt", flight("r1"), moved).redirect);
    assert.deepEqual(route("/verify-document/", {}, moved), { origin: env.GENERAL_PAGES_ORIGIN, general: true });
    assert.equal(route("/verify-document/index.txt", flight("r1"), moved).origin, env.GENERAL_PAGES_ORIGIN);
    // Pages outside the allowed set are ignored even if configured.
    assert.equal(route("/prison-education/checkout/", {}, moved), null);
    assert.equal(route("/prison-education/payment/success/", {}, moved), null);
    assert.ok(route("/prison-education/checkout/index.txt", flight("r1"), moved).redirect);
    assert.equal(route("/admin/prison-education/", {}, moved), null);
    assert.deepEqual(route("/checkout/", {}, moved), { origin: env.COURSE_GUIDE_PAGES_ORIGIN });
    assert.deepEqual([...generalPublicPages(moved)], ["/verify-document/"]);
    // Without the setting nothing moves.
    assert.equal(route("/prison-education/", {}, env), null);
    assert.deepEqual(route("/verify-document/", {}, env), { origin: env.COURSE_GUIDE_PAGES_ORIGIN });
    assert.equal(generalPublicPages({ ...moved, GENERAL_RELEASE_ID: "" }).size, 0);
    assert.equal(generalPublicPages({ ...moved, GENERAL_PUBLIC_PAGES: "not json" }).size, 0);
});
