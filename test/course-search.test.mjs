import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import ts from "typescript";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(join(root, path), "utf8");
const cache = {};
function load(file) {
  if (cache[file]) return cache[file];
  const exports = (cache[file] = {});
  const { outputText } = ts.transpileModule(read(file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const require = (name) => load((name.startsWith("@/") ? name.slice(2) : join(dirname(file), name)) + ".ts");
  vm.runInNewContext(outputText, { exports, require, process, URLSearchParams }, { filename: file });
  return exports;
}
const { searchCourses } = load("lib/course/header-course-search.ts");
const { courseSearchTerms } = load("lib/course/course-search-terms.ts");
const { platformCourseCategories } = load("lib/course/platform-courses.ts");
const slugs = (query) => Array.from(searchCourses(query).results, ({ course }) => course.slug);

test("every word of the table finds its course, and every course is in the table", () => {
  assert.deepEqual(Object.keys(courseSearchTerms).sort(), Array.from(platformCourseCategories, ({ slug }) => slug).sort());
  for (const [slug, words] of Object.entries(courseSearchTerms)) for (const word of words) {
    assert.ok(slugs(word).slice(0, 3).includes(slug), `${word} → ${slug}`);
    assert.ok(slugs([...word].join(" ")).includes(slug), `${word} with spaces`);
  }
});

test("the searches the owner listed give the agreed course", () => {
  const expected = {
    강제추행: "sexual-offense-prevention", 강재추행: "sexual-offense-prevention", 카촬죄: "digital-sexual-crime-prevention",
    통매음: "digital-sexual-crime-prevention", "음주 운전": "dui-prevention", ㅇㅈㅇㅈ: "dui-prevention", "측정거부 초범": "dui-prevention",
    총판: "gambling-venue-prevention", 홀덤펍: "gambling-venue-prevention", 절도: "property-crime-prevention", 점유이탈물횡령: "property-crime-prevention",
    통장대여: "voice-phishing-prevention", 공집방: "obstruction-public-duty-prevention", 학폭: "school-violence-prevention", 모욕죄: "defamation-insult-prevention",
    "강제추행 초범 양형자료": "sexual-offense-prevention", 음주뺑소니: "dui-prevention", "음주·운전": "dui-prevention", 음주우: "dui-prevention", 강제추행죄: "sexual-offense-prevention",
  };
  for (const [query, slug] of Object.entries(expected)) assert.deepEqual(slugs(query), [slug], query);
  assert.deepEqual(slugs("아청법"), ["sexual-offense-prevention", "digital-sexual-crime-prevention", "prostitution-prevention"]);
  assert.equal(searchCourses("아청법").note, "행위에 맞는 교육을 고르세요");
  for (const query of ["토토", "불법토토"]) assert.deepEqual(Array.from(searchCourses(query).results, ({ course, note }) => [course.slug, note].join()), ["gambling-relapse-prevention,이용한 경우", "gambling-venue-prevention,운영, 총판, 환전을 한 경우"]);
});

test("a case without its own course is not given another one", () => {
  for (const query of ["스토킹", "스토킹 초범", "아동학대", "뺑소니", "뺑소니 사고", "업무방해", "업무방해매크로", "없는단어", "살인", "강도", "방화", "무고", "주거침입", "010-7727-8619"]) assert.deepEqual(slugs(query), [], query);
  assert.equal(searchCourses("양형자료").onlyNoise, true);
});

test("the search is not stored, sent or written into an address, and prices come from the catalog", () => {
  for (const file of ["app/components/use-course-search.ts", "app/components/home/home-course-search.tsx", "app/components/header-course-search.tsx", "lib/course/header-course-search.ts"]) {
    assert.doesNotMatch(read(file).replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, ""), /localStorage|sessionStorage|fetch\(|trackEvent|dataLayer|gtag|data-ga-|history\.|<form|\d{2},\d{3}/, file);
  }
});
