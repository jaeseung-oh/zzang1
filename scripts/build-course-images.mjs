// Images of the course pages: each course's own document samples, taken from the real document pages of a
// local build, a small copy of its certificate sample, and its 1200x630 share image.
// Everything runs against out/ on this machine: the login is a made-up local fixture, no request leaves
// the browser, and the documents carry the preview number and blank member details.
//   npm run build && node scripts/build-course-images.mjs [slug ...]
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import ts from "typescript";

const root = path.resolve(import.meta.dirname, "..");
const out = path.resolve(process.env.SAMPLE_BUILD || path.join(root, "out"));
const target = path.join(root, "public/images/course-samples");
const systemChromium = process.env.RESETEDU_CHROMIUM;

const cache = {};
function load(file) {
  if (cache[file]) return cache[file];
  const exports = (cache[file] = {});
  const source = fs.readFileSync(path.join(root, file + ".ts"), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const require = (name) => (name.startsWith("@/") || name.startsWith(".") ? load(name.startsWith("@/") ? name.slice(2) : path.join(path.dirname(file), name)) : createRequire(import.meta.url)(name));
  vm.runInNewContext(outputText, { exports, require, process, URLSearchParams }, { filename: file });
  return exports;
}
const { platformCourseCategories } = load("lib/course/platform-courses");
const { getPreventionDocumentsForCourse } = load("lib/course/prevention-documents");

const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".svg": "image/svg+xml" };
const server = http.createServer((request, response) => {
  let file = path.join(out, decodeURIComponent(new URL(request.url, "http://x").pathname));
  if (file.startsWith(out) && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
  if (!file.startsWith(out) || !fs.existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(response);
}).listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const base = `http://127.0.0.1:${server.address().port}`;

const uid = "sample-fixture";
const email = "sample@example.invalid";
const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const token = `${part({ alg: "none" })}.${part({ sub: uid, user_id: uid, admin: true, auth_time: 1, iat: 1, exp: 4102444800 })}.x`;
const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY || fs.readFileSync(path.join(root, "lib/firebase/client.ts"), "utf8").match(/apiKey: "([^"]+)"/)[1];
const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };

const browser = await chromium.launch(systemChromium ? { executablePath: systemChromium } : {});
const context = await browser.newContext({ viewport: { width: 1100, height: 1500 }, locale: "ko-KR" });
await context.route("**/*", (route) => {
  const url = new URL(route.request().url());
  if (url.hostname === "127.0.0.1") return route.continue();
  if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers });
  if (url.pathname.endsWith("accounts:lookup")) return route.fulfill({ headers, json: { users: [{ localId: uid, email, emailVerified: true, providerUserInfo: [{ providerId: "password", rawId: email }] }] } });
  if (url.pathname === "/api/enrollments/me") {
    const courseId = url.searchParams.get("courseId");
    // The site may look the course up under another ID (dui-cbt-basic), so the course comes from the page address.
    const opened = new URL(route.request().frame().url()).searchParams.get("courseId");
    const course = platformCourseCategories.find((item) => item.basicProductId === opened);
    return route.fulfill({ headers, json: { enrollments: course ? [{ id: "sample", userId: uid, uid, courseId, productId: opened, courseTitle: course.title, productTitle: course.title, amount: 49000, status: "active", enrollmentStatus: "active", paymentStatus: "paid", isActive: true, sourceType: "PAYMENT" }] : [] } });
  }
  return route.abort();
});
await context.addInitScript(({ apiKey, uid, email, token }) => localStorage.setItem(`firebase:authUser:${apiKey}:[DEFAULT]`, JSON.stringify({
  uid, email, emailVerified: true, isAnonymous: false, providerData: [{ providerId: "password", uid: email, email }],
  stsTokenManager: { refreshToken: "fixture", accessToken: token, expirationTime: 4102444800000 }, apiKey, appName: "[DEFAULT]",
})), { apiKey, uid, email, token });

async function capture(page, address, selector, file) {
  await page.goto(base + address, { waitUntil: "domcontentloaded" });
  const paper = page.locator(selector).first();
  await paper.waitFor({ state: "visible", timeout: 12000 });
  await page.evaluate(async () => { await document.fonts.ready; await Promise.all([...document.images].map((image) => image.decode().catch(() => {}))); });
  // The site header is fixed over the page; the sample shows the document only.
  await page.addStyleTag({ content: "header:not(article header), .no-print { display: none !important }" });
  const image = sharp(await paper.screenshot());
  const { width, height } = await image.metadata();
  // First A4 page of the document.
  const info = await image.extract({ left: 0, top: 0, width, height: Math.min(height, Math.round(width * 297 / 210)) }).resize({ width: 720 }).webp({ quality: 80 }).toFile(file);
  console.log(path.basename(file), info.width, info.height, info.size);
}

const shareTarget = path.join(root, "public/images/og/courses");
const certificateSource = (slug) => "public/images/" + ({ "dui-prevention": "수료증 최신샘플.png", "legal-compliance-awareness": "준법의식교육수료증.png" }[slug] ?? `certificate-samples/${slug}.png`);

async function shareImage(page, course) {
  const certificate = `data:image/png;base64,${fs.readFileSync(path.join(root, certificateSource(course.slug))).toString("base64")}`;
  const logo = `data:image/png;base64,${fs.readFileSync(path.join(root, "public/images/brand/logo-512.png")).toString("base64")}`;
  const font = `data:font/ttf;base64,${fs.readFileSync(path.join(root, "public/fonts/NanumGothic-Regular.ttf")).toString("base64")}`;
  await page.setContent(`<style>@font-face{font-family:N;src:url(${font})}
    body{position:relative;overflow:hidden;width:1200px;height:630px;margin:0;background:#0B1731;color:#fff;font-family:N;word-break:keep-all}
    div{position:absolute;top:72px;left:72px;width:690px}p{margin:0;font-size:38px}p:first-child{display:flex;align-items:center;gap:20px;-webkit-text-stroke:1px #fff}p img{width:80px;border-radius:50%;background:#fff}
    h1{margin:64px 0 32px;font-size:${course.title.length > 16 ? 64 : 76}px;line-height:1.28;letter-spacing:-3px;-webkit-text-stroke:2px #fff;text-wrap:balance}p:last-child{color:#FBBF23;font-size:42px;-webkit-text-stroke:1px #FBBF23}
    body>img{position:absolute;top:76px;right:76px;width:330px;border-radius:8px;transform:rotate(4deg);box-shadow:0 20px 50px #0008}</style>
    <div><p><img src="${logo}">리셋 재범방지교육센터</p><h1>${course.title}</h1><p>온라인 과정, 수료증 발급</p></div><img src="${certificate}">`);
  await page.evaluate(async () => { await document.fonts.load("20px N"); await Promise.all([...document.images].map((image) => image.decode())); });
  const file = path.join(shareTarget, `${course.slug}.png`);
  const info = await sharp(await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } })).png({ palette: true, quality: 90 }).toFile(file);
  console.log("og", path.basename(file), info.size);
}

fs.mkdirSync(target, { recursive: true });
fs.mkdirSync(shareTarget, { recursive: true });
const only = process.argv.slice(2);
const courses = platformCourseCategories.filter((course) => !only.length || only.includes(course.slug));
for (const { slug } of courses) {
  await sharp(path.join(root, certificateSource(slug))).resize({ width: 480 }).webp({ quality: 80 }).toFile(path.join(target, `${slug}-certificate.webp`));
}
const jobs = courses.flatMap((course) => {
  const documents = getPreventionDocumentsForCourse(course.id);
  const written = (kind, name) => [`/prevention-documents/?type=${documents.find((item) => item.kind === kind).id}&courseId=${course.basicProductId}`, "article.document-paper", `${course.slug}-${name}.webp`];
  return [
    written("prevention-plan", "plan"),
    written("action-plan", "action"),
    [`/certificate/?courseId=${course.advancedProductId}&documentType=cbt-detail`, "section.certificate-print-root", `${course.slug}-detail.webp`],
  ];
});
const shares = [...courses];
await Promise.all([0, 1].map(async () => {
  const page = await context.newPage();
  for (let course; (course = shares.shift());) await shareImage(page, course);
  for (let job; (job = jobs.shift());) await capture(page, job[0], job[1], path.join(target, job[2]));
}));
await browser.close();
server.close();
