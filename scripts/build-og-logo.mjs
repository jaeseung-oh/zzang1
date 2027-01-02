#!/usr/bin/env node
// Builds the one share image every public page uses (lib/seo/share-image.ts):
// the existing logo, unchanged, centred in 500x500 on a plain 1200x630 background,
// so a square crop (Naver search results) still shows the whole logo and no cut-off text.
// Usage: node scripts/build-og-logo.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const background = "#fdfefe"; // the plain colour already around the logo in its file
const logo = await sharp(path.join(root, "public/images/brand/logo-512.png"))
  .trim({ threshold: 12 })
  .resize(500, 500, { fit: "inside", kernel: "lanczos3" })
  .toBuffer();
const info = await sharp({ create: { width: 1200, height: 630, channels: 3, background } })
  .composite([{ input: logo, gravity: "centre" }])
  .png()
  .toFile(path.join(root, "public/images/brand/og-logo-v2.png"));
console.log(info.width, info.height, info.size);
