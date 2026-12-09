import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const name = "navere19d2541b21449aba7bb0c8cbfa1202a.html";
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("Naver HTTPS ownership file is committed with its original content", () => {
    assert.equal(read(`public/${name}`), `naver-site-verification: ${name}`);
});

test("the router answers the ownership path itself, before release routing and account bar injection", () => {
    const worker = read("releases/home-cards/worker.js");
    assert.ok(worker.includes(`import naverSiteVerification from "../../public/${name}";`));
    const fetchStart = worker.indexOf("async fetch(request, env)");
    const route = worker.indexOf("url.pathname === naverSiteVerificationPath", fetchStart);
    assert.ok(route > 0);
    assert.ok(route < worker.indexOf("generalReleaseRoute(", fetchStart));
    const config = read("releases/home-cards/wrangler.toml");
    assert.equal(config.split(`"**/${name}"`).length - 1, 2, "Text rule in production and preview");
});

test("the existing HTTP meta-tag verification stays in the layout", () => {
    assert.match(read("app/layout.tsx"), /"naver-site-verification": "bc88a8e10a9a6ca9a188bcdf4a6d351d34c6bfdb"/);
});
