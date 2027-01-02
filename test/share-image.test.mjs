import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import sharp from "sharp";
import { addShareImage, shareImageTags } from "../releases/home-cards/share-image.mjs";

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const url = "https://resetedu.kr/images/brand/og-logo-v2.png";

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

test("every Open Graph and Twitter block uses the one share image", () => {
  assert.ok(read("lib/seo/share-image.ts").includes(url));
  const pages = readdirSync(new URL("../app", import.meta.url), { recursive: true }).filter((file) => /\.tsx?$/.test(file)).map((file) => "app/" + file);
  for (const file of [...pages, "lib/seo/page-metadata.ts"]) {
    assert.doesNotMatch(file, /(opengraph|twitter)-image/, file);
    const source = read(file);
    const blocks = (source.match(/openGraph: \{|twitter: \{/g) || []).length;
    const images = (source.match(/images: \[shareImage\]/g) || []).length;
    assert.equal(images, blocks, file);
  }
});

test("the router gives the pinned prison page the same single share image", () => {
  const handlers = new Map();
  const rewriter = { on(selector, handler) { handlers.set(selector, handler); return this; } };
  addShareImage(rewriter);
  assert.deepEqual([...handlers.keys()], ['meta[property^="og:image"]', 'meta[name="twitter:card"]', 'meta[name^="twitter:image"]', "head"]);
  assert.equal(shareImageTags.match(/property="og:image"/g).length, 1);
  assert.ok(shareImageTags.includes(`property="og:image" content="${url}"`) && shareImageTags.includes(`name="twitter:image" content="${url}"`));
  assert.match(read("releases/home-cards/worker.js"), /url\.pathname === "\/prison-education\/" \? addShareImage\(rewriter\) : rewriter/);
});
