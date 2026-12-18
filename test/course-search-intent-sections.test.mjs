import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

// Home icon names, the course-page 재발방지교육·이수증 sections and the /education-certificates/ guide
// (2026-12-15). They must restate only what the site issues: no exam or 시험평가결과서, no QR code,
// no guaranteed outcome, and 이수증 is the 심화이수과정's 인지행동기반 재발방지교육 이수증.

function load(file, dependencies = {}) {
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
  }, { filename: file });
  return exports;
}

const read = (path) => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const detail = load("lib/course/completion-detail-content.ts");
const relapse = load("lib/course/relapse-prevention-content.ts", { "@/lib/course/completion-detail-content": detail });
const guide = load("lib/course/public-course-guide.ts");
const courses = load("lib/course/platform-courses.ts", {
  "@/lib/course/application-products": load("lib/course/application-products.ts", {
    "@/lib/course/family-education": load("lib/course/family-education.ts"),
  }),
  "@/lib/course/daily-reflection-marketing": load("lib/course/daily-reflection-marketing.ts"),
}).platformCourseCategories;

test("every course shows two relapse-prevention chapters of its own completion detail", () => {
  assert.equal(courses.length, 21);
  const seen = new Set();
  for (const course of courses) {
    const chapters = relapse.getRelapsePreventionChapters(course.slug);
    assert.equal(chapters.length, 2, course.slug);
    const raw = detail.completionDetailContent[course.slug];
    for (const index of relapse.relapsePreventionChapterIndexes[course.slug]) {
      // Never the 심화 chapters every course shares (7) 인지행동…, 8) 준법의식…), except the 준법의식 course's own plan.
      assert.doesNotMatch(raw[index].heading, /^(?:7\)|07\.)/, course.slug);
    }
    for (const chapter of chapters) {
      assert.ok(chapter.paragraphs.join("").length > 60, course.slug);
      for (const paragraph of chapter.paragraphs) {
        assert.doesNotMatch(paragraph, /(?:하였|다루었|살펴보았|삼았)음/, course.slug);
        assert.ok(!seen.has(paragraph), `${course.slug} repeats another course's text`);
        seen.add(paragraph);
      }
    }
  }
});

test("detail headings split into the course's own chapters and the shared 심화 chapters", () => {
  for (const course of courses) {
    const { basic, advanced } = relapse.getCompletionDetailHeadings(course.slug);
    assert.ok(basic.length >= 6, course.slug);
    assert.ok(advanced.length >= 1 && advanced.length <= 2, course.slug);
    for (const heading of [...basic, ...advanced]) assert.doesNotMatch(heading, /^(?:제\d+장|\d+\)|\d+\.)/, heading);
  }
});

test("home icons show the case type and the course's own education name", () => {
  for (const course of courses) {
    const { name, kind } = guide.homeCourseIconLabel(course);
    assert.ok(name.length > 1, course.id);
    if (course.id === "legal-compliance-awareness") {
      assert.equal(kind, null);
      assert.equal(name, "준법의식 교육");
    } else {
      assert.ok(["재범방지교육", "재발방지교육"].includes(kind), course.id);
      assert.ok(course.title.endsWith(kind), course.id);
    }
  }
  const page = read("app/page.tsx");
  const mobile = read("app/components/mobile-course-grid.tsx");
  assert.match(page, /title="사건유형별 온라인 재범방지교육"/);
  assert.match(page, /homeCourseIconLabel\(course\)/);
  assert.match(mobile, /사건유형별 온라인 재범방지교육<\/h2>/);
  // The education name is visible link text, not alt text or hidden text.
  assert.match(mobile, /\{" "\}<span className="[^"]*">\{kind\}<\/span>/);
  assert.doesNotMatch(mobile + page, /sr-only[^>]*>\{(?:iconLabel\.)?kind\}/);
});

test("new public copy makes only confirmed claims", () => {
  const files = ["app/components/course-intent-sections.tsx", "app/education-certificates/page.tsx"];
  for (const file of files) {
    // Visible copy only: code comments may name what the page must not claim.
    const source = read(file).split("\n").filter((line) => !/^\s*\/\//.test(line)).join("\n");
    assert.doesNotMatch(source, /QR|국가공인|국가자격|법원 지정|감형|기소유예를 받|보장합니다|국내 최대|시험평가 결과|충동조절교육/, file);
    for (const match of source.matchAll(/시험평가결과서[^.<"]*/g)) assert.match(match[0], /발급하지 않습니다/, file);
    assert.match(source, /수강명령·이수명령/, `${file} says it does not replace court-ordered education`);
  }
});

test("certificate guide page is indexable, linked and in the sitemap", () => {
  const page = read("app/education-certificates/page.tsx");
  assert.equal((page.match(/<h1\b/g) || []).length, 1);
  assert.match(page, /path = "\/education-certificates\/"/);
  assert.doesNotMatch(page, /noindex|index: false/);
  const title = page.match(/const title = "([^"]+)"/)[1];
  const description = page.match(/const description = "([^"]+)"/)[1];
  assert.ok(title.length <= 40, title);
  assert.ok(description.length <= 80, description);
  assert.match(read("app/sitemap.ts"), /"\/education-certificates\/"/);
  assert.match(read("app/components/legal-footer.tsx"), /\["수료증·이수증 발급 안내", "\/education-certificates\/"\]/);
  assert.ok(!fs.existsSync(new URL("../app/components/home-search-intent-guide.tsx", import.meta.url)), "home link list removed (user request 2026-12-15)");
  assert.match(read("app/components/course-intent-sections.tsx"), /href="\/education-certificates\/"/);
  assert.match(page, /id="completion-proof"/);
  // Uses the real document names from app/certificate/page.tsx.
  const certificate = read("app/certificate/page.tsx");
  for (const name of ["인지행동기반 재발방지교육 이수증", "교육이수 상세내역서"]) {
    assert.ok(certificate.includes(name), name);
    assert.ok(page.includes(name), name);
  }
});

test("course page places the proof section without moving the purchase area or the certificate guide", () => {
  const detailPage = read("app/components/course-detail-redesign.tsx");
  const certificateAt = detailPage.indexOf("<CourseCertificateGuide course");
  const proofAt = detailPage.indexOf("<CourseCompletionProofSection");
  assert.doesNotMatch(detailPage, /CourseRelapsePreventionSection/, "relapse section removed (user request 2026-12-15)");
  assert.ok(certificateAt > 0 && proofAt > certificateAt);
  assert.match(detailPage, /id="course-products"\s+className="order-first/);
});

test("home course grid intro: new lead, description and three service points on PC and mobile", () => {
  const page = read("app/page.tsx");
  const mobile = read("app/components/mobile-course-grid.tsx");
  const intro = read("app/components/home-course-intro.tsx");
  assert.match(page, /<HomeCourseIntro courseCount=\{listedCourses\.length\} variant="desktop" \/>/);
  assert.match(mobile, /<HomeCourseIntro courseCount=\{ordered\.length\} variant="mobile" \/>/);
  assert.doesNotMatch(page, /체계적인 전문 재범방지교육 강의를 갖추고 있습니다/);
  assert.match(intro, /반성과 재범방지 의지, 구체적인 실천으로 보여주세요\./);
  assert.match(intro, /경찰조사부터 검찰처분, 재판까지\. \$\{courseCount\}개 사건유형별 전문 재범방지교육과 교육수료증, 재발방지계획서, 심리상담 등 체계적인 양형자료 준비를 함께합니다\./);
  for (const point of ["24시간 온라인 수강", "교육 수료조건 충족 시 수료증 즉시 발급", "경찰·검찰·법원 제출용 자료 준비"]) assert.ok(intro.includes(`"${point}"`), point);
  assert.match(intro, /심리상담과 제공자료는 신청한 교육과정에 따라 다릅니다\./);
  // No promised outcome or legal obligation, no hidden text.
  const visible = intro.split("\n").filter((line) => !/^\s*\/\//.test(line)).join("\n");
  assert.doesNotMatch(visible, /감형|선처|기소유예|집행유예|의무|보장|sr-only|className="[^"]*\bhidden\b/);
});

