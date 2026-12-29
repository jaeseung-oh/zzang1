import { casesWithoutCourse, courseSearchNoise, courseSearchNotes, courseSearchTerms } from "./course-search-terms";
import { platformCourseCategories } from "./platform-courses";
import { publicCourseGuide } from "./public-course-guide";

// Course search shared by the home page search box and the search in the full menu.
const index = [
  ...platformCourseCategories.map((course) => ({
    id: course.id,
    slug: course.slug,
    title: course.title,
    shortTitle: course.shortTitle,
    href: `/courses/${course.slug}/`,
    cases: publicCourseGuide[course.id]?.caseTypes ?? [],
    aliases: courseSearchTerms[course.slug] ?? [],
    label: "",
  })),
  {
    id: "prison-education",
    slug: "",
    title: "수용자 재범방지교육",
    shortTitle: "수용자교육",
    href: "/prison-education/",
    cases: ["수용자", "수감자", "구치소", "교도소", "서면교육", "교재교육"],
    aliases: ["수감자교육", "구속"],
    label: "수용자 서면교육",
  },
  {
    id: "family-education",
    slug: "",
    title: "가족참여형 재범방지교육",
    shortTitle: "가족교육",
    href: "/family-education/",
    cases: ["가족교육", "가족참여", "가족참여형"],
    aliases: ["가족"],
    label: "",
  },
];

const INITIALS = "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const VOWELS = "ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ";
const FINALS = ["", ..."ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ"];
// A keyboard may join two initials typed in a row (ㅂㅅ → ㅄ).
const JOINED: Record<string, string> = { ㄳ: "ㄱㅅ", ㄵ: "ㄴㅈ", ㄶ: "ㄴㅎ", ㄺ: "ㄹㄱ", ㄻ: "ㄹㅁ", ㄼ: "ㄹㅂ", ㄽ: "ㄹㅅ", ㄾ: "ㄹㅌ", ㄿ: "ㄹㅍ", ㅀ: "ㄹㅎ", ㅄ: "ㅂㅅ" };

export const normalizeCourseQuery = (text: string) => [...text.normalize("NFC")]
  // NFKC would turn a single letter such as ㅇ into another character, so letters typed alone are kept.
  .map((letter) => /[ㄱ-ㅣ]/.test(letter) ? JOINED[letter] ?? letter : letter.normalize("NFKC")).join("")
  .toLocaleLowerCase("ko").replace(/[^\p{L}\p{N}]/gu, "");

function letters(text: string) {
  return [...text].map((syllable) => {
    const code = syllable.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return syllable;
    const final = FINALS[code % 28];
    return INITIALS[Math.floor(code / 588)] + VOWELS[Math.floor(code / 28) % 21] + (JOINED[final] ?? final);
  });
}
const initialsOf = (text: string) => letters(text).map((syllable) => syllable[0]).join("");

type Term = { label: string; text: string; letters: string[]; initials: string };
const term = (value: string): Term => {
  const text = normalizeCourseQuery(value);
  return { label: value, text, letters: letters(text), initials: initialsOf(text) };
};

const tableOrder = Object.keys(courseSearchTerms);
const searchIndex = index.map((course, position) => ({
  course,
  order: tableOrder.includes(course.slug) ? tableOrder.indexOf(course.slug) : tableOrder.length + position,
  names: [...new Set([course.title.replace(/\s*(?:재범|재발)방지교육$/, ""), course.shortTitle])].map(term),
  terms: course.aliases.map(term),
  cases: course.cases.map(term),
}));
const noise = courseSearchNoise.map(normalizeCourseQuery).sort((a, b) => b.length - a.length);
const withoutCourse = casesWithoutCourse.map(term);
const known = new Set(searchIndex.flatMap(({ names, terms, cases }) => [...names, ...terms, ...cases]).map(({ text }) => text));

// Typing mistakes: the number of single letters (ㅐ for ㅔ) to change, up to `limit`.
function mistakes(a: string, b: string, limit: number) {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

const EXACT = 0, START = 1, PART = 2, WITHIN = 3, TYPO = 4;

/** How well a word matches; undefined when it does not. A half-typed last syllable (음주우 → 음주운전) still matches. */
function matchTerm(query: Term, word: Term) {
  if (/^[ㄱ-ㅎ]+$/.test(query.text)) {
    if (word.initials === query.text) return EXACT;
    if (word.initials.startsWith(query.text)) return START;
    return query.text.length > 1 && !withoutCourse.some((item) => word.text !== item.text && word.text.includes(item.text) && item.initials.includes(query.text)) && word.initials.includes(query.text) ? PART : undefined;
  }
  if (word.text === query.text) return EXACT;
  const typed = query.letters.join("");
  if (word.letters.join("").startsWith(typed)) return START;
  // "뺑소니" must not lead to 음주뺑소니: a case without its own course is never matched inside a word.
  if (withoutCourse.some((item) => item.text.includes(query.text) && word.text.includes(item.text))) return undefined;
  for (let from = 1; from < word.letters.length; from += 1) if (word.letters.slice(from).join("").startsWith(typed)) return PART;
  return undefined;
}

/** The query as typed, and without words such as 초범 or 양형자료 around the case name. */
function readings(value: string) {
  const text = normalizeCourseQuery(value);
  if (!text) return [];
  if (known.has(text)) return [text];
  const words = value.split(/\s+/).map(normalizeCourseQuery).map((word) => noise.reduce((rest, item) => rest.replaceAll(item, ""), word)).filter((word) => word && word !== "죄");
  const core = words.join("");
  return [...new Set([core, core.replace(/죄$/, ""), words.map((word) => word.replace(/죄$/, "")).join("")])].filter(Boolean);
}

export type CourseSearchResult = { course: (typeof index)[number]; keyword: string; note: string };

export function searchCourses(value: string): { results: CourseSearchResult[]; note: string; onlyNoise: boolean } {
  const queries = readings(value).map(term);
  const found: (CourseSearchResult & { score: number; order: number })[] = [];
  const blocked = queries.some(({ text }) => !known.has(text) && withoutCourse.some((item) => text.includes(item.text)));
  const collect = (score: (word: Term) => number | undefined) => {
    for (const { course, order, names, terms, cases } of searchIndex) {
      let best: { score: number; keyword: string; text: string } | undefined;
      // Words of the search table come before the case types of the course guide at the same level.
      for (const [list, later] of [[terms, 0], [names, 0], [cases, 0.5]] as const) for (const word of list) {
        const level = score(word);
        if (level !== undefined && (!best || level + later < best.score)) best = { score: level + later, keyword: word.label, text: word.text };
      }
      if (best) found.push({ course, order, ...best, note: courseSearchNotes[best.text]?.courses?.[course.slug] ?? "" });
    }
  };
  if (queries.length && !blocked) {
    collect((word) => queries.reduce<number | undefined>((best, query) => {
      const level = matchTerm(query, word);
      return level === undefined ? best : Math.min(best ?? level, level);
    }, undefined));
    // A longer sentence around a known word (지하철 강제추행 합의): the longest word first.
    if (!found.length) collect((word) => word.text.length > 1 && queries.some(({ text }) => text.includes(word.text)) ? WITHIN + 0.4 / word.text.length : undefined);
    if (!found.length) collect((word) => queries.some(({ text, letters: typed }) => {
      const limit = text.length > 3 ? 2 : 1;
      return text.length > 2 && mistakes(typed.join(""), word.letters.join(""), limit) <= limit;
    }) ? TYPO : undefined);
  }
  found.sort((a, b) => a.score - b.score || a.order - b.order);
  const exact = found.filter(({ score }) => score < START).map(({ keyword }) => courseSearchNotes[keyword]?.list).find(Boolean);
  return { results: found.map(({ course, keyword, note }) => ({ course, keyword, note })), note: exact ?? "", onlyNoise: Boolean(normalizeCourseQuery(value)) && !queries.length };
}

export const searchHeaderCourses = (value: string) => searchCourses(value).results.map(({ course }) => course);
