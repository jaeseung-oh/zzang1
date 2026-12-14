import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const publicFile = (src) => new URL(`../public${decodeURIComponent(src)}`, import.meta.url);

test("site header loads the 96px logo copy, documents keep the full watermark", () => {
  const header = read("app/components/global-site-header.tsx");
  const seal = read("app/components/SealStamp.tsx");
  assert.match(seal, /export const centerLogoPath = "\/images\/resetedu-document-watermark\.png";/);
  assert.match(seal, /export const headerLogoPath = "\/images\/thumbs\/resetedu-logo-96\.png";/);
  assert.equal((header.match(/src=\{headerLogoPath\}/g) || []).length, 2);
  assert.doesNotMatch(header, /centerLogoPath/);
  assert.match(header, /alt="리셋 재범방지교육센터 로고" width=\{30\} height=\{30\}/);
  assert.match(header, /alt="리셋 재범방지교육센터 로고" width=\{40\} height=\{40\}/);
  // The header style that keeps the logo's blend mode must cover the new file too.
  assert.match(read("app/components/account-bar.css"), /\.global-site-header img\[src="\/images\/thumbs\/resetedu-logo-96\.png"\]/);
});

test("every /images/thumbs/ file referenced by the home page exists and stays small", () => {
  const sources = ["app/page.tsx", "app/components/mobile-course-grid.tsx", "app/components/SealStamp.tsx"].map(read).join("\n");
  const refs = [...new Set(sources.match(/\/images\/thumbs\/[A-Za-z0-9._-]+/g) || [])];
  assert.ok(refs.length >= 13, `found ${refs.length} thumbnail references`);
  for (const ref of refs) {
    const file = publicFile(ref);
    assert.ok(existsSync(file), `${ref} exists`);
    assert.ok(statSync(file).size < 60 * 1024, `${ref} is under 60KB`);
  }
});

test("home page icons no longer point at the 1254px originals", () => {
  const home = read("app/page.tsx");
  assert.match(home, /src=\{courseIconSrc\(visual\.imageSrc\)\}/);
  assert.doesNotMatch(home, /src=\{visual\.imageSrc\}/);
  assert.doesNotMatch(home, /src="\/images\/%EC%88%98%EA%B0%90%EC%9E%90%EA%B5%90%EC%9C%A1icon\.png"/);
  assert.doesNotMatch(home, /src="\/images\/%EB%A6%AC%EC%85%8B%EC%97%90%EB%93%80%EC%84%BC%ED%84%B0%20%EB%A1%9C%EA%B3%A0%EB%A7%8C1\.png"/);
  const map = home.slice(home.indexOf("const courseIconThumbs"), home.indexOf("function courseIconSrc"));
  for (const [, original] of map.matchAll(/"(\/images\/[^"]+)": "\/images\/thumbs\//g)) {
    assert.ok(existsSync(publicFile(original)), `original ${original} is kept`);
    assert.ok(home.includes(`imageSrc: "${original}"`) || home.includes(`"${original}",`) || home.includes(`\n      "${original}"`), `${original} is still a course visual`);
  }
});
