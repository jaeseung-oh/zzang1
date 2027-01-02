import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";
import { addShareImage, shareImageTags } from "../releases/home-cards/share-image.mjs";
import { cards } from "../scripts/build-share-cards.mjs";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");

test("the share image is a 1200x630 PNG whose drawing stays inside the centred 500x500", async () => {
  const { data, info } = await sharp(new URL("../public/images/brand/og-logo-v2.png", import.meta.url).pathname).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height], [1200, 630]);
  let left = 1200, right = 0, top = 630, bottom = 0;
  for (let y = 0; y < 630; y++) for (let x = 0; x < 1200; x++) {
    const at = (y * 1200 + x) * info.channels;
    if (Math.min(data[at], data[at + 1], data[at + 2]) > 235) continue;
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  assert.ok(left >= 350 && right < 850 && top >= 65 && bottom < 565, [left, right, top, bottom].join());
  assert.ok(right - left > 400 && bottom - top > 400, "the logo is large enough to recognise");
});

test("every share card is 1200x630 and keeps its picture inside the middle square", async () => {
  const names = Object.keys(cards);
  for (const slug of [...read("lib/course/platform-courses.ts").matchAll(/^\s+slug: "([^"]+)"/gm)].map((match) => match[1])) assert.ok(names.includes(slug), `card for ${slug}`);
  await Promise.all(names.map(async (name) => {
    const { data, info } = await sharp(new URL(`../public/images/og/cards/${name}.png`, import.meta.url).pathname).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.deepEqual([info.width, info.height], [1200, 630], name);
    for (let y = 0; y < 630; y++) for (let x = 0; x < 1200; x++) {
      if (x >= 320 && x < 880) continue;
      const at = (y * 1200 + x) * info.channels;
      if (Math.abs(data[at] - 11) + Math.abs(data[at + 1] - 23) + Math.abs(data[at + 2] - 49) > 24) assert.fail(`${name} draws at ${x},${y}, outside the middle square`);
    }
  }));
});

test("every Open Graph and Twitter block names one share image", () => {
  const pages = readdirSync(new URL("../app", import.meta.url), { recursive: true }).filter((file) => /\.tsx?$/.test(file)).map((file) => "app/" + file);
  for (const file of [...pages, "lib/seo/page-metadata.ts"]) {
    assert.doesNotMatch(file, /(opengraph|twitter)-image/, file);
    const source = read(file);
    assert.equal((source.match(/images: \[/g) || []).length, (source.match(/openGraph: \{|twitter: \{/g) || []).length, file);
  }
  // Two tags with the same rel can keep Naver from using the favicon.
  assert.doesNotMatch(read("app/layout.tsx"), /\bicons:/);
});

test("the router gives the pinned prison page one share image", () => {
  const handlers = new Map();
  const rewriter = { on(selector, handler) { handlers.set(selector, handler); return this; } };
  addShareImage(rewriter);
  assert.deepEqual([...handlers.keys()], ['meta[property^="og:image"]', 'meta[name="twitter:card"]', 'meta[name^="twitter:image"]', "head"]);
  assert.equal(shareImageTags.match(/property="og:image"/g).length, 1);
  assert.equal(shareImageTags.match(/"https:\/\/resetedu\.kr\/images\/og\/cards\/prison-education\.png"/g).length, 2);
  assert.match(read("releases/home-cards/worker.js"), /url\.pathname === "\/prison-education\/" \? addShareImage\(rewriter\) : rewriter/);
});
