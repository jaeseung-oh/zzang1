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
  assert.equal((header.match(/src=\{headerLogoPath\}/g) || []).length, 2); // full header, and the logo-and-phone header of login and payment
  assert.doesNotMatch(header, /centerLogoPath/);
  assert.match(header, /alt="리셋 재범방지교육센터 로고" width=\{44\} height=\{44\}/);
  // The header style that keeps the logo's blend mode must cover the new file too.
  assert.match(read("app/components/account-bar.css"), /\.global-site-header img\[src="\/images\/thumbs\/resetedu-logo-96\.png"\]/);
});

test("home page and course icon images are small copies that exist, and their originals are kept", () => {
  const icons = [...new Set(["app/components/course-icon.tsx", "app/components/SealStamp.tsx"].map(read).join("\n").match(/\/images\/thumbs\/[A-Za-z0-9._-]+/g) || [])];
  assert.ok(icons.length >= 4, `found ${icons.length} thumbnail references`);
  const page = read("app/page.tsx");
  const samples = [...page.matchAll(/src: "(\/images\/home\/[^"]+)", original: "([^"]+)"/g)];
  assert.equal(samples.length, 5);
  for (const src of [...icons, ...samples.map((match) => match[1])]) {
    assert.ok(existsSync(publicFile(src)), `${src} exists`);
    assert.ok(statSync(publicFile(src)).size < 60 * 1024, `${src} is under 60KB`);
  }
  for (const [, , original] of samples) assert.ok(existsSync(publicFile(original)), `original ${original} is kept`);
  assert.ok(existsSync(publicFile("/images/brand/og-logo-v2.png")));
});
