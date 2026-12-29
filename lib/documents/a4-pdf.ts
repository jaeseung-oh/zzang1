import { jsPDF } from "jspdf";
import { A4, PT, type A4Metrics, type A4Page } from "./a4";

export const DOCUMENT_FONT = "ResetDocument";
export type DocumentFont = A4Metrics & { base64: string };

function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  return btoa(binary);
}

function newPdf(base64: string) {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  pdf.addFileToVFS("document.ttf", base64);
  pdf.addFont("document.ttf", DOCUMENT_FONT, "normal");
  pdf.setFont(DOCUMENT_FONT, "normal");
  return pdf;
}

/** Reads the font file once; the same widths place the text on the screen, on paper and in the file. */
export function readDocumentFont(bytes: Uint8Array): DocumentFont {
  const base64 = toBase64(bytes);
  const pdf = newPdf(base64);
  const { metadata } = pdf.getFont() as unknown as { metadata: { characterToGlyph: (code: number) => number } };
  pdf.setFontSize(100);
  const widths = new Map<string, number | null>();
  const charWidth = (char: string) => {
    let width = widths.get(char);
    if (width === undefined) {
      const code = char.codePointAt(0) || 0;
      width = code > 0xffff || code < 32 || !metadata.characterToGlyph(code) ? null : pdf.getTextWidth(char) / 100;
      widths.set(char, width);
    }
    return width;
  };
  return { base64, charWidth };
}

let loading: Promise<DocumentFont> | null = null;
export function loadDocumentFont() {
  loading ||= (async () => {
    const response = await fetch(new URL("../../public/fonts/NanumGothic-Regular.ttf", import.meta.url));
    if (!response.ok) throw new Error("서류 글꼴을 불러오지 못했습니다.");
    const buffer = await response.arrayBuffer();
    const face = await new FontFace(DOCUMENT_FONT, buffer.slice(0)).load();
    document.fonts.add(face);
    return readDocumentFont(new Uint8Array(buffer));
  })().catch((error) => { loading = null; throw error; });
  return loading;
}

/** Made on the member's own device: text with the font inside, nothing is sent anywhere. */
export function createA4Pdf(font: DocumentFont, pages: A4Page[], images: Record<string, string> = {}) {
  const pdf = newPdf(font.base64);
  pages.forEach((page, index) => {
    if (index) pdf.addPage("a4", "portrait");
    for (const op of page) {
      if (op.kind === "text") {
        pdf.setFontSize(op.size);
        pdf.setTextColor(op.color);
        if (op.bold) { pdf.setDrawColor(op.color); pdf.setLineWidth(op.size * PT * 0.035); }
        pdf.text(op.text, op.x, op.y, op.bold ? { renderingMode: "fillThenStroke" } : { renderingMode: "fill" });
      } else if (op.kind === "line") {
        pdf.setDrawColor(op.color); pdf.setLineWidth(op.width); pdf.line(op.x1, op.y1, op.x2, op.y2);
      } else if (op.kind === "rect") {
        if (op.fill) pdf.setFillColor(op.fill);
        if (op.stroke) { pdf.setDrawColor(op.stroke); pdf.setLineWidth(op.width || 0.2); }
        pdf.rect(op.x, op.y, op.w, op.h, op.fill && op.stroke ? "FD" : op.fill ? "F" : "S");
      } else if (images[op.src]) pdf.addImage(images[op.src], "PNG", op.x, op.y, op.w, op.h, undefined, "FAST");
    }
  });
  if (pages.length === 0) throw new Error(`A4 ${A4.width}x${A4.height}: no pages`);
  return new Blob([pdf.output("arraybuffer")], { type: "application/pdf" });
}

export async function loadPngDataUrl(src: string) {
  const response = await fetch(src);
  if (!response.ok) throw new Error("로고를 불러오지 못했습니다.");
  return "data:image/png;base64," + toBase64(new Uint8Array(await response.arrayBuffer()));
}
