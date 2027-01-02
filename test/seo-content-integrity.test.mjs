import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

// SEO content rules from docs/seo/SEO_GUIDE.md: unique titles and descriptions,
// valid column links and sources, and no claims about features the site does not have.
const read = (file) => fs.readFileSync(new URL("../" + file, import.meta.url), "utf8");
function load(file, dependencies = {}, globals = {}) {
  const { outputText } = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const exports = {};
  vm.runInNewContext(outputText, { exports, require: (name) => dependencies[name], ...globals }, { filename: file });
  return exports;
}

const courses = load("lib/course/platform-courses.ts", {
  "@/lib/course/application-products": load("lib/course/application-products.ts", { "@/lib/course/family-education": load("lib/course/family-education.ts") }),
  "@/lib/course/daily-reflection-marketing": load("lib/course/daily-reflection-marketing.ts"),
});
const { courseSeo, getCourseSeo } = load("lib/seo/course-seo.ts");
const catalog = load("lib/columns/catalog.ts", {
  "./initial": load("lib/columns/initial.ts"),
  "./dui-relapse-prevention-plan": load("lib/columns/dui-relapse-prevention-plan.ts"),
  "./library": load("lib/columns/library.ts"),
  react: { cache: (fn) => fn },
}, { process: { env: {} }, Intl, Date });

// Things the site does not offer. Public copy must not claim them.
const unsupportedClaims = [/시험\s*평가/, /시험평가결과서/, /충동조절\s*교육/, /종합평가서/, /국내\s*최대/, /국가\s*공인\s*심리상담사/, /국가자격\s*심리상담사/, /(감형|무죄|기소유예|집행유예)\s*(을|를)?\s*보장(합니다|해 드|해드|됩니다|\s|$)/];
const publicSourceFiles = [
  "app/page.tsx", "app/layout.tsx", "app/about/page.tsx", "app/courses/page.tsx", "app/courses/[slug]/page.tsx",
  "app/components/course-premium-content.tsx", "app/components/course-detail-redesign.tsx", "app/components/home/home-picker.tsx", "app/components/home/home-court-cases.tsx",
  "app/components/prison-education-redesign.tsx", "lib/seo/course-seo.ts", "lib/columns/initial.ts",
  "lib/columns/dui-relapse-prevention-plan.ts", "lib/columns/library.ts", "lib/course/platform-courses.ts",
];

test("every public course has its own search title and description", () => {
  const entries = courses.platformCourseCategories.map((course) => getCourseSeo(course));
  assert.equal(courses.platformCourseCategories.length, Object.keys(courseSeo).length, "one entry per course");
  for (const course of courses.platformCourseCategories) assert.ok(courseSeo[course.slug], course.slug);
  for (const slug of Object.keys(courseSeo)) assert.ok(courses.platformCourseCategories.some((course) => course.slug === slug), "unknown slug " + slug);
  assert.equal(new Set(entries.map((entry) => entry.title)).size, entries.length, "duplicate title");
  assert.equal(new Set(entries.map((entry) => entry.description)).size, entries.length, "duplicate description");
  for (const { title, description } of entries) {
    assert.ok(title.length <= 60, "title too long: " + title);
    assert.ok(description.length >= 60 && description.length <= 160, "description length: " + description);
    assert.match(title, /리셋 재범방지교육센터$/);
  }
});

test("published columns have unique SEO fields, real covers, valid course links and checked https sources", async () => {
  const columns = await catalog.getColumns();
  const courseSlugs = new Set(courses.platformCourseCategories.map((course) => course.slug));
  const columnSlugs = new Set(columns.map((column) => column.slug));
  assert.ok(columns.length >= 7);
  assert.equal(columnSlugs.size, columns.length);
  assert.equal(new Set(columns.map((column) => column.seoTitle)).size, columns.length, "duplicate seoTitle");
  assert.equal(new Set(columns.map((column) => column.description)).size, columns.length, "duplicate description");
  for (const column of columns) {
    assert.match(column.slug, /^[a-z0-9-]+$/);
    assert.ok(fs.existsSync(new URL("../public" + column.cover, import.meta.url)), column.cover);
    assert.ok(column.coverAlt?.length > 5, column.slug + " coverAlt");
    assert.ok(column.updatedAt >= column.publishedAt, column.slug + " updatedAt");
    for (const link of column.relatedCourses || []) assert.ok(courseSlugs.has(link.slug), column.slug + " -> " + link.slug);
    for (const slug of column.relatedColumns || []) assert.ok(columnSlugs.has(slug), column.slug + " -> column " + slug);
    for (const reference of column.references || []) assert.match(reference.url, /^https:\/\//);
    for (const [, href] of column.body.matchAll(/\[\[button:(\/[\w/-]+)\|/g)) {
      const course = href.match(/^\/courses\/([\w-]+)\/$/)?.[1];
      if (course) assert.ok(courseSlugs.has(course), column.slug + " button " + href);
    }
  }
  for (const column of columns.filter((entry) => entry.relatedCourses?.length)) {
    assert.match(column.body, /특정한 수사·재판 결과나 처벌 감경을 보장하지 않습니다/, column.slug + " disclaimer");
  }
});

test("course pages link back to columns that name them", async () => {
  const linked = await catalog.getColumnsForCourse("gambling-relapse-prevention");
  assert.equal(linked[0].slug, "gambling-cognitive-distortions-relapse-prevention", "topical column comes first");
  // A course-specific column beats newer general guides that also mention the course.
  assert.equal((await catalog.getColumnsForCourse("dui-prevention"))[0].slug, "dui-relapse-prevention-plan");
  assert.equal((await catalog.getColumnsForCourse("drug-addiction-relapse-prevention"))[0].slug, "drug-relapse-prevention-plan");
  // Courses without a topical column get the general guides, not the latest columns.
  const fallback = (await catalog.getColumnsForCourse("fraud-prevention")).map((column) => column.slug);
  assert.equal(fallback.join(","), catalog.generalGuideColumnSlugs.join(","));
  const published = await catalog.getColumns();
  for (const slug of catalog.generalGuideColumnSlugs) assert.ok(published.some((column) => column.slug === slug), slug + " is published");
});

test("public copy does not claim features the site does not have", () => {
  for (const file of publicSourceFiles) {
    const source = read(file);
    for (const pattern of unsupportedClaims) assert.doesNotMatch(source, pattern, file + " " + pattern);
  }
});

test("site icons, logo and structured data are wired", () => {
  for (const file of ["app/icon.png", "app/apple-icon.png", "public/favicon.ico", "public/images/brand/logo-512.png"]) {
    assert.ok(fs.statSync(new URL("../" + file, import.meta.url)).size > 0, file);
  }
  const home = read("app/page.tsx");
  assert.match(home, /"@type": "WebSite"/);
  assert.match(home, /logo: "https:\/\/resetedu\.kr\/images\/brand\/logo-512\.png"/);
  assert.match(home, /sameAs: \["https:\/\/blog\.naver\.com\/resetedu-"\]/);
  assert.match(read("app/layout.tsx"), /naver-site-verification/);
  const coursePage = read("app/courses/[slug]/page.tsx");
  assert.match(coursePage, /"@type": "Course"/);
  assert.match(coursePage, /"@type": "BreadcrumbList"/);
  assert.match(coursePage, /getCourseSeo\(course\)/);
});

test("follow-up SEO: expertise line, prison intent, legal-page descriptions, single visible courses h1, full-text RSS", () => {
  const about = read("app/about/page.tsx");
  assert.match(about, /심리상담사 1급이 운영하는 재범방지교육 전문기관/);
  assert.match(about, /자체 개발한 전문교재/);
  assert.doesNotMatch(about, /기관종합평가서|시험평가/);

  const prison = read("app/prison-education/page.tsx");
  for (const phrase of ["수용자 재범방지교육", "교도소", "구치소", "서면", "양형자료", "대리신청"]) assert.ok(prison.includes(phrase), phrase);
  assert.match(prison, /"@type": "Course"/);
  assert.match(prison, /canonical: "\/prison-education\/"/);

  for (const file of ["app/terms/page.tsx", "app/privacy-policy/page.tsx", "app/refund-policy/page.tsx", "app/reviews/page.tsx", "app/verify-document/page.tsx"]) {
    const description = read(file).match(/description: "([^"]+)"/)[1];
    assert.ok(description.length >= 60 && description.length <= 160, `${file} description ${description.length}`);
  }

  assert.equal(read("app/courses/page.tsx").match(/pageTitle="/g).length, 1, "the picker heading is the only h1");
  assert.doesNotMatch(read("app/courses/page.tsx"), /<h1/);

  const rss = read("app/rss.xml/route.ts");
  assert.match(rss, /<h\$\{heading\[1\]\.length\}>/);
  assert.match(rss, /<lastBuildDate>/);
});

test("column document-sample figures point to committed sample images", () => {
  const figures = read("app/components/columns/column-figures.tsx");
  const library = read("lib/columns/library.ts");
  const used = [...new Set([...library.matchAll(/\[\[figure:(doc-[\w-]+)\]\]/g)].map((match) => match[1]))];
  assert.ok(used.length >= 4);
  for (const name of used) assert.ok(figures.includes(`"${name}": {`), `missing document set ${name}`);
  for (const file of figures.match(/file: "[\w-]+\.webp"/g).map((match) => match.slice(7, -1))) {
    assert.ok(fs.existsSync(new URL("../public/images/columns/documents/" + file, import.meta.url)), file);
  }
  // Samples are labelled as samples on the page.
  assert.match(figures, /견본<\/span>/);
});

test("column tables size columns by column count instead of fixing every column to half width", () => {
  const page = read("app/columns/[slug]/page.tsx");
  assert.match(page, /head\.length === 2 && !labelFirst \? "w-1\/2"/);
  assert.match(page, /min-w-\[640px\] md:min-w-0/);
  assert.doesNotMatch(page, /className="w-1\/2 border-b-2/);
  assert.match(page, /break-keep border-b border-slate-200/);
});
