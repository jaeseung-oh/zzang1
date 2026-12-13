#!/usr/bin/env node
// Read-only SEO audit of every sitemap URL on the live site, as the Naver crawler sees it.
// Usage: node scripts/seo-live-audit.mjs [origin] [output.md]
// Writes a per-URL markdown table. It only sends GET/HEAD requests.
import fs from "node:fs";

const origin = (process.argv[2] || "https://resetedu.kr").replace(/\/$/, "");
const output = process.argv[3] || "docs/seo/URL_AUDIT.md";
const userAgent = "Mozilla/5.0 (compatible; Yeti/1.1; +https://naver.me/spd)";
// Header checks repeat with each crawler User-Agent. A changed User-Agent does not
// reproduce a real crawler visit (IP, rendering), so Search Console stays the final check.
const userAgents = {
  browser: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  googlebotSmartphone: "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
  googleInspectionTool: "Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)",
  yeti: userAgent,
};
const blocksIndex = (value) => /\b(noindex|none)\b/i.test(value || "");
// Private pages keep their noindex policy (meta tag in the page, plus headers for some).
const privatePaths = ["/login/", "/signup/", "/dashboard/", "/checkout/", "/payment/success/", "/certificate/", "/course-room/", "/admin/", "/admin/prison-education/", "/prison-education/checkout/"];

const keywordsFor = (path) => {
  if (path === "/") return ["재범방지교육", "양형자료"];
  if (path === "/prison-education/") return ["수용자", "교도소", "구치소", "서면교육", "양형자료"];
  if (path.startsWith("/columns/")) return ["재범방지"];
  if (path.startsWith("/courses/")) return ["재범방지교육"];
  if (path.startsWith("/guides/")) return ["양형자료"];
  return [];
};

async function get(url, method = "GET", agent = userAgent) {
  try {
    const response = await fetch(url, { method, redirect: "manual", headers: { "User-Agent": agent } });
    return { status: response.status, headers: response.headers, text: method === "GET" ? await response.text() : "" };
  } catch (error) {
    return { status: 0, headers: new Headers(), text: "", error: String(error) };
  }
}

const decode = (value) => value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const attr = (html, pattern) => { const match = html.match(pattern); return match ? decode(match[1]) : ""; };
const visibleText = (html) => decode(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const cell = (value) => String(value).replace(/\|/g, "/").replace(/\n/g, " ");

const robotsTxt = (await get(origin + "/robots.txt")).text;
const disallowed = [...robotsTxt.matchAll(/^Disallow:\s*(\S+)/gim)].map((match) => match[1]);
const sitemap = (await get(origin + "/sitemap.xml")).text;
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);

const resourceStatus = new Map();
async function checkResource(url) {
  if (!resourceStatus.has(url)) {
    resourceStatus.set(url, (async () => {
      let result = await get(url, "HEAD");
      if (result.status === 405 || result.status === 0) result = await get(url);
      return result.status;
    })());
  }
  return resourceStatus.get(url);
}

const rows = [];
const problems = [];
for (const url of urls) {
  const path = new URL(url).pathname;
  const page = await get(url);
  const html = page.text;
  const title = attr(html, /<title>([^<]*)<\/title>/);
  const description = attr(html, /<meta name="description" content="([^"]*)"/);
  const canonical = attr(html, /<link rel="canonical" href="([^"]*)"/);
  const robotsMeta = [attr(html, /<meta name="robots" content="([^"]*)"/), attr(html, /<meta name="googlebot" content="([^"]*)"/)].filter(Boolean).join(" / ");
  const robotsHeader = page.headers.get("x-robots-tag") || "";
  const agentHeaders = [];
  for (const [name, agent] of Object.entries(userAgents)) {
    const response = name === "yeti" ? page : await get(url, "GET", agent);
    const value = response.headers.get("x-robots-tag") || "";
    if (response.status !== 200 || blocksIndex(value)) agentHeaders.push(`${name} ${response.status} ${value || "-"}`);
  }
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((match) => visibleText(match[1]));
  const types = [];
  let jsonLdError = false;
  for (const match of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const data = JSON.parse(match[1]);
      for (const node of [data].flat().flatMap((item) => item["@graph"] || [item])) types.push(node["@type"]);
    } catch { jsonLdError = true; }
  }
  const body = visibleText(html.replace(/<head>[\s\S]*?<\/head>/, ""));
  const keywords = keywordsFor(path).filter((keyword) => !body.includes(keyword) && !title.includes(keyword));
  const hrefs = [...new Set([...html.matchAll(/<a\b[^>]*href="([^"#]+)"/g)].map((match) => decode(match[1])))];
  const courseLinks = hrefs.filter((href) => /^\/courses\/[\w-]+\/?$/.test(href)).length;
  const columnLinks = hrefs.filter((href) => /^\/columns\/[\w-]+\/?$/.test(href)).length;
  const internal = hrefs.filter((href) => href.startsWith("/") && !href.startsWith("//"))
    .filter((href) => !/^\/(checkout|payment|login|signup|dashboard|admin|course-room|certificate)\b/.test(href));
  const images = [...new Set([...html.matchAll(/<img\b[^>]*src="([^"]+)"/g)].map((match) => decode(match[1])))]
    .filter((src) => src.startsWith("/") && !src.startsWith("//"));
  const imagesWithoutAlt = [...html.matchAll(/<img\b(?![^>]*\balt=)[^>]*>/g)].length;
  const broken = [];
  for (const target of [...internal, ...images]) {
    const status = await checkResource(new URL(target, origin).href);
    if (status >= 400 || status === 0) broken.push(`${target} ${status}`);
  }
  const blocked = disallowed.some((rule) => rule !== "/" ? path.startsWith(rule) : true);
  const notes = [];
  if (page.status !== 200) notes.push(`status ${page.status}`);
  if (!title) notes.push("no title");
  if (description.length < 50 || description.length > 160) notes.push(`description ${description.length}`);
  if (canonical !== url) notes.push(`canonical ${canonical || "missing"}`);
  if (blocksIndex(robotsMeta)) notes.push(`robots meta ${robotsMeta}`);
  if (blocksIndex(robotsHeader)) notes.push(`X-Robots-Tag ${robotsHeader}`);
  if (agentHeaders.length) notes.push(`by User-Agent: ${agentHeaders.join(", ")}`);
  if (page.status >= 300 && page.status < 400) notes.push(`redirect ${page.headers.get("location")}`);
  if (h1s.length !== 1) notes.push(`h1 x${h1s.length}`);
  if (jsonLdError) notes.push("JSON-LD parse error");
  if (blocked) notes.push("robots.txt blocked");
  if (keywords.length) notes.push(`missing ${keywords.join(",")}`);
  if (broken.length) notes.push(`broken ${broken.join(", ")}`);
  if (imagesWithoutAlt) notes.push(`img without alt x${imagesWithoutAlt}`);
  if (notes.length) problems.push(`${path}: ${notes.join("; ")}`);
  rows.push(`| ${cell(path)} | ${page.status} | ${cell(title)} | ${description.length} | ${cell(h1s.join(" / ") || "-")} | ${canonical === url ? "self" : cell(canonical || "-")} | ${cell(blocksIndex(robotsMeta + robotsHeader) || agentHeaders.length ? [robotsMeta, robotsHeader, ...agentHeaders].filter(Boolean).join(" / ") : "index 허용")} | ${blocked ? "blocked" : "allowed"} | ${cell([...new Set(types)].join(", ") || "-")} | ${body.length} | ${courseLinks} | ${columnLinks} | ${broken.length} | ${notes.length ? cell(notes.join("; ")) : "OK"} |`);
}

// Ad and tracking parameters must not create new canonical URLs.
const adChecks = [];
for (const path of ["/", "/courses/dui-prevention/", "/prison-education/", "/columns/sentencing-materials-guide/"]) {
  const url = `${origin}${path}?utm_source=naver&utm_medium=cpc&n_media=27758&n_query=test&gclid=test`;
  const page = await get(url);
  const canonical = attr(page.text, /<link rel="canonical" href="([^"]*)"/);
  const ok = page.status === 200 && canonical === origin + path;
  if (!ok) problems.push(`${path} with ad parameters: status ${page.status}, canonical ${canonical}`);
  adChecks.push(`| ${path}?utm_source=…&n_media=…&gclid=… | ${page.status} | ${cell(canonical)} | ${ok ? "OK" : "CHECK"} |`);
}

// One address per page: http and www must answer with a permanent redirect to the https apex.
// A 200 there serves a second copy (www currently shows an older build) that Naver counts separately.
const hostRows = [];
for (const path of ["/", "/courses/", "/courses/dui-prevention/", "/columns/", "/family-education/"]) {
  for (const host of ["http://resetedu.kr", "https://www.resetedu.kr", "http://www.resetedu.kr"]) {
    const page = await get(host + path, "HEAD");
    const location = page.headers.get("location") || "";
    const ok = [301, 308].includes(page.status) && location === origin + path;
    if (!ok) problems.push(`${host}${path}: status ${page.status}${location ? ` -> ${location}` : ""} (expected 301 to ${origin}${path})`);
    hostRows.push(`| ${host}${path} | ${page.status} | ${cell(location || "-")} | ${ok ? "OK" : "CHECK"} |`);
  }
}

// Private pages must keep blocking indexing; preview addresses must stay noindex.
const privateRows = [];
for (const path of privatePaths) {
  const page = await get(origin + path);
  const meta = attr(page.text, /<meta name="robots" content="([^"]*)"/);
  const header = page.headers.get("x-robots-tag") || "";
  const ok = blocksIndex(meta) || blocksIndex(header) || (page.status >= 300 && page.status < 400) || page.status === 401 || page.status === 403;
  if (!ok) problems.push(`${path} (private): indexable, status ${page.status}`);
  privateRows.push(`| ${path} | ${page.status} | ${cell(meta || "-")} | ${cell(header || "-")} | ${ok ? "차단 유지" : "CHECK"} |`);
}
const previewOrigin = process.env.SEO_AUDIT_PREVIEW_ORIGIN || "https://zzang1.pages.dev";
const previewRows = [];
for (const previewUrl of [...new Set([previewOrigin, ...(process.env.SEO_AUDIT_FIXED_ORIGINS || "").split(",").filter(Boolean)])]) {
  const page = await get(previewUrl.replace(/\/$/, "") + "/courses/", "GET");
  const header = page.headers.get("x-robots-tag") || "";
  const fixed = previewUrl !== previewOrigin;
  if (fixed && !blocksIndex(header)) problems.push(`${previewUrl}: fixed preview origin is indexable`);
  previewRows.push(`| ${previewUrl}/courses/ | ${page.status} | ${cell(header || "-")} | ${fixed ? (blocksIndex(header) ? "noindex 유지" : "CHECK") : "Pages 기본 주소(운영 도메인 아님, 참고)"} |`);
}

const rss = (await get(origin + "/rss.xml")).text;
const rssItems = [...rss.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((match) => {
  const description = decode(match[1].match(/<description>([\s\S]*?)<\/description>/)?.[1] || "");
  return `| ${cell(match[1].match(/<title>([^<]*)<\/title>/)?.[1] || "")} | ${match[1].match(/<pubDate>([^<]*)<\/pubDate>/)?.[1] || ""} | ${visibleText(description).length} | ${(description.match(/<h[23]>/g) || []).length} |`;
});

const report = `# 공개 URL SEO 전수 점검

- 점검 시각: ${new Date().toISOString()}
- 대상: ${origin}/sitemap.xml 의 URL ${urls.length}개, 네이버 검색로봇(Yeti) User-Agent, 읽기 전용 GET/HEAD
- 생성: \`node scripts/seo-live-audit.mjs ${origin} ${output}\`
- 본문 글자수는 초기 HTML(자바스크립트 실행 전)에서 스크립트를 뺀 텍스트 길이다. 깨진 링크·이미지는 페이지 안의 공개 내부 링크와 이미지(결제·로그인·관리자 경로 제외)를 HEAD로 확인한 결과다.
- 발견 항목: ${problems.length}건

| URL | 상태 | Title | 설명 길이 | H1 | Canonical | Robots(meta / X-Robots-Tag, 4개 UA) | robots.txt | 구조화 데이터 | 초기 본문 글자수 | 과정 링크 | 칼럼 링크 | 깨진 링크·이미지 | 비고 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
${rows.join("\n")}

## 광고 파라미터가 붙은 URL의 Canonical

| 요청 URL | 상태 | Canonical | 결과 |
|---|---|---|---|
${adChecks.join("\n")}

## http·www 주소 정규화

| 요청 URL | 상태 | Location | 결과 |
|---|---|---|---|
${hostRows.join("\n")}

## 비공개 페이지 색인 차단 유지

| 경로 | 상태 | robots meta | X-Robots-Tag | 결과 |
|---|---|---|---|---|
${privateRows.join("\n")}

## 미리보기 배포 주소

| 주소 | 상태 | X-Robots-Tag | 결과 |
|---|---|---|---|
${previewRows.join("\n")}

## RSS (${origin}/rss.xml)

| 칼럼 | 게시일 | 본문 글자수 | 소제목 수 |
|---|---|---|---|
${rssItems.join("\n")}

## 발견 항목

${problems.length ? problems.map((problem) => `- ${problem}`).join("\n") : "- 없음"}
`;

fs.writeFileSync(output, report);
console.log(`${urls.length} URLs, ${problems.length} findings -> ${output}`);
for (const problem of problems) console.log(" -", problem);
// Any finding fails the check, so a deployment is not reported complete with an open issue.
if (problems.length) process.exitCode = 1;
