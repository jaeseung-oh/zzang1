// Makes the small 16:9 column images used on the home page.
// Run after adding or replacing a cover: node scripts/build-column-thumbs.mjs
import { mkdirSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const covers = fileURLToPath(new URL("../public/images/columns/", import.meta.url));
mkdirSync(covers + "thumbs", { recursive: true });
for (const file of readdirSync(covers).filter((name) => name.endsWith(".webp"))) {
  await sharp(covers + file).resize(320, 180, { fit: "cover" }).webp({ quality: 82 }).toFile(covers + "thumbs/" + file);
}
