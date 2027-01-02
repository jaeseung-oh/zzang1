#!/usr/bin/env node
// Share image of each page people search for (lib/seo/share-image.ts shareCard): the page topic in large
// letters under the logo. Everything stays inside the middle 560px of 1200x630, so the square crop that
// Naver and messengers make never cuts a letter.
// Usage: RESETEDU_CHROMIUM=/path/to/chromium node scripts/build-share-cards.mjs [name ...]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = path.join(root, "public/images/og/cards");
const base64 = (file) => fs.readFileSync(path.join(root, file)).toString("base64");

// Page name (course slug or page) and its lines: topic in white, kind of page in yellow.
export const cards = {
  "dui-prevention": ["음주운전", "재범방지교육"],
  "fraud-prevention": ["사기", "재범방지교육"],
  "violence-prevention": ["폭력범죄", "재범방지교육"],
  "gambling-relapse-prevention": ["도박중독", "재발방지교육"],
  "sexual-offense-prevention": ["성범죄", "재범방지교육"],
  "prostitution-prevention": ["성매매", "재범방지교육"],
  "drug-addiction-relapse-prevention": ["마약중독", "재범방지교육"],
  "digital-crime-prevention": ["디지털범죄", "재범방지교육"],
  "reckless-retaliatory-driving-prevention": ["난폭·보복운전", "재범방지교육"],
  "defamation-insult-prevention": ["악플·모욕", "명예훼손", "재범방지교육"],
  "unlicensed-driving-prevention": ["무면허운전", "재범방지교육"],
  "hangover-driving-prevention": ["숙취운전", "재발방지교육"],
  "voice-phishing-prevention": ["보이스피싱", "재범방지교육"],
  "digital-sexual-crime-prevention": ["디지털성범죄", "재범방지교육"],
  "legal-compliance-awareness": ["준법의식", "교육"],
  "obstruction-public-duty-prevention": ["공무집행방해", "재범방지교육"],
  "gambling-venue-prevention": ["도박장개설", "재범방지교육"],
  "corporate-crime-prevention": ["기업범죄", "재범방지교육"],
  "property-crime-prevention": ["재산범죄", "재범방지교육"],
  "school-violence-prevention": ["학교폭력", "재발방지교육"],
  "domestic-violence-prevention": ["가정폭력", "재발방지교육"],
  "courses": ["사건유형별", "재범방지교육"],
  "prison-education": ["수용자", "재범방지교육"],
  "family-education": ["가족참여형", "재범방지교육"],
  "education-certificates": ["재범방지교육", "수료증"],
  "prevention-plan": ["재발방지계획서", "작성방법"],
  "reflection-letter": ["반성문", "작성방법"],
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(target, { recursive: true });
  const only = process.argv.slice(2);
  const browser = await chromium.launch({ executablePath: process.env.RESETEDU_CHROMIUM || undefined, args: ["--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const [name, lines] of Object.entries(cards)) {
    if (only.length && !only.includes(name)) continue;
    await page.setContent(`<style>@font-face{font-family:N;src:url(data:font/ttf;base64,${base64("public/fonts/NanumGothic-Regular.ttf")})}
      body{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:26px;width:1200px;height:630px;margin:0;background:#0B1731;color:#fff;font-family:N;text-align:center}
      img{width:${lines.length > 2 ? 120 : 150}px;border-radius:50%;background:#fff}p{margin:0;line-height:1.16;letter-spacing:-.04em;white-space:nowrap;-webkit-text-stroke:.035em currentColor}p:last-child{color:#FBBF23}section{display:grid;gap:8px;justify-items:center}</style>
      <img src="data:image/png;base64,${base64("public/images/brand/logo-512.png")}"><section>${lines.map((line) => `<p>${line}</p>`).join("")}</section>`);
    await page.evaluate(async (limit) => {
      await document.fonts.load("20px N");
      await Promise.all([...document.images].map((image) => image.decode()));
      for (const line of document.querySelectorAll("p")) {
        line.style.fontSize = "100px";
        line.style.fontSize = Math.min(limit, 100 * 530 / line.getBoundingClientRect().width) + "px";
      }
    }, lines.length > 2 ? 112 : 136);
    const info = await sharp(await page.screenshot()).png({ palette: true, quality: 95 }).toFile(path.join(target, name + ".png"));
    console.log(name, info.size);
  }
  await browser.close();
}
