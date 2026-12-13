import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { canonicalHostRedirect } from "../releases/home-cards/canonical-host.mjs";

test("www page views move permanently to the apex host with path and query intact", () => {
    const url = "https://www.resetedu.kr/courses/dui-prevention/?gclid=abc&utm_source=google&n_media=27758&n_query=%EC%9D%8C%EC%A3%BC#top";
    for (const method of ["GET", "HEAD"]) {
        const response = canonicalHostRedirect(new Request(url, { method }));
        assert.equal(response.status, 301);
        assert.equal(response.headers.get("Location"),
            "https://resetedu.kr/courses/dui-prevention/?gclid=abc&utm_source=google&n_media=27758&n_query=%EC%9D%8C%EC%A3%BC");
    }
    assert.equal(canonicalHostRedirect(new Request("https://WWW.resetedu.kr/")).headers.get("Location"), "https://resetedu.kr/");
    assert.equal(canonicalHostRedirect(new Request("http://www.resetedu.kr/payment/success/?paymentId=p1&code=")).headers.get("Location"),
        "https://resetedu.kr/payment/success/?paymentId=p1&code=");
});

test("plain-http apex page views move permanently to https with path and query intact", () => {
    for (const method of ["GET", "HEAD"]) {
        const response = canonicalHostRedirect(new Request("http://resetedu.kr/courses/dui-prevention/?n_media=27758&n_query=x", { method }));
        assert.equal(response.status, 301);
        assert.equal(response.headers.get("Location"), "https://resetedu.kr/courses/dui-prevention/?n_media=27758&n_query=x");
    }
    for (const method of ["POST", "PUT", "OPTIONS"]) {
        assert.equal(canonicalHostRedirect(new Request("http://resetedu.kr/api/x", { method })), null);
    }
});

test("a path that looks like a host never moves the redirect off resetedu.kr", () => {
    for (const url of ["http://resetedu.kr//evil.example/x?a=1", "https://www.resetedu.kr//evil.example/", "http://resetedu.kr/%2F%2Fevil.example/"]) {
        const location = new URL(canonicalHostRedirect(new Request(url)).headers.get("Location"));
        assert.equal(location.origin, "https://resetedu.kr");
    }
});

test("the apex host and non-idempotent requests are never redirected", () => {
    assert.equal(canonicalHostRedirect(new Request("https://resetedu.kr/?gclid=x")), null);
    assert.equal(canonicalHostRedirect(new Request("https://zzang1.pages.dev/")), null);
    for (const method of ["POST", "PUT", "PATCH", "DELETE", "OPTIONS"]) {
        assert.equal(canonicalHostRedirect(new Request("https://www.resetedu.kr/api/payments/confirm", { method })), null);
    }
});

test("the router handles www before any release routing and binds the www route", () => {
    const worker = readFileSync(new URL("../releases/home-cards/worker.js", import.meta.url), "utf8");
    const fetchStart = worker.indexOf("async fetch(request, env)");
    assert.ok(fetchStart > 0);
    assert.ok(worker.indexOf("canonicalHostRedirect(request)", fetchStart) < worker.indexOf("generalReleaseRoute(", fetchStart));
    const config = readFileSync(new URL("../releases/home-cards/wrangler.toml", import.meta.url), "utf8");
    assert.match(config, /pattern = "www\.resetedu\.kr\/\*"/);
    assert.match(config, /pattern = "resetedu\.kr\/\*"/);
});

test("mobile how-to step 2 keeps #courses and scrolls to the visible mobile course grid", () => {
    const intro = readFileSync(new URL("../app/components/home-premium-intro.tsx", import.meta.url), "utf8");
    assert.match(intro, /href: "#courses", mobileTarget: "#mobile-course-grid"/);
    assert.match(intro, /getClientRects\(\)\.length > 0\) return;/);
    assert.match(intro, /header\.global-site-header/);
    const grid = readFileSync(new URL("../app/components/mobile-course-grid.tsx", import.meta.url), "utf8");
    assert.match(grid, /id="mobile-course-grid"/);
});
