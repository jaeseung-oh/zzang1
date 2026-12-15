#!/usr/bin/env node
// Builds the keyword → landing page database for the four target keyword types
// (○○재범방지교육, ○○재발방지교육, ○○수료증, ○○이수증) and the Naver copy additions.
//
//   node scripts/seo/build-keyword-intent-db.mjs [path/to/naver-keyword-report.csv]
//
// Outputs (committed):
//   docs/seo/keyword-intent-db-2026-12-15.csv   one row per keyword
//   docs/seo/naver-ad-additions-2026-12-15.md   이수증형·재발방지교육형 copy, negatives, URL changes
//
// Scores: the optional CSV is the operator's own Naver keyword export (columns 키워드, 광고 연관지수,
// 클릭 기대지수, 노출수 (12.2~12.8)). Only its two Naver indices and the presence of impressions are
// copied. Everything else (search volume, Google Quality Score) is written as 미확인: no account data.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const site = "https://resetedu.kr";

// Course slug, catalog title, case label and the search terms each course really covers.
// "명시": the term appears on the course page or its completion detail. "범위": the course's subject
// covers it but the page does not use the word. Terms the site does not teach are not listed.
export const courses = [
  { slug: "dui-prevention", title: "음주운전 재범방지교육", caseType: "음주운전", rank: 1, terms: [["음주운전", "명시"], ["음주", "명시"]] },
  { slug: "sexual-offense-prevention", title: "성범죄 재범방지교육", caseType: "성범죄", rank: 2, terms: [["성범죄", "명시"], ["성폭력", "명시"], ["성추행", "명시"], ["강제추행", "명시"], ["강간", "명시"], ["준강간", "명시"], ["준강제추행", "명시"]] },
  { slug: "digital-sexual-crime-prevention", title: "디지털성범죄 재범방지교육", caseType: "디지털성범죄", rank: 3, terms: [["디지털성범죄", "명시"], ["카메라등이용촬영죄", "명시"], ["카촬죄", "명시"], ["불법촬영", "명시"], ["불법촬영물유포", "명시"], ["딥페이크", "명시"]] },
  { slug: "violence-prevention", title: "폭력범죄 재범방지교육", caseType: "폭력범죄", rank: 4, terms: [["폭력범죄", "명시"], ["폭력", "명시"], ["폭행", "명시"], ["특수폭행", "명시"], ["상해", "명시"], ["협박", "명시"], ["특수상해", "범위"], ["특수협박", "범위"]] },
  { slug: "fraud-prevention", title: "사기 재범방지교육", caseType: "사기", rank: 5, terms: [["사기", "명시"], ["투자사기", "명시"], ["중고거래사기", "명시"], ["보험사기", "명시"], ["차용사기", "명시"]] },
  { slug: "prostitution-prevention", title: "성매매 재범방지교육", caseType: "성매매", rank: 6, terms: [["성매매", "명시"], ["성구매", "명시"]] },
  { slug: "voice-phishing-prevention", title: "보이스피싱 재범방지교육", caseType: "보이스피싱", rank: 7, terms: [["보이스피싱", "명시"]] },
  { slug: "gambling-relapse-prevention", title: "도박중독 재발방지교육", caseType: "도박중독", rank: 8, terms: [["도박", "명시"], ["도박중독", "명시"], ["불법도박", "명시"], ["온라인도박", "명시"], ["스포츠도박", "명시"], ["불법토토", "범위"]] },
  { slug: "drug-addiction-relapse-prevention", title: "마약중독 재범방지교육", caseType: "마약중독", rank: 9, terms: [["마약", "명시"], ["마약중독", "명시"], ["마약류", "명시"]] },
  { slug: "unlicensed-driving-prevention", title: "무면허운전 재범방지교육", caseType: "무면허운전", rank: 10, terms: [["무면허운전", "명시"], ["무면허", "명시"]] },
  { slug: "hangover-driving-prevention", title: "숙취운전 재발방지교육", caseType: "숙취운전", rank: 11, terms: [["숙취운전", "명시"]] },
  { slug: "digital-crime-prevention", title: "디지털범죄 재범방지교육", caseType: "디지털범죄", rank: 12, terms: [["디지털범죄", "명시"], ["해킹", "명시"], ["개인정보침해", "명시"], ["정보통신망침해", "명시"]] },
  { slug: "reckless-retaliatory-driving-prevention", title: "난폭·보복운전 재범방지교육", caseType: "난폭·보복운전", rank: 13, terms: [["보복운전", "명시"], ["난폭운전", "명시"]] },
  { slug: "property-crime-prevention", title: "재산범죄 재범방지교육", caseType: "재산범죄", rank: 14, terms: [["재산범죄", "명시"], ["절도", "명시"], ["횡령", "명시"], ["배임", "명시"], ["재물손괴", "명시"], ["장물", "명시"]] },
  { slug: "domestic-violence-prevention", title: "가정폭력 재발방지교육", caseType: "가정폭력", rank: 15, terms: [["가정폭력", "명시"]] },
  { slug: "defamation-insult-prevention", title: "악플·모욕·명예훼손 재범방지교육", caseType: "악플·모욕·명예훼손", rank: 16, terms: [["명예훼손", "명시"], ["모욕", "명시"], ["악플", "명시"], ["사이버명예훼손", "범위"]] },
  { slug: "obstruction-public-duty-prevention", title: "공무집행방해 재범방지교육", caseType: "공무집행방해", rank: 17, terms: [["공무집행방해", "명시"]] },
  { slug: "school-violence-prevention", title: "학교폭력 재발방지교육", caseType: "학교폭력", rank: 18, terms: [["학교폭력", "명시"], ["학폭", "명시"]] },
  { slug: "gambling-venue-prevention", title: "도박장개설죄 재범방지교육", caseType: "도박장개설죄", rank: 19, terms: [["도박장개설", "명시"], ["도박장개설죄", "명시"]] },
  { slug: "corporate-crime-prevention", title: "횡령,배임,담합 등 기업범죄 재범방지교육", caseType: "기업범죄", rank: 20, terms: [["기업범죄", "명시"], ["업무상횡령", "명시"], ["업무상배임", "명시"], ["담합", "명시"]] },
];

// Keyword types (suffixes) and the search intent each one carries.
export const keywordTypes = [
  { suffix: "재범방지교육", family: "재범방지교육", intent: "사건유형별 교육 탐색·신청", section: "H1·과정 소개·주요 학습내용" },
  { suffix: "재발방지교육", family: "재발방지교육", intent: "반복 원인 점검·재발방지 실천계획", section: "커리큘럼·제공 자료(재발방지계획서 예시)" },
  { suffix: "수료증", family: "수료증", intent: "수료증 발급 조건·시점·진위확인", section: "수료증 발급 안내(#course-certificate)" },
  { suffix: "교육수료증", family: "수료증", intent: "수료증 발급 조건·시점·진위확인", section: "수료증 발급 안내(#course-certificate)" },
  { suffix: "재범방지교육수료증", family: "수료증", intent: "수료증 발급 조건·시점·진위확인", section: "수료증 발급 안내(#course-certificate)" },
  { suffix: "재발방지교육수료증", family: "수료증", intent: "수료증 발급 조건·시점·진위확인", section: "수료증 발급 안내(#course-certificate)" },
  { suffix: "이수증", family: "이수증", intent: "이수 증빙서류 종류·발급 과정", section: "교육 이수증·이수 증빙서류 안내(#course-completion-proof)" },
  { suffix: "교육이수증", family: "이수증", intent: "이수 증빙서류 종류·발급 과정", section: "교육 이수증·이수 증빙서류 안내(#course-completion-proof)" },
  { suffix: "재범방지교육이수증", family: "이수증", intent: "이수 증빙서류 종류·발급 과정", section: "교육 이수증·이수 증빙서류 안내(#course-completion-proof)" },
  { suffix: "재발방지교육이수증", family: "이수증", intent: "이수 증빙서류 종류·발급 과정", section: "교육 이수증·이수 증빙서류 안내(#course-completion-proof)" },
];

const familyOrder = ["재범방지교육", "재발방지교육", "수료증", "이수증"];
const compact = (value) => value.replace(/\s+/g, "");

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { row.push(field); field = ""; }
    else if (char === "\n") { row.push(field.replace(/\r$/, "")); rows.push(row); row = []; field = ""; }
    else field += char;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  const [header, ...body] = rows;
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(header.map((h, i) => [h.replace(/^﻿/, ""), r[i] ?? ""])));
}

function loadAccountScores(file) {
  const scores = new Map();
  if (!file || !fs.existsSync(file)) return scores;
  for (const row of parseCsv(fs.readFileSync(file, "utf8"))) {
    const impressions = Number(row["노출수 (12.2~12.8)"] || 0) + Number(row["노출수 (11.25~12.1)"] || 0);
    scores.set(compact(row["키워드"]), {
      relevance: row["광고 연관지수"] ? String(Number(row["광고 연관지수"])) : "",
      click: row["클릭 기대지수"] ? String(Number(row["클릭 기대지수"])) : "",
      impressions,
      group: row["광고그룹"],
    });
  }
  return scores;
}

// Naver copy limits used by the 2026-12-13 sheet: title 15, description 20–45 characters (spaces count).
const fitTitle = (...options) => options.find((option) => option.length <= 15) ?? null;
const fitDescription = (...options) => options.find((option) => option.length >= 20 && option.length <= 45) ?? null;

function copyFor(course, term, family) {
  const label = term;
  if (family === "재범방지교육") return {
    title: fitTitle(`${label} 재범방지교육`, `${label} 교육`, `${course.caseType} 재범방지교육`),
    description: fitDescription(`${label} 사건 맞춤 온라인 재범방지교육. 원인과 재범 위험요인 점검.`, `${label} 사건 맞춤 온라인 재범방지교육. 위험요인 점검.`, `${course.caseType} 사건 맞춤 온라인 재범방지교육. 위험요인 점검.`),
  };
  if (family === "재발방지교육") return {
    title: fitTitle(`${label} 재발방지교육`, `${course.caseType} 재발방지교육`, "재발방지 실천계획"),
    description: fitDescription(`반복을 부르는 생각과 위험상황 점검, ${label} 재발방지 실천계획 수립.`, `반복을 부르는 생각과 위험상황 점검, 재발방지 실천계획 수립.`),
  };
  if (family === "수료증") return {
    title: fitTitle(`${label} 교육 수료증`, `${label} 수료증`, `${course.caseType} 수료증`),
    description: fitDescription(`모든 강의 수강 후 ${label} 교육 수료증 즉시 발급. 발급번호 진위확인.`, `모든 강의 수강 후 수료증 즉시 발급. 발급번호로 진위확인 가능.`),
  };
  return {
    title: fitTitle(`${label} 교육이수증`, `${label} 이수증`, `${course.caseType} 이수증`, "교육 이수증 발급"),
    description: fitDescription(`심화과정: 인지행동기반 재발방지교육 이수증·교육이수 상세내역서 발급.`),
  };
}

function priority(course, term, family, account) {
  // A judgement, not a measurement: main term of the eight most chosen courses (home order) first.
  if (account?.impressions > 0) return "상";
  const main = term === course.terms[0][0];
  if (main && course.rank <= 8) return "상";
  if (main || (course.rank <= 4 && family !== "이수증")) return "중";
  return "하";
}

function rowFor(course, [term, coverage], type, accountScores) {
  const keyword = term + type.suffix;
  const account = accountScores.get(compact(keyword));
  const url = course.slug ? `${site}/courses/${course.slug}/` : `${site}/education-certificates/`;
  const copy = course.slug ? copyFor(course, term, type.family) : { title: null, description: null };
  const needs = [];
  if (coverage === "범위") needs.push("과정 범위에 포함되나 페이지에 용어가 없음 — 광고 등록은 후순위, 등록 시 상위 사건유형 키워드와 같은 그룹");
  if (type.family === "이수증") needs.push("이수증 섹션 신설(2026-12-15 배포) 후 URL 재수집 요청");
  if (type.family === "재발방지교육") needs.push("재발방지교육 섹션 신설(2026-12-15 배포) 후 재수집 요청");
  if (account && !account.relevance) needs.push("광고 계정에 등록돼 있으나 지수 미제공(노출 부족)");
  if (account?.relevance && Number(account.relevance) < 7) needs.push("연관지수 7 미만 — 연결 URL이 과정 페이지인지 확인");
  return {
    사건유형: course.caseType,
    "세부 범죄명": term,
    키워드: keyword,
    "띄어쓰기 표기": `${term} ${type.suffix.replace(/(교육)(수료증|이수증)$/, "$1 $2")}`,
    "키워드 유형": type.suffix,
    "의도 그룹": type.family,
    "검색 의도": type.intent,
    "기존 연결 URL": account ? "광고 계정 확인 필요(내보내기에 연결 URL 열 없음)" : "미등록 또는 미확인",
    "추천 연결 URL": url,
    "근거 섹션": type.section,
    "실제 교육 제공 여부": coverage === "명시" ? `제공(${course.title})` : `제공 범위(${course.title}, 페이지 용어 없음)`,
    "현재 콘텐츠 충족 여부": coverage === "명시" ? "충족" : "부분",
    "네이버 광고 연관지수": account?.relevance || "미확인",
    "네이버 클릭기대지수": account?.click || "미확인",
    "구글 품질평가점수": "미확인",
    "구글 광고 관련성": "미확인",
    "구글 예상 클릭률": "미확인",
    "구글 방문 페이지 만족도": "미확인",
    "검색량": "미확인",
    "추천 광고 제목": copy.title ?? "",
    "추천 광고 설명": copy.description ?? "",
    "추천 광고그룹": `${compact(course.caseType)}_${type.family === "재범방지교육" ? "재범방지교육" : type.family === "재발방지교육" ? "재발방지교육" : type.family === "수료증" ? "수료증" : "이수증"}`,
    "수정 필요사항": needs.join("; "),
    우선순위: priority(course, term, type.family, account),
    "검증 상태": account?.relevance ? "네이버 지수 확인(사용자 내보내기 11.25~12.8, 변경 전 기준)" : "미확인",
  };
}

// Keywords without a case type go to the general pages.
const generalRows = [
  ["재범방지교육", "재범방지교육", "/", "메인(사건유형별 온라인 재범방지교육)"],
  ["재발방지교육", "재발방지교육", "/", "메인(재범방지교육·재발방지교육과 수료증·이수증 안내)"],
  ["재범방지교육수료증", "수료증", "/education-certificates/", "수료증·이수증 발급 안내(신규)"],
  ["재발방지교육수료증", "수료증", "/education-certificates/", "수료증·이수증 발급 안내(신규)"],
  ["교육수료증", "수료증", "/education-certificates/", "수료증·이수증 발급 안내(신규)"],
  ["재범방지교육이수증", "이수증", "/education-certificates/", "이수증과 교육이수 상세내역서(#completion-proof)"],
  ["재발방지교육이수증", "이수증", "/education-certificates/", "이수증과 교육이수 상세내역서(#completion-proof)"],
  ["교육이수증", "이수증", "/education-certificates/", "이수증과 교육이수 상세내역서(#completion-proof)"],
  ["범죄재발방지교육", "재발방지교육", "/", "메인"],
  ["범죄재범방지교육", "재범방지교육", "/", "메인"],
];

export function build(accountFile) {
  const accountScores = loadAccountScores(accountFile);
  const rows = [];
  const seen = new Set();
  for (const course of courses) {
    for (const term of course.terms) {
      for (const type of keywordTypes) {
        const row = rowFor(course, term, type, accountScores);
        if (seen.has(row.키워드)) continue;
        seen.add(row.키워드);
        rows.push(row);
      }
    }
  }
  // 준법의식 교육 is not a 재범방지교육: only its own name with 수료증·이수증.
  for (const keyword of ["준법의식교육", "준법의식교육수료증", "준법의식교육이수증", "준법교육수료증"]) {
    const family = keyword.endsWith("이수증") ? "이수증" : keyword.endsWith("수료증") ? "수료증" : "재범방지교육";
    const account = accountScores.get(keyword);
    rows.push({
      ...rowFor({ slug: "legal-compliance-awareness", title: "준법의식 교육", caseType: "준법의식", rank: 21, terms: [["준법의식", "명시"]] }, ["준법의식", "명시"], keywordTypes.find((type) => type.family === family), accountScores),
      키워드: keyword,
      "띄어쓰기 표기": keyword.replace(/교육/, " 교육 ").trim(),
      "키워드 유형": keyword.replace(/^준법(의식)?/, ""),
      "추천 광고 제목": family === "수료증" ? "준법의식 교육 수료증" : family === "이수증" ? "준법의식 교육 이수증" : "준법의식 교육",
      "네이버 광고 연관지수": account?.relevance || "미확인",
      "네이버 클릭기대지수": account?.click || "미확인",
    });
    seen.add(keyword);
  }
  for (const [keyword, family, page, section] of generalRows) {
    const account = accountScores.get(keyword);
    const type = keywordTypes.find((item) => item.family === family);
    rows.push({
      사건유형: "공통(사건유형 없음)", "세부 범죄명": "-", 키워드: keyword, "띄어쓰기 표기": keyword.replace(/(교육)(수료증|이수증)$/, "$1 $2"),
      "키워드 유형": keyword.replace(/^(범죄)/, ""), "의도 그룹": family, "검색 의도": type.intent,
      "기존 연결 URL": account ? "광고 계정 확인 필요(내보내기에 연결 URL 열 없음)" : "미등록 또는 미확인",
      "추천 연결 URL": site + page, "근거 섹션": section, "실제 교육 제공 여부": "제공(21개 과정 공통)", "현재 콘텐츠 충족 여부": "충족",
      "네이버 광고 연관지수": account?.relevance || "미확인", "네이버 클릭기대지수": account?.click || "미확인",
      "구글 품질평가점수": "미확인", "구글 광고 관련성": "미확인", "구글 예상 클릭률": "미확인", "구글 방문 페이지 만족도": "미확인", "검색량": "미확인",
      "추천 광고 제목": family === "수료증" ? "재범방지교육 수료증" : family === "이수증" ? "교육 이수증 발급 안내" : family === "재발방지교육" ? "온라인 재발방지교육" : "온라인 재범방지교육",
      "추천 광고 설명": family === "수료증" ? "모든 강의 수강 후 수료증 즉시 발급. 발급번호로 진위확인 가능." : family === "이수증" ? "심화과정: 인지행동기반 재발방지교육 이수증·교육이수 상세내역서 발급." : "21개 사건유형별 온라인 교육. 위험요인 점검과 재발방지계획 수립.",
      "추천 광고그룹": `공통_${family}`, "수정 필요사항": page === "/" ? "" : "메인에 연결돼 있다면 /education-certificates/로 변경 검토(배포 후)",
      우선순위: account?.impressions > 0 ? "상" : "중", "검증 상태": account?.relevance ? "네이버 지수 확인(사용자 내보내기 11.25~12.8, 변경 전 기준)" : "미확인",
    });
    seen.add(keyword);
  }
  // Keywords already in the account that end with a target suffix but are not generated above.
  const extra = [];
  for (const [keyword, account] of accountScores) {
    if (seen.has(keyword)) continue;
    const type = [...keywordTypes].sort((a, b) => b.suffix.length - a.suffix.length).find((item) => keyword.endsWith(item.suffix));
    if (!type) continue;
    extra.push({ keyword, account, type });
  }
  return { rows, extra, accountScores };
}

function toCsv(rows) {
  const header = Object.keys(rows[0]);
  const escape = (value) => /[",\n]/.test(String(value)) ? `"${String(value).replace(/"/g, '""')}"` : String(value);
  return "﻿" + [header.join(","), ...rows.map((row) => header.map((key) => escape(row[key] ?? "")).join(","))].join("\n") + "\n";
}

function summarize(rows) {
  const scored = rows.filter((row) => row["네이버 광고 연관지수"] !== "미확인");
  const byFamily = familyOrder.map((family) => {
    const members = rows.filter((row) => row["의도 그룹"] === family);
    const withScore = members.filter((row) => row["네이버 광고 연관지수"] !== "미확인");
    const avg = (key) => withScore.length ? (withScore.reduce((sum, row) => sum + Number(row[key]), 0) / withScore.length).toFixed(2) : "-";
    return { family, total: members.length, scored: withScore.length, relevance: avg("네이버 광고 연관지수"), click: avg("네이버 클릭기대지수"),
      relevance10: withScore.filter((row) => row["네이버 광고 연관지수"] === "10").length, click10: withScore.filter((row) => row["네이버 클릭기대지수"] === "10").length };
  });
  return { total: rows.length, scored: scored.length, byFamily };
}

// Naver copy additions: the 2026-12-13 sheet has 재범방지교육형 and 수료증형 groups per course.
// This adds an 이수증형 group and an optional 재발방지교육형 group, both pointing at sections added on
// 2026-12-15, with the same length rules.
function naverAdditions(summary, extra) {
  const lines = [];
  const count = (text) => `${text}(${text.length})`;
  lines.push("# 네이버 파워링크 추가 소재: 이수증형·재발방지교육형 (2026-12-15)", "");
  lines.push("`scripts/seo/build-keyword-intent-db.mjs`가 생성한다. 직접 고치지 말고 스크립트를 고친 뒤 다시 실행한다.", "");
  lines.push("- 기존 자료 유지: `docs/seo/naver-ad-copy-2026-12-13.md`(과정별 A. 재범방지교육형, B. 수료증형). 이 문서는 그 위에 **C. 이수증형**과 **D. 재발방지교육형(선택)**만 더한다.");
  lines.push("- 근거: 2026-12-15 과정 페이지에 '○○ 교육 이수증·이수 증빙서류 안내' 섹션을 추가했다. 재발방지교육형 소재는 기존 커리큘럼과 재발방지계획서 예시 제공 내용에 근거한다('○○ 재발방지교육 내용과 실천방법' 섹션은 같은 날 사용자 요청으로 삭제).");
  lines.push("- 글자 수: 제목 15자 이하, 설명 20~45자(공백 포함, 괄호 안 숫자). 12-13 자료와 같은 기준이며 등록 화면의 글자 수 표시가 최종 기준이다.");
  lines.push("- 연결 URL에는 `#`를 붙이지 않는다(네이버 로봇이 Fragment를 제거한다). 과정 페이지 URL 그대로 쓴다.");
  lines.push("- 쓰지 않는 표현: 감형·기소유예·집행유예 보장, 법원 인정·공식·국가, 국내 최대·1위, 교육 없이 발급, 시험평가·시험평가결과서, QR코드.", "");
  lines.push("## 그룹 나누기 기준", "");
  lines.push("- 노출이 충분한 과정(최근 2주 노출 100회 이상 등, 운영자 판단)만 이수증형·재발방지교육형을 따로 만든다. 노출이 적은 과정은 이수증 키워드를 기존 B. 수료증형 그룹에 두고, 그 그룹에 아래 C의 제목·설명 가운데 2~3개를 추가한다.");
  lines.push("- 재발방지교육형은 기존 A. 재범방지교육형 그룹에 '○○재발방지교육' 키워드가 이미 있으므로, 그 키워드의 클릭기대지수가 A 그룹 평균보다 낮을 때만 분리한다.", "");
  lines.push("## 변경 전 기준 (사용자 내보내기 11.25~12.8)", "");
  lines.push("| 의도 그룹 | DB 키워드 | 지수 있는 키워드 | 평균 연관지수 | 평균 클릭기대지수 | 연관 10점 | 클릭 10점 |", "|---|---|---|---|---|---|---|");
  for (const item of summary.byFamily) lines.push(`| ${item.family} | ${item.total} | ${item.scored} | ${item.relevance} | ${item.click} | ${item.relevance10} | ${item.click10} |`);
  lines.push("", "지수가 없는 키워드는 0점이 아니라 노출 부족 등으로 지수가 제공되지 않은 것이다. 배포·재수집 후 1~2주 지나 같은 키워드의 지수를 다시 내려받아 비교한다.", "");
  for (const course of courses) {
    const term = course.terms[0][0];
    const url = `${site}/courses/${course.slug}/`;
    lines.push(`### ${course.title} (\`${url}\`)`, "");
    const issued = ["이수증", "교육이수증", "재범방지교육이수증", "재발방지교육이수증"].map((suffix) => term + suffix).join(", ");
    const titlesC = [
      `${term} 교육이수증`, `${term} 이수증`, `${term} 이수증 발급`, `${term} 교육 이수 증빙`, "인지행동기반 이수증", "교육이수 상세내역서", "심화과정 이수증 발급", "수강 강의·학습내용 기재", "발급번호 진위확인", "수료 후 바로 발급", "PDF 저장·인쇄", "별도 시험 없음", "온라인 수강 후 발급", "리셋 재범방지교육센터",
    ].filter((title) => title.length <= 15);
    const descC = [
      "심화과정은 인지행동기반 재발방지교육 이수증과 교육이수 상세내역서를 발급.",
      `기본과정은 ${term} 교육 수료증이 이수 사실을 증명. 이수증은 심화과정.`,
      "상세내역서에 수강 강의 수와 장별 학습내용 기재. 발급번호로 진위확인.",
      "모든 강의 수강 후 바로 발급, PDF 저장·인쇄. 별도 시험은 없습니다.",
    ].filter((text) => text.length >= 20 && text.length <= 45);
    lines.push(`**C. 이수증형** — 권장 광고그룹명 \`${compact(course.caseType)}_이수증\` · 핵심 키워드: ${issued}`, "");
    lines.push(`- 제목(${titlesC.length}개): ${titlesC.map(count).join(" / ")}`);
    lines.push(`- 설명: ${descC.map(count).join(" / ")}`);
    lines.push("- 연결 URL: 위 과정 URL(근거 섹션: '교육 이수증·이수 증빙서류 안내'). 이미지 소재: 인지행동기반 재발방지교육 이수증 견본(`/images/인지행동이수증 샘플.png`).", "");
    const titlesD = [`${term} 재발방지교육`, `${term} 재발방지`, "재발 위험상황 점검", "합리화하는 생각 점검", "STOP 행동중단 연습", "재발방지 실천계획", "재발방지계획서 작성", "실천계획서·서약서", "온라인 바로 수강", "리셋 재범방지교육센터"].filter((title) => title.length <= 15);
    const descD = [
      `${term} 재발 위험상황과 스스로 합리화하는 생각을 점검하는 온라인 교육.`,
      "위험신호·중단 행동·대안 행동으로 실천계획을 세우고 계획서로 정리합니다.",
      "모든 강의 수강 후 수료증 발급. 재발방지계획서·실천계획서·서약서 제공.",
    ].filter((text) => text.length >= 20 && text.length <= 45);
    lines.push(`**D. 재발방지교육형(선택)** — 권장 광고그룹명 \`${compact(course.caseType)}_재발방지교육\` · 핵심 키워드: ${term}재발방지교육, ${term}재발방지교육수료증`, "");
    lines.push(`- 제목(${titlesD.length}개): ${titlesD.map(count).join(" / ")}`);
    lines.push(`- 설명: ${descD.map(count).join(" / ")}`);
    lines.push("- 연결 URL: 위 과정 URL(근거: 커리큘럼·제공 자료의 재발방지계획서 예시).", "");
  }
  lines.push("## 사건유형 없는 수료증·이수증 키워드", "");
  lines.push(`- 재범방지교육수료증, 재범방지교육이수증, 재발방지교육수료증, 재발방지교육이수증, 교육수료증, 교육이수증 등은 \`${site}/education-certificates/\`(2026-12-15 신설, 수료증·이수증 종합 안내)로 연결을 검토한다. 메인으로 연결된 경우 연관지수를 비교한 뒤 바꾼다.`);
  lines.push("- 제목 예: 재범방지교육 수료증(10) / 교육 이수증 발급 안내(11) / 수료증·이수증 차이(10) / 과정별 발급서류(8) / 발급번호 진위확인(9)");
  lines.push("- 설명 예: 수료 기준과 발급 시점, 이수증·상세내역서 차이를 한 페이지에서 확인.(39) / 모든 강의 수강 후 수료증 즉시 발급. 발급번호로 진위확인 가능.(36)", "");
  lines.push("## 제외 키워드 추천", "");
  lines.push("이 서비스로 충족할 수 없는 의도다. 광고그룹 또는 캠페인 단위로 등록한다(띄어쓰기 변형 포함 여부는 등록 화면에서 확인).", "");
  lines.push("- 법원·기관이 지정하는 교육: 수강명령, 이수명령, 존스쿨, 보호관찰, 상담조건부, 특별교통안전교육, 도로교통공단, 벌점감경교육");
  lines.push("- 교육 제공자·강사 의도: 예방교육강사, 강사자격, 자격증, 교육기관설립, 위탁기관");
  lines.push("- 무관한 이수·수료: 학점, 졸업, 어학, 운전면허학원, 소방, 위생교육, 성희롱예방교육, 법정의무교육, 산업안전");
  lines.push("- 기타: 무료, 구인, 알바, 다운로드, 양식 무료 (무료 양식만 찾는 검색은 구매로 이어지기 어렵다. 단, '재발방지계획서 양식'처럼 정보 탐색 키워드는 칼럼·가이드 페이지로 연결하므로 제외하지 않는다)", "");
  lines.push("## 광고 계정에 있으나 DB 생성 목록에 없는 대상 키워드", "");
  lines.push("사용자 내보내기에 있는 '…재범방지교육·재발방지교육·수료증·이수증' 키워드 가운데 위 사건유형·세부 범죄명 조합에 없는 것이다. 연결 URL을 판단할 때 참고한다.", "");
  lines.push("| 키워드 | 광고그룹 | 연관지수 | 클릭기대지수 | 추천 연결 |", "|---|---|---|---|---|");
  for (const { keyword, account, type } of extra.sort((a, b) => a.keyword.localeCompare(b.keyword, "ko"))) {
    const match = courses.find((course) => course.caseType === account.group || course.title.startsWith(account.group));
    const target = account.group === "수용자교육"
      ? "/prison-education/"
      : type.family === "수료증" || type.family === "이수증" ? (match ? `과정 페이지(${match.slug})` : "/education-certificates/") : match ? `과정 페이지(${match.slug})` : "메인 또는 해당 과정";
    lines.push(`| ${keyword} | ${account.group} | ${account.relevance || "미제공"} | ${account.click || "미제공"} | ${target} |`);
  }
  lines.push("");
  return lines.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const accountFile = process.argv[2];
  const { rows, extra } = build(accountFile);
  const summary = summarize(rows);
  fs.writeFileSync(path.join(root, "docs/seo/keyword-intent-db-2026-12-15.csv"), toCsv(rows));
  fs.writeFileSync(path.join(root, "docs/seo/naver-ad-additions-2026-12-15.md"), naverAdditions(summary, extra));
  console.log(JSON.stringify({ ...summary, extra: extra.length, accountFile: accountFile ? path.basename(accountFile) : null }, null, 2));
}
