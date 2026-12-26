// Home page copies of the sample documents, made from the original images (same content, WebP, smaller file).
// Run again after replacing an original: node scripts/build-home-images.mjs
import sharp from "sharp";

const publicDir = new URL("../public/", import.meta.url);
const file = (path) => decodeURIComponent(new URL(path, publicDir).pathname);
const images = {
  "sample-certificate": "images/수료증 최신샘플.png",
  "sample-detail-record": "images/교육이수상세내역서.jpg",
  "sample-prevention-plan": "재발방지계획서 최종.jpg",
  "sample-action-plan": "실천계획서 최종.jpg",
  "prison-workbook": "images/수감자교육 워크북 표지.png",
};
for (const [name, source] of Object.entries(images)) {
  const info = await sharp(file(source)).resize({ width: 560, withoutEnlargement: true }).webp({ quality: 82 }).toFile(file(`images/home/${name}.webp`));
  console.log(name, info.width, info.height, info.size);
}
