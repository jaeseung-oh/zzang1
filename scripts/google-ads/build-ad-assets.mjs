#!/usr/bin/env node
// Builds the Google Ads upload sheets in docs/google-ads/ from scripts/google-ads/ad-copy-data.mjs.
// Usage: node scripts/google-ads/build-ad-assets.mjs        (writes CSV files)
//        node scripts/google-ads/build-ad-assets.mjs --check (fails if a file is stale or invalid)
// Widths follow Google Ads (answer/7684791): headline 30, description 90, path 15, counted with
// double-width characters such as Korean as 2. East Asian "ambiguous" characters such as "·" are
// counted as 2 as well, which can only make the result stricter than the editor.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { banned, courses, groupKeywords, issuesWithoutCondition, site } from "./ad-copy-data.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = path.join(root, "docs/google-ads");

export const limits = { headline: 30, description: 90, path: 15, sitelink: 25, sitelinkDescription: 35, callout: 25, snippet: 25, priceHeader: 25, priceDescription: 25 };

export function adsWidth(text) {
  let width = 0;
  for (const ch of String(text)) {
    const cp = ch.codePointAt(0);
    const wide =
      (cp >= 0x1100 && cp <= 0x115f) || (cp >= 0x2e80 && cp <= 0xa4cf) || (cp >= 0xac00 && cp <= 0xd7a3) ||
      (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0xfe30 && cp <= 0xfe4f) || (cp >= 0xff00 && cp <= 0xff60) ||
      (cp >= 0xffe0 && cp <= 0xffe6) || cp === 0x00b7 || (cp >= 0x2010 && cp <= 0x2027) || (cp >= 0x3000 && cp <= 0x303f);
    width += wide ? 2 : 1;
  }
  return width;
}

function fit(candidates, limit) {
  const hit = candidates.find((text) => adsWidth(text) <= limit);
  if (!hit) throw new Error(`No candidate fits ${limit}: ${candidates.join(" / ")}`);
  return hit;
}

const educationName = (c) => c.education || `${c.kw} 재범방지교육`;
const H = (...c) => fit(c, limits.headline);
const D = (...c) => fit(c, limits.description);

const brandHeadline = "리셋 재범방지교육센터";
const descTiers = D("기본과정은 수료증·재발방지계획서·실천계획서·서약서 4종, 심화과정은 이수증 등 5종 추가.", "기본과정 수료증·계획서·서약서 4종, 심화과정은 이수증·상세내역서 등 5종 추가.");
const descTrust = D("심리상담사 1급 운영 기관. 수료증마다 발급번호가 있어 제출처에서 진위확인이 됩니다.", "심리상담사 1급 운영 기관. 발급번호로 제출처에서 수료증 진위확인이 가능합니다.");
const descPrice = D("기본 49,000원, 심화 99,000원, 상담 종합 219,000원. 과정별 서류를 비교해 신청하세요.", "기본 49,000원부터. 기본·심화·상담 종합과정의 서류를 비교하고 신청하세요.");

function rsaRows(c) {
  const url = `${site}/courses/${c.slug}/`;
  const name = educationName(c);
  const k = c.kw;
  const isLegal = c.slug === "legal-compliance-awareness";
  const eduKw = isLegal ? "준법의식 교육" : `${k} 재범방지교육`;
  const certHeadline = H(`${name} 수료증`, `${k} 재범방지교육 수료증`, `${k}교육 수료증`);
  const campaign = "검색_사건유형별_재범방지교육";
  const edu = `${k}_재범방지교육`;
  const cert = `${k}_수료증`;
  const rows = [];
  rows.push({
    campaign, adGroup: edu, rsa: "A1 교육내용", keywords: groupKeywords(c, "education"), url, path1: c.path, path2: isLegal ? "온라인교육" : "재범방지교육", priority: "1 (필수)",
    headlines: [
      H(eduKw), H(isLegal ? "준법교육 온라인 과정" : `${k} 재발방지교육`, `${k}재발방지교육`), H(`${k} 온라인 교육`, `온라인 ${k} 교육`),
      H(c.topics[0]), H(c.topics[1]), H(c.topics[2]),
      H("결제 후 바로 온라인 수강"), H("PC·모바일로 언제든 수강"), H("기본과정 약 1시간 이내"),
      H("재발방지계획서 예시문 제공"), H("심리상담사 1급 운영 기관"), H("21개 사건유형별 교육과정"),
      H("기본과정 49,000원부터"), H(brandHeadline), H("과정별 제공서류 확인하기"),
    ],
    descriptions: [D(c.intro), descTiers, descTrust, descPrice],
  });
  rows.push({
    campaign, adGroup: edu, rsa: "A2 서류·절차", keywords: groupKeywords(c, "education"), url, path1: c.path, path2: "수료증", priority: "2 (노출 충분한 그룹만)",
    headlines: [
      H(eduKw), H(`${k} 교육 온라인 신청`, `${k}교육 온라인 신청`), certHeadline,
      H("수료 후 수료증 즉시 발급"), H("발급번호로 진위확인 가능"), H("재발방지계획서·서약서 제공"),
      H("심화과정 교육이수증 추가"), H("인지행동기반 교육 이수증"), H("교육이수 상세내역서 제공"),
      H("수료증 PDF 저장·인쇄"), H(c.topics[0]), H("기본·심화·상담 3개 과정"),
      H("전문 심리상담 종합과정"), H(brandHeadline), H("지금 교육과정 확인하기"),
    ],
    descriptions: [
      D(`${k} 사건 당사자를 위한 온라인 재범방지교육. 결제 후 PC·모바일로 바로 수강합니다.`, `${k} 사건 맞춤 온라인 재범방지교육. 결제 후 PC·모바일로 바로 수강합니다.`, `${k} 사건 맞춤 온라인 교육. 결제 후 PC·모바일로 바로 수강합니다.`),
      D("모든 강의를 수강하면 수료증이 바로 발급되고 PDF 저장·인쇄가 가능합니다."),
      D("심화과정은 인지행동기반 재발방지교육 이수증과 교육이수 상세내역서를 추가로 받습니다."),
      D("심리상담 종합과정은 실제 서면·유선 상담 후 상담의견서와 기관탄원서를 작성합니다."),
    ],
  });
  rows.push({
    campaign, adGroup: cert, rsa: "B1 수료증 발급", keywords: groupKeywords(c, "certificate"), url, path1: c.path, path2: "수료증", priority: "1 (필수)",
    headlines: [
      certHeadline, H(isLegal ? "준법교육 수료증" : `${k} 교육 수료증`, `${k}교육 수료증`), H(`${k} 교육이수증`, `${k}교육이수증`),
      H(`${k} 수료증 발급 안내`, `${k} 수료증 발급`), H("수료 후 수료증 즉시 발급"), H("발급번호로 진위확인 가능"),
      H("수료증 PDF 저장·인쇄"), H("실제 수강 후 수료증 발급"), H("강의 80% 이상 시청 시 완료"),
      H("수료증 견본 미리 확인"), H("심화과정 교육이수증 추가"), H("교육이수 상세내역서 제공"),
      H("기본과정 약 1시간 이내"), H("기본과정 49,000원부터"), H(brandHeadline),
    ],
    descriptions: [
      D(`모든 강의를 수강해 수료요건을 채우면 ${k} 교육 수료증이 바로 발급됩니다.`, `모든 강의 수강 후 ${k} 교육 수료증이 바로 발급됩니다. PDF 저장·인쇄 가능.`, `모든 강의 수강 후 ${k}교육 수료증이 바로 발급됩니다.`),
      D("수료증에 발급번호·과정명·수료일 기재. 진위확인 페이지에서 발급 기록을 확인합니다."),
      D("교육 없이 수료증만 발급하지 않습니다. 각 강의는 영상 80% 이상 시청 시 완료됩니다."),
      D("심화과정은 인지행동기반 재발방지교육 이수증과 교육이수 상세내역서를 추가로 받습니다."),
    ],
  });
  rows.push({
    campaign, adGroup: cert, rsa: "B2 서류 구성", keywords: groupKeywords(c, "certificate"), url, path1: c.path, path2: "발급서류", priority: "2 (노출 충분한 그룹만)",
    headlines: [
      H(`${k} 수료증`), H(eduKw), H(`${k} 교육 수료증 발급`, `${k}교육 수료증 발급`, `${k} 수료증 발급`),
      H("수료증·계획서·서약서 4종"), H("심화과정 서류 9종 제공"), H("상담 종합과정 12종 제공"),
      H("제출처에서 진위확인 가능"), H("심리상담사 1급 운영 기관"), H("결제 후 바로 온라인 수강"),
      H("PC·모바일로 언제든 수강"), H(c.topics[1]), H(c.topics[2]),
      H("과정별 발급서류 비교하기"), H(brandHeadline), H("교육과정 신청하기"),
    ],
    descriptions: [D(c.intro), descTiers, descTrust, descPrice],
  });
  return rows;
}

const commonSitelinks = [
  ["교육과정 전체보기", "/courses/", "사건유형별 21개 온라인 과정", "기본·심화·상담 종합과정"],
  ["수료증 발급방법", "/columns/certificate-issuance-and-submission/", "수료요건과 발급 절차", "제출 전 확인사항 정리"],
  ["발급문서 진위확인", "/verify-document/", "발급번호로 발급기록 확인", "수료증·이수증 진위 조회"],
  ["재발방지계획서 작성법", "/guides/prevention-plan/", "작성방법과 실천항목", "구체적인 행동계획 예시"],
  ["반성문 작성 참고", "/guides/reflection-letter/", "반성문 작성방법 안내", "참고할 내용과 유의점"],
  ["양형자료 준비 순서", "/columns/sentencing-materials-guide/", "양형자료 종류 정리", "준비 순서와 확인사항"],
  ["센터 소개", "/about/", "심리상담사 1급 운영 기관", "운영 정보와 연락처"],
  ["수강생 이용후기", "/reviews/", "실제 수강생 후기 확인", "과정별 이용 경험"],
  ["환불규정", "/refund-policy/", "결제 취소와 환불 기준", "수강 전 확인사항"],
];

function sitelinkRows() {
  const rows = commonSitelinks.map(([text, href, d1, d2]) => ({ level: "계정(전체 캠페인)", target: "검색_사건유형별_재범방지교육", text, d1, d2, url: site + href }));
  for (const c of courses.filter((item) => item.column)) {
    for (const group of [`${c.kw}_재범방지교육`, `${c.kw}_수료증`]) {
      rows.push({ level: "광고그룹", target: group, text: c.column.title, d1: c.column.d1, d2: c.column.d2, url: site + c.column.href });
    }
  }
  return rows;
}

const callouts = ["온라인 수강", "PC·모바일 수강", "기본과정 1시간 이내", "수료 후 즉시 발급", "발급번호 진위확인", "심리상담사 1급 운영", "계획서 예시문 제공", "PDF 저장·인쇄", "21개 사건유형 과정"];

const snippets = [
  { header: "과정", values: ["기본 수료과정", "심화이수과정", "심리상담 종합과정"] },
  { header: "유형", values: ["음주운전", "성범죄", "디지털성범죄", "도박", "마약", "사기", "보이스피싱", "폭행", "가정폭력", "학교폭력"] },
];

function priceRows() {
  return courses.map((c) => ({
    adGroup: `${c.kw}_재범방지교육 / ${c.kw}_수료증`, url: `${site}/courses/${c.slug}/`,
    items: [
      ["기본 수료과정", "수료증 등 4종", "49000"],
      ["심화이수과정", "이수증 등 9종", "99000"],
      ["심리상담 종합과정", "상담의견서 등 12종", "219000"],
    ],
  }));
}

function csvCell(value) {
  const text = Array.isArray(value) ? value.join(", ") : String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
function toCsv(header, rows) {
  return "﻿" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function validate(texts) {
  const problems = [];
  for (const [kind, text] of texts) {
    const limit = limits[kind];
    if (adsWidth(text) > limit) problems.push(`${kind} over ${limit}: ${text} (${adsWidth(text)})`);
    for (const rule of banned) if (rule.test(text)) problems.push(`banned ${rule}: ${text}`);
    if (issuesWithoutCondition(text)) problems.push(`issue claim without its condition: ${text}`);
  }
  return problems;
}

export function buildAll() {
  const rsas = courses.flatMap(rsaRows);
  const texts = [];
  for (const r of rsas) {
    if (r.headlines.length !== 15 || new Set(r.headlines).size !== 15) throw new Error(`${r.adGroup} ${r.rsa}: 15 unique headlines required`);
    if (r.descriptions.length !== 4 || new Set(r.descriptions).size !== 4) throw new Error(`${r.adGroup} ${r.rsa}: 4 unique descriptions required`);
    r.headlines.forEach((h) => texts.push(["headline", h]));
    r.descriptions.forEach((d) => texts.push(["description", d]));
    texts.push(["path", r.path1], ["path", r.path2]);
  }
  const sitelinks = sitelinkRows();
  sitelinks.forEach((s) => texts.push(["sitelink", s.text], ["sitelinkDescription", s.d1], ["sitelinkDescription", s.d2]));
  callouts.forEach((c) => texts.push(["callout", c]));
  snippets.forEach((s) => s.values.forEach((v) => texts.push(["snippet", v])));
  const prices = priceRows();
  prices.forEach((p) => p.items.forEach(([h, d]) => texts.push(["priceHeader", h], ["priceDescription", d])));
  const problems = validate(texts);

  const w = (t) => `${t} (${adsWidth(t)})`;
  const rsaHeader = ["캠페인(권장)", "광고그룹(권장)", "RSA", "적용 우선순위", "참고 키워드(네이버 그룹과 동일)", ...Array.from({ length: 15 }, (_, i) => `광고 제목 ${i + 1}`), ...Array.from({ length: 4 }, (_, i) => `설명 ${i + 1}`), "경로 1", "경로 2", "최종 URL", "최대 폭(제목/설명)", "글자 수 검사", "정책 검토"];
  const rsaCsv = toCsv(rsaHeader, rsas.map((r) => [
    r.campaign, r.adGroup, r.rsa, r.priority, r.keywords, ...r.headlines, ...r.descriptions, r.path1, r.path2, r.url,
    `${Math.max(...r.headlines.map(adsWidth))}/30, ${Math.max(...r.descriptions.map(adsWidth))}/90`,
    "통과", "보장·법원인정·최대 표현 없음, 수료증은 수강 후 발급으로 명시",
  ]));
  const rsaWidthCsv = toCsv(["광고그룹", "RSA", "구분", "문구(폭)"], rsas.flatMap((r) => [
    ...r.headlines.map((h, i) => [r.adGroup, r.rsa, `제목 ${i + 1}`, w(h)]),
    ...r.descriptions.map((d, i) => [r.adGroup, r.rsa, `설명 ${i + 1}`, w(d)]),
  ]));
  const sitelinkCsv = toCsv(["수준", "적용 대상", "사이트링크 텍스트", "설명 1", "설명 2", "최종 URL", "폭(텍스트/설명1/설명2)"], sitelinks.map((s) => [s.level, s.target, s.text, s.d1, s.d2, s.url, `${adsWidth(s.text)}/25, ${adsWidth(s.d1)}/35, ${adsWidth(s.d2)}/35`]));
  const calloutCsv = toCsv(["수준", "콜아웃", "폭"], callouts.map((c) => ["계정", c, `${adsWidth(c)}/25`]));
  const snippetCsv = toCsv(["수준", "헤더", "값", "폭"], snippets.flatMap((s) => s.values.map((v) => ["계정", s.header, v, `${adsWidth(v)}/25`])));
  const priceCsv = toCsv(["광고그룹", "유형", "통화", "항목 헤더", "설명", "가격", "단위", "최종 URL"], prices.flatMap((p) => p.items.map(([h, d, price]) => [p.adGroup, "서비스", "KRW", h, d, price, "단위 없음", p.url])));
  return { problems, files: { "rsa-ads.csv": rsaCsv, "rsa-width-check.csv": rsaWidthCsv, "sitelinks.csv": sitelinkCsv, "callouts.csv": calloutCsv, "structured-snippets.csv": snippetCsv, "price-assets.csv": priceCsv }, counts: { rsas: rsas.length, adGroups: new Set(rsas.map((r) => r.adGroup)).size, sitelinks: sitelinks.length } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { problems, files, counts } = buildAll();
  if (problems.length) {
    console.error(problems.join("\n"));
    process.exit(1);
  }
  const check = process.argv.includes("--check");
  let stale = 0;
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, body] of Object.entries(files)) {
    const file = path.join(outDir, name);
    if (check) {
      if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== body) { console.error(`stale: docs/google-ads/${name}`); stale++; }
    } else fs.writeFileSync(file, body);
  }
  console.log(JSON.stringify(counts));
  if (stale) process.exit(1);
}
