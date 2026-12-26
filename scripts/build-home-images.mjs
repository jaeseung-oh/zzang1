// Home page copies of the sample documents, made from the original images (same content, WebP, smaller file).
// sample-daily-record.webp is a browser picture of images/document-samples/daily-reflection-sample.svg (sharp has no Korean font).
// Run again after replacing an original: node scripts/build-home-images.mjs
import sharp from "sharp";

const publicDir = new URL("../public/", import.meta.url);
const file = (path) => decodeURIComponent(new URL(path, publicDir).pathname);
const images = {
  "sample-certificate": "images/수료증 최신샘플.png",
  "sample-detail-record-v2": "images/course-samples/dui-prevention-detail.webp",
  "sample-prevention-plan": "재발방지계획서 최종.jpg",
  "sample-action-plan": "실천계획서 최종.jpg",
  "sample-pledge": "서약서 최종.jpg",
  "sample-cbt-certificate": "images/인지행동이수증 샘플.png",
  "sample-legal-compliance": "images/준법의식교육수료증.png",
  "sample-essay": "images/교육소감문.jpg",
  "sample-counseling-opinion": "images/심리상담의견서 샘플.png",
  "sample-petition": "images/기관탄원서 샘플.png",
  "prison-workbook": "images/수감자교육 워크북 표지.png",
};
for (const [name, source] of Object.entries(images)) {
  const info = await sharp(file(source)).resize({ width: 560, withoutEnlargement: true }).webp({ quality: 82 }).toFile(file(`images/home/${name}.webp`));
  console.log(name, info.width, info.height, info.size);
}
