import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { generalPublicPages, generalReleaseRoute } from "../releases/home-cards/general-release.mjs";

const prisonPages = new Set(["/prison-education/", "/prison-education/checkout/", "/prison-education/payment/success/", "/admin/prison-education/", "/verify-document/"]);
const env = {
    GENERAL_RELEASE_ID: "r1", GENERAL_PAGES_ORIGIN: "https://new.pages.dev", COURSE_GUIDE_PAGES_ORIGIN: "https://legacy.pages.dev",
    PRISON_PAGES_ORIGIN: "https://4c92e156.zzang1.pages.dev", GENERAL_ADMIN_PAGES: JSON.stringify(["/admin/supabase-ledger/"]),
};
const split = { ...env, PRISON_ADMIN_PAGES_ORIGIN: "https://abcd1234.zzang1.pages.dev", PRISON_ASSET_ORIGINS: JSON.stringify(["https://abcd1234.zzang1.pages.dev"]) };
const route = (path, headers = {}, bindings = env) =>
    generalReleaseRoute(new Request("https://resetedu.kr" + path, { headers }), bindings, prisonPages);

test("a separately pinned prison admin build forces full loads for admin Flight but keeps other routes", () => {
    assert.equal(route("/admin/payments/index.txt", { RSC: "1" }).origin, env.PRISON_PAGES_ORIGIN);
    assert.equal(route("/admin/payments/index.txt?_rsc=1", { RSC: "1" }, split).redirect, "https://resetedu.kr/admin/payments/");
    assert.equal(route("/admin/dashboard/", {}, split).origin, env.PRISON_PAGES_ORIGIN);
    assert.equal(route("/admin/supabase-ledger/", {}, split).origin, env.GENERAL_PAGES_ORIGIN);
    assert.equal(route("/admin/prison-education/", {}, split), null);
    assert.equal(route("/prison-education/checkout/", {}, split), null);
    assert.equal(route("/courses/index.txt", { RSC: "1", "x-deployment-id": "r1" }, split).origin, env.GENERAL_PAGES_ORIGIN);
});

const source = readFileSync(new URL("../releases/home-cards/worker.js", import.meta.url), "utf8");
const start = source.indexOf("function prisonAssetOrigins");
const end = source.indexOf("async function serveCourseGuideRelease", start);
assert.ok(start > 0 && end > start);

async function load(available) {
    const calls = [];
    const context = {
        Response, Headers, URL, prisonPages, JSON, Array, generalPublicPages,
        forward: async (request, origin, path) => {
            calls.push(origin + path);
            const hit = available[origin]?.includes(path);
            if (hit && request.headers.get("If-None-Match")) return new Response(null, { status: 304 });
            return new Response(hit ? "ok" : "<html>", { status: hit ? 200 : 404, headers: { "Content-Type": hit ? "text/javascript" : "text/html" } });
        },
    };
    vm.createContext(context);
    vm.runInContext(source.slice(start, end) + "\nthis.servePrisonRelease = servePrisonRelease;", context);
    const serve = (path, bindings) => context.servePrisonRelease(new Request("https://resetedu.kr" + path), bindings, new URL("https://resetedu.kr" + path));
    serve.raw = (request, bindings, url) => context.servePrisonRelease(request, bindings, url);
    return { serve, calls };
}

test("prison assets come from the pinned original first and fall through to the pinned admin build", async () => {
    const { serve, calls } = await load({
        [split.PRISON_PAGES_ORIGIN]: ["/_next/static/chunks/old.js"],
        [split.PRISON_ADMIN_PAGES_ORIGIN]: ["/_next/static/chunks/new.js"],
    });
    assert.equal((await serve("/__prison-release/_next/static/chunks/old.js", split)).status, 200);
    assert.equal((await serve("/__prison-release/_next/static/chunks/new.js", split)).status, 200);
    assert.equal((await serve("/__prison-release/_next/static/chunks/missing.js", split)).status, 404);
    assert.equal((await serve("/__prison-release/_next/static/chunks/new.js", { ...split, PRISON_ASSET_ORIGINS: "[\"https://evil.example\"]" })).status, 404);
    assert.ok(calls.includes(split.PRISON_PAGES_ORIGIN + "/_next/static/chunks/new.js"));
});

test("only the prison admin document moves to the pinned admin build", async () => {
    const { serve, calls } = await load({
        [split.PRISON_PAGES_ORIGIN]: ["/prison-education/", "/prison-education/checkout/"],
        [split.PRISON_ADMIN_PAGES_ORIGIN]: ["/admin/prison-education/"],
    });
    assert.equal((await serve("/admin/prison-education/", split)).status, 200);
    assert.equal((await serve("/prison-education/checkout/", split)).status, 200);
    assert.equal((await serve("/admin/prison-education/", env)).status, 404);
    assert.deepEqual(calls, [
        split.PRISON_ADMIN_PAGES_ORIGIN + "/admin/prison-education/",
        split.PRISON_PAGES_ORIGIN + "/prison-education/checkout/",
        env.PRISON_PAGES_ORIGIN + "/admin/prison-education/",
    ]);
});

test("the deploy wrapper uploads a prison artifact only to its own preview branch", () => {
    const wrapper = readFileSync(new URL("../scripts/cloudflare-deploy.py", import.meta.url), "utf8");
    assert.match(wrapper, /"prison-" \+ settings\["RESETEDU_PRISON_RELEASE_ID"\]/);
    assert.match(wrapper, /RESETEDU_PRISON_RELEASE_ID=prison_release_id, RESETEDU_RELEASE_ASSET_PREFIX="\/__prison-release"/);
    assert.match(wrapper, /수용자교육 산출물은 일반 Pages 운영 주소로 배포할 수 없습니다/);
    assert.match(wrapper, /record\["preview_deployment"\] = preview_deployment\(/);
});

test("a browser revalidation of a prison asset gets 304 from the build that has it, not another build's 404", async () => {
    const { serve, calls } = await load({
        [split.PRISON_PAGES_ORIGIN]: ["/_next/static/chunks/old.js"],
        [split.PRISON_ADMIN_PAGES_ORIGIN]: ["/_next/static/chunks/new.js"],
    });
    const revalidate = (path) => {
        const url = "https://resetedu.kr" + path;
        return serve.raw(new Request(url, { headers: { "If-None-Match": "\"etag\"" } }), split, new URL(url));
    };
    assert.equal((await revalidate("/__prison-release/_next/static/chunks/old.js")).status, 304);
    assert.equal((await revalidate("/__prison-release/_next/static/chunks/new.js")).status, 304);
    assert.equal(calls.filter((call) => call.endsWith("/old.js")).length, 1, "stops at the first build that answers 304");
});

test("the public prison page stays on the pinned prison route even if configured to move", async () => {
    const { serve, calls } = await load({ "https://prison.pages.dev": ["/prison-education/", "/prison-education/checkout/"] });
    const bindings = { PRISON_PAGES_ORIGIN: "https://prison.pages.dev", GENERAL_RELEASE_ID: "r1", GENERAL_PUBLIC_PAGES: JSON.stringify(["/prison-education/", "/verify-document/"]) };
    for (const path of ["/prison-education/", "/prison-education/checkout/"]) {
        const response = await serve(path, bindings);
        assert.equal(response.headers.get("X-ResetEdu-Prison-Release"), "scoped");
        assert.equal(response.headers.get("X-Frame-Options"), "DENY");
        assert.equal(calls.at(-1), "https://prison.pages.dev" + path);
    }
    assert.equal((await serve("/prison-education/payment/success/", bindings)).status, 400);
});

test("only the public prison page moves to its own pinned prison build; checkout and payment stay", async () => {
    const publicSplit = { ...split, PRISON_PUBLIC_PAGES_ORIGIN: "https://beef5678.zzang1.pages.dev" };
    const { serve, calls } = await load({
        [split.PRISON_PAGES_ORIGIN]: ["/prison-education/", "/prison-education/checkout/"],
        [publicSplit.PRISON_PUBLIC_PAGES_ORIGIN]: ["/prison-education/"],
        [split.PRISON_ADMIN_PAGES_ORIGIN]: ["/admin/prison-education/"],
    });
    const page = await serve("/prison-education/", publicSplit);
    assert.equal(page.status, 200);
    assert.equal(page.headers.get("X-ResetEdu-Prison-Release"), "scoped");
    assert.equal(page.headers.get("X-Robots-Tag"), null);
    assert.equal((await serve("/prison-education/checkout/", publicSplit)).status, 200);
    assert.equal((await serve("/admin/prison-education/", publicSplit)).status, 200);
    assert.equal((await serve("/prison-education/payment/success/", publicSplit)).status, 400);
    assert.deepEqual(calls, [
        publicSplit.PRISON_PUBLIC_PAGES_ORIGIN + "/prison-education/",
        split.PRISON_PAGES_ORIGIN + "/prison-education/checkout/",
        split.PRISON_ADMIN_PAGES_ORIGIN + "/admin/prison-education/",
    ]);
    assert.equal(route("/prison-education/index.txt?_rsc=1", { RSC: "1" }, publicSplit).redirect, "https://resetedu.kr/prison-education/", "prison Flight forces a full document load");
    assert.equal(route("/prison-education/checkout/index.txt?_rsc=1", { RSC: "1" }, publicSplit).redirect, "https://resetedu.kr/prison-education/checkout/", "the apply button never mixes builds");
});

test("prison checkout and payment success move together to the pinned payment build", async () => {
    const paySplit = { ...split, PRISON_PAYMENT_PAGES_ORIGIN: "https://cafe9012.zzang1.pages.dev" };
    const { serve, calls } = await load({
        [paySplit.PRISON_PAYMENT_PAGES_ORIGIN]: ["/prison-education/checkout/", "/prison-education/payment/success/"],
        [split.PRISON_PAGES_ORIGIN]: ["/prison-education/"],
        [split.PRISON_ADMIN_PAGES_ORIGIN]: ["/admin/prison-education/"],
    });
    const checkout = await serve("/prison-education/checkout/", paySplit);
    assert.equal(checkout.status, 200);
    assert.equal(checkout.headers.get("X-ResetEdu-Prison-Release"), "scoped");
    assert.equal((await serve("/prison-education/payment/success/?paymentId=prison-abc", paySplit)).status, 200);
    assert.equal((await serve("/prison-education/payment/success/", paySplit)).status, 400, "a visit without a prison payment number is still refused");
    assert.equal((await serve("/prison-education/", paySplit)).status, 200);
    assert.equal((await serve("/admin/prison-education/", paySplit)).status, 200);
    assert.deepEqual(calls, [
        paySplit.PRISON_PAYMENT_PAGES_ORIGIN + "/prison-education/checkout/",
        paySplit.PRISON_PAYMENT_PAGES_ORIGIN + "/prison-education/payment/success/",
        split.PRISON_PAGES_ORIGIN + "/prison-education/",
        split.PRISON_ADMIN_PAGES_ORIGIN + "/admin/prison-education/",
    ]);
});
