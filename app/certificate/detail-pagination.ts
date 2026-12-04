import type { CompletionDetailSection } from "@/lib/course/completion-detail-content";

export type DetailBlock = {
  kind: "heading" | "paragraph" | "bullet" | "bullet-continuation";
  text: string;
};

type DetailUnit = { heading?: DetailBlock; body?: DetailBlock };

type DetailLayout = {
  firstHeight: number;
  continuationHeight: number;
  footerHeight: number;
  lineHeight: number;
  measure: (block: DetailBlock) => number;
};

export function paginateDetail(
  sections: CompletionDetailSection[],
  bullets: boolean,
  { firstHeight, continuationHeight, footerHeight, lineHeight, measure }: DetailLayout,
): DetailBlock[][] {
  const units: DetailUnit[] = [];
  for (const section of sections) {
    const heading = section.heading ? { kind: "heading" as const, text: section.heading } : undefined;
    const paragraphs = section.paragraphs.filter((text) => text.trim());
    if (!paragraphs.length && heading) units.push({ heading });
    for (const [index, text] of paragraphs.entries()) {
      units.push({
        heading: index === 0 ? heading : undefined,
        body: { kind: bullets ? "bullet" : "paragraph", text },
      });
    }
  }

  const height = ({ heading, body }: DetailUnit) => (heading ? measure(heading) : 0) + (body ? measure(body) : 0);
  const blocks = ({ heading, body }: DetailUnit) => [heading, body].filter((block): block is DetailBlock => Boolean(block));
  const pages: DetailBlock[][] = [];
  let index = 0;

  while (index < units.length) {
    const capacity = (pages.length === 0 ? firstHeight : continuationHeight) - 2;
    const rest = units.slice(index);
    if (rest.reduce((total, unit) => total + height(unit), 0) + footerHeight <= capacity) {
      pages.push(rest.flatMap(blocks));
      break;
    }

    const page: DetailBlock[] = [];
    let space = capacity;
    while (index < units.length) {
      const unit = units[index];
      const unitHeight = height(unit);
      const last = index === units.length - 1;
      if (unitHeight + (last ? footerHeight : 0) <= space) {
        page.push(...blocks(unit));
        space -= unitHeight;
        index++;
        continue;
      }

      const headingHeight = unit.heading ? measure(unit.heading) : 0;
      const split = unit.body && splitParagraph(unit.body, space - headingHeight, lineHeight, measure);
      if (split) {
        if (unit.heading) page.push(unit.heading);
        page.push(split[0]);
        units[index] = { body: split[1] };
      } else if (!page.length) {
        if (last && pages.length === 0 && unitHeight + footerHeight <= continuationHeight - 2) {
          // The first page can carry the identification tables while the next keeps this item and the issue block together.
          pages.push([]);
          break;
        }
        // A very long unbroken item still needs to make progress on an empty sheet.
        const emergency = unit.body && unitHeight > space && splitParagraph(unit.body, space - headingHeight, 0, measure);
        if (emergency) {
          if (unit.heading) page.push(unit.heading);
          page.push(emergency[0]);
          units[index] = { body: emergency[1] };
        } else {
          page.push(...blocks(unit));
          index++;
        }
      }
      break;
    }

    if (page.length) pages.push(page);
    if (index === units.length) pages.push([]);
  }

  return pages.length ? pages : [[]];
}

function splitParagraph(
  block: DetailBlock,
  available: number,
  lineHeight: number,
  measure: (block: DetailBlock) => number,
): [DetailBlock, DetailBlock] | null {
  const continuation = { ...block, kind: block.kind === "bullet" ? "bullet-continuation" as const : block.kind };
  const minStart = measure({ ...block, text: "가" }) + 2 * lineHeight - 0.5;
  const minEnd = measure({ ...continuation, text: "가" }) + 2 * lineHeight - 0.5;
  if (available < minStart) return null;

  const words = Array.from(block.text.matchAll(/\s+(?=\S)/gu), (match) => match.index);
  const breaks = words.length ? words : Array.from(new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(block.text), (part) => part.index).slice(1);
  let low = 0;
  let high = breaks.length - 1;
  let fit: [DetailBlock, DetailBlock] | null = null;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const boundary = breaks[middle];
    const head = { ...block, text: block.text.slice(0, boundary) };
    const tail = { ...continuation, text: block.text.slice(boundary) };
    const headHeight = measure(head);
    const tailHeight = measure(tail);
    if (headHeight > available || tailHeight < minEnd) {
      high = middle - 1;
    } else {
      if (headHeight >= minStart) fit = [head, tail];
      low = middle + 1;
    }
  }
  return fit;
}
