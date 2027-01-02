#!/usr/bin/env node
// Checks the static export (out/) for the SEO rules in docs/seo/SEO_GUIDE.md.
// Usage: npm run build && npm run seo:check   (or: node scripts/seo-audit.mjs path/to/out)
// Exit code 1 when an error is found. Warnings are printed but do not fail.
import fs from "node:fs";
import path from "node:path";

const out = path.resolve(process.argv[2] || "out");
const origin = "https://resetedu.kr";
const images = new Map();
const errors = [];
const warnings = [];

const read = (file) => fs.readFileSync(file, "utf8");
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
const decode = (text) => text.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'");

if (!fs.existsSync(path.join(out, "sitemap.xml"))) {
  console.error(`seo-audit: ${out}/sitemap.xml not found. Run npm run build first.`);
  process.exit(1);
}

const sitemap = read(path.join(out, "sitemap.xml"));
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => decode(match[1]));
if (!urls.length) errors.push("sitemap.xml has no <loc> entries");
if (new Set(urls).size !== urls.length) errors.push("sitemap.xml has duplicate URLs");

const titles = new Map();
const descriptions = new Map();
for (const url of urls) {
  if (!url.startsWith(origin + "/")) { errors.push(`${url}: not on ${origin}`); continue; }
  if (/[?#]|utm_|gclid|n_media/.test(url)) errors.push(`${url}: tracking parameter or query in sitemap URL`);
  if (!url.endsWith("/")) warnings.push(`${url}: no trailing slash (site uses trailing slashes)`);
  const pathname = new URL(url).pathname;
  if (/^\/(admin|checkout|payment|dashboard|course-room|login|signup|certificate|prevention-documents)\//.test(pathname)) errors.push(`${url}: private route in sitemap`);
  const file = path.join(out, pathname, "index.html");
  if (!fs.existsSync(file)) {
    // Prison pages are built by the separate prison release and served by the router.
    if (pathname.startsWith("/prison-education/")) warnings.push(`${url}: built by the prison release, not checked here`);
    else errors.push(`${url}: no page in the build (${path.relative(process.cwd(), file)})`);
    continue;
  }
  const html = read(file);
  const head = html.slice(0, html.indexOf("</head>") + 7 || undefined);
  const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1] || "");
  const description = decode(attr(head.match(/<meta name="description"[^>]*>/)?.[0] || "", "content") || "");
  const canonical = attr(head.match(/<link rel="canonical"[^>]*>/)?.[0] || "", "href");
  const robots = attr(head.match(/<meta name="robots"[^>]*>/)?.[0] || "", "content") || "";

  if (!title) errors.push(`${url}: missing <title>`);
  else if (title.length > 65) warnings.push(`${url}: long title (${title.length}) ${title}`);
  if (!description) errors.push(`${url}: missing meta description`);
  else if (description.length < 50 || description.length > 170) warnings.push(`${url}: description length ${description.length}`);
  if (canonical !== url) errors.push(`${url}: canonical is ${canonical || "missing"}`);
  if (/noindex/i.test(robots)) errors.push(`${url}: noindex on a sitemap URL`);
  // One share image per page (lib/seo/share-image.ts): an own card, a column's own cover, or the logo.
  const metas = (key) => [...head.matchAll(/<meta [^>]*>/g)].map(([tag]) => tag).filter((tag) => (attr(tag, "property") || attr(tag, "name")) === key).map((tag) => decode(attr(tag, "content") || ""));
  const [image, ...moreImages] = metas("og:image");
  if (!image || moreImages.length || !image.startsWith(origin + "/images/")) errors.push(`${url}: og:image is ${JSON.stringify(metas("og:image"))}`);
  else {
    if (!fs.existsSync(path.join(out, decodeURI(new URL(image).pathname)))) errors.push(`${url}: share image ${image} is not in the build`);
    if (!/\/columns\/./.test(pathname)) {
      images.set(image, [...(images.get(image) || []), url]);
      if (metas("og:image:width")[0] !== "1200" || metas("og:image:height")[0] !== "630") errors.push(`${url}: og:image size is missing`);
    }
  }
  for (const [key, value] of Object.entries({ "twitter:card": "summary_large_image", "twitter:image": image, "og:url": url }))
    if (metas(key).length !== 1 || metas(key)[0] !== value) errors.push(`${url}: ${key} is ${JSON.stringify(metas(key))}, expected one ${value}`);
  if (!metas("og:image:alt")[0]) errors.push(`${url}: og:image:alt is missing`);
  for (const key of ["og:title", "og:description", "og:type", "og:site_name"]) if (metas(key).length !== 1 || !metas(key)[0]) errors.push(`${url}: ${key} is missing or repeated`);
  // Naver may ignore the favicon when two tags share one rel.
  for (const rel of ["icon", "apple-touch-icon"]) if ((head.match(new RegExp(`<link rel="${rel}"`, "g")) || []).length !== 1) errors.push(`${url}: needs exactly one rel="${rel}"`);
  if (title) titles.set(title, [...(titles.get(title) || []), url]);
  if (description) descriptions.set(description, [...(descriptions.get(description) || []), url]);

  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 === 0) errors.push(`${url}: no <h1>`);
  else if (h1 > 1) errors.push(`${url}: ${h1} <h1> elements`);

  for (const [, json] of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(json); } catch { errors.push(`${url}: invalid JSON-LD`); }
  }
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    const alt = attr(tag, "alt");
    if (alt === undefined) errors.push(`${url}: <img> without alt (${attr(tag, "src")})`);
    else if (alt === "" && !/aria-hidden="true"|role="presentation"/.test(tag)) warnings.push(`${url}: empty alt on visible image (${attr(tag, "src")})`);
  }
}

// Every other page in the build: crawlers reach them through links, old addresses or
// query variants even though the sitemap leaves them out. Each must be kept out of search
// (noindex) or be a small redirect page, and none may ship the site-wide default title.
const defaultTitle = "리셋 재범방지교육센터 | 온라인 재범방지교육";
const sitemapPaths = new Set(urls.map((url) => new URL(url).pathname));
const allPages = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const file = path.join(dir, name);
    if (fs.statSync(file).isDirectory()) { if (name !== "_next") walk(file); }
    else if (name.endsWith(".html")) allPages.push(file);
  }
})(out);
let otherPages = 0;
for (const file of allPages) {
  const relative = "/" + path.relative(out, file).split(path.sep).join("/");
  const pathname = relative.replace(/index\.html$/, "");
  if (sitemapPaths.has(pathname) || /^\/(404|404\.html|404\/)$/.test(pathname) || /^\/naver[0-9a-f]+\.html$/.test(pathname)) continue;
  otherPages++;
  const html = read(file);
  const head = html.slice(0, html.indexOf("</head>") + 7 || undefined);
  const title = decode(head.match(/<title>([^<]*)<\/title>/)?.[1] || "");
  const robots = attr(head.match(/<meta name="robots"[^>]*>/)?.[0] || "", "content") || "";
  const redirectPage = /<meta http-equiv="refresh"/i.test(head);
  if (pathname.startsWith("/prison-education/")) continue; // served from the prison release
  if (!/noindex/i.test(robots)) errors.push(`${pathname}: not in the sitemap but indexable (add noindex, or add it to the sitemap if it is public)`);
  if (!redirectPage && (!title || title === defaultTitle)) errors.push(`${pathname}: uses the site default title; give the route its own title`);
  if ((html.match(/<h1[\s>]/g) || []).length > 1) errors.push(`${pathname}: more than one <h1>`);
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) if (attr(tag, "alt") === undefined) errors.push(`${pathname}: <img> without alt (${attr(tag, "src")})`);
}

for (const [image, pages] of images) if (pages.length > 1 && !image.endsWith("/brand/og-logo-v2.png")) errors.push(`share image ${image} is used by more than one page: ${pages.join(", ")}`);
for (const [title, pages] of titles) if (pages.length > 1) errors.push(`duplicate title "${title}": ${pages.join(", ")}`);
for (const [description, pages] of descriptions) if (pages.length > 1) errors.push(`duplicate description: ${pages.join(", ")}`);

const robotsFile = path.join(out, "robots.txt");
if (!fs.existsSync(robotsFile)) errors.push("robots.txt missing");
else {
  const robots = read(robotsFile);
  if (!robots.includes(`Sitemap: ${origin}/sitemap.xml`)) errors.push("robots.txt does not list the sitemap");
  if (/^Disallow:\s*\/\s*$/m.test(robots)) errors.push("robots.txt blocks the whole site");
}
const rssFile = path.join(out, "rss.xml");
if (!fs.existsSync(rssFile)) errors.push("rss.xml missing");
else {
  const items = (read(rssFile).match(/<item>/g) || []).length;
  const columns = urls.filter((url) => /\/columns\/[^/]+\/$/.test(url)).length;
  if (items !== columns) errors.push(`rss.xml has ${items} items but sitemap has ${columns} columns`);
}
for (const file of ["favicon.ico", "icon.png", "images/brand/og-logo-v2.png"]) if (!fs.existsSync(path.join(out, file))) errors.push(`${file} missing from build`);

for (const warning of warnings) console.log("warn  " + warning);
for (const error of errors) console.log("ERROR " + error);
console.log(`seo-audit: ${urls.length} sitemap URLs, ${otherPages} other pages, ${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length ? 1 : 0);
