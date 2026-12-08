import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(file, dependencies = {}, globals = {}) {
  const source = fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  vm.runInNewContext(outputText, {
    exports,
    require(name) {
      assert.ok(Object.hasOwn(dependencies, name), name);
      return dependencies[name];
    },
    ...globals,
  }, { filename: file });
  return exports;
}

const seo = load("lib/seo/public-pages.ts");
const courses = load("lib/course/platform-courses.ts", {
  "@/lib/course/application-products": load("lib/course/application-products.ts", {
    "@/lib/course/family-education": load("lib/course/family-education.ts"),
  }),
  "@/lib/course/daily-reflection-marketing": load("lib/course/daily-reflection-marketing.ts"),
});
const initial = load("lib/columns/initial.ts");
const fixture = { ...initial.initialColumn, slug: "published-test", title: "교육 & <반성>", body: "전체 본문\n\n<script>unsafe</script>" };
const catalog = load("lib/columns/catalog.ts", {
  "./initial": initial, "./dui-relapse-prevention-plan": load("lib/columns/dui-relapse-prevention-plan.ts"), "./library": load("lib/columns/library.ts"), react: { cache: (fn) => fn },
}, {
  process: { env: { COLUMN_BUILD_API_URL: "https://example.invalid" } },
  AbortSignal,
  fetch: async () => Response.json({ columns: [
    fixture,
    { ...fixture, slug: "draft-test", status: "draft" },
    { ...fixture, slug: "private-test", status: "private" },
    { ...fixture, slug: "scheduled-test", publishedAt: "9999-01-01" },
  ] }),
});
const dependencies = {
  "@/lib/columns/catalog": catalog,
  "@/lib/course/platform-courses": courses,
  "@/lib/seo/public-pages": seo,
};

test("sitemap lists all catalog courses and indexable public routes exactly once", async () => {
  const sitemap = load("app/sitemap.ts", dependencies);
  const urls = (await sitemap.default()).map(({ url }) => url);
  assert.equal(urls.length, new Set(urls).size);
  assert.ok(courses.platformCourseCategories.length > 5);
  for (const { slug } of courses.platformCourseCategories) {
    assert.ok(urls.includes(seo.siteOrigin + "/courses/" + slug + "/"), slug);
  }
  for (const path of ["/", "/courses/", "/columns/", "/family-education/", "/prison-education/"]) {
    assert.ok(urls.includes(seo.siteOrigin + path), path);
  }
  assert.ok(urls.includes(seo.siteOrigin + "/columns/published-test/"));
  assert.ok(urls.every((url) => !/draft-test|private-test|scheduled-test|\/admin\/|\/checkout\//.test(url)));
});

test("RSS emits published full content with a canonical GUID and safe XML and HTML", async () => {
  const rss = load("app/rss.xml/route.ts", dependencies, { Response });
  const response = await rss.GET();
  assert.match(response.headers.get("content-type"), /^application\/rss\+xml/);
  const xml = await response.text();
  assert.match(xml, /교육 &amp; &lt;반성&gt;/);
  assert.match(xml, /<guid isPermaLink="true">https:\/\/resetedu.kr\/columns\/published-test\/<\/guid>/);
  assert.match(xml, /전체 본문/);
  assert.match(xml, /&amp;lt;script&amp;gt;/);
  assert.doesNotMatch(xml, /draft-test|private-test|scheduled-test|<script>/);
});

test("robots advertises the public canonical sitemap", () => {
  const robots = load("app/robots.ts", dependencies);
  assert.equal(robots.default().sitemap, seo.siteOrigin + "/sitemap.xml");
});
