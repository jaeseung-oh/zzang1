import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { readabilityBodyClasses, readabilityBodyClassScript } from "../lib/readability-route.ts";

function runScript(pathname) {
    const classes = new Set();
    const classList = { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) };
    vm.runInNewContext(readabilityBodyClassScript, { location: { pathname }, document: { body: { classList } } });
    return classes;
}

test("the pre-paint script and the client effect give the same body classes", () => {
    for (const path of ["/", "/courses/", "/courses/dui-prevention/", "/admin", "/admin/courses/", "/certificate/", "/resources/x", "/prevention-documents", "/login/", "/administrator/"]) {
        const expected = new Set(Object.entries(readabilityBodyClasses(path)).filter(([, on]) => on).map(([name]) => name));
        assert.deepEqual(runScript(path), expected, path);
    }
});

test("layout applies the classes before paint and the effect keeps client navigation", () => {
    const layout = readFileSync(new URL("../app/layout.tsx", import.meta.url), "utf8");
    assert.ok(layout.indexOf("readabilityBodyClassScript }} />") > layout.indexOf("<body>"));
    assert.ok(layout.indexOf("readabilityBodyClassScript }} />") < layout.indexOf("<GlobalSiteHeader />"));
    assert.match(readFileSync(new URL("../app/components/readability-route-class.tsx", import.meta.url), "utf8"), /readabilityBodyClasses\(pathname\)/);
});
