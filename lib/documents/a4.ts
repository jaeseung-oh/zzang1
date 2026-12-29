/**
 * One A4 layout for the screen, the printer and the PDF file: text is placed line by line in millimetres,
 * so all three show the same page. No browser or React code here.
 */
export type A4Op =
  | { kind: "text"; x: number; y: number; text: string; size: number; bold?: boolean; color: string }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number; width: number; color: string }
  | { kind: "rect"; x: number; y: number; w: number; h: number; fill?: string; stroke?: string; width?: number }
  | { kind: "image"; x: number; y: number; w: number; h: number; src: string };
export type A4Page = A4Op[];

export type A4Metrics = {
  /** Width in mm of one character at 1pt, or null when the document font has no such character. */
  charWidth: (char: string) => number | null;
};

export const A4 = { width: 210, height: 297, margin: 20 } as const;
export const PT = 0.352778;
const BLACK = "#000000";
const CONTENT = A4.width - A4.margin * 2;
/** Room for the date and signature; the block before them takes this as its `tail`, so they never stand alone on a page. */
export const SIGNATURE_HEIGHT = 27;

type TextStyle = { size?: number; bold?: boolean; color?: string; indent?: number; before?: number; after?: number; leading?: number; tail?: number };
type Column = { title?: string; width: number };
export type A4Cell = { text?: string; choice?: "" | "yes" | "no" };
type PaperOptions = { banner?: string; footer?: string };

export class A4Paper {
  pages: A4Page[] = [[]];
  /** Characters the font cannot draw (emoji, some Chinese characters). They are left out everywhere alike. */
  missing = new Set<string>();
  private y: number;
  private readonly top: number;
  private readonly bottom = A4.height - A4.margin;

  constructor(private metrics: A4Metrics, private options: PaperOptions = {}) {
    this.top = options.banner ? 25 : A4.margin;
    this.y = this.top;
  }

  private add(op: A4Op) { this.pages[this.pages.length - 1].push(op); }
  private newPage() { this.pages.push([]); this.y = this.top; }
  /** Starts a new page when the block does not fit in what is left of this one. */
  private need(height: number) { if (this.y + height > this.bottom + 0.01 && this.y > this.top) this.newPage(); }
  get left() { return this.bottom - this.y; }

  private clean(text: string) {
    let out = "";
    for (const char of text.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\t\u00a0\u3000]/g, " ").replace(/[\u200b-\u200f\ufe0e\ufe0f\ufeff]/g, "")) {
      if (char === "\n" || this.metrics.charWidth(char) !== null) out += char;
      else this.missing.add(char);
    }
    return out;
  }
  private width(text: string, size: number) {
    let width = 0;
    for (const char of text) width += this.metrics.charWidth(char) || 0;
    return width * size;
  }
  /** Breaks between words; a word longer than the line is broken inside. */
  private wrap(text: string, max: number, size: number) {
    const lines: string[] = [];
    for (const paragraph of this.clean(text).split("\n")) {
      let line = "";
      for (const word of paragraph.split(" ")) {
        const next = line ? line + " " + word : word;
        if (this.width(next, size) <= max) { line = next; continue; }
        if (line) lines.push(line);
        line = "";
        for (const char of word) {
          if (line && this.width(line + char, size) > max) { lines.push(line); line = ""; }
          line += char;
        }
      }
      lines.push(line);
    }
    return lines;
  }
  private put(text: string, x: number, baseline: number, size: number, style: { bold?: boolean; color?: string } = {}) {
    if (text.trim()) this.add({ kind: "text", x, y: baseline, text, size, bold: style.bold, color: style.color || BLACK });
  }
  private rule(x1: number, y1: number, x2: number, y2: number, width = 0.2, color = BLACK) { this.add({ kind: "line", x1, y1, x2, y2, width, color }); }

  gap(height: number) { this.y += height; }

  letterhead(name: string, logo: string) {
    this.add({ kind: "image", x: A4.margin, y: this.y - 1, w: 9, h: 9, src: logo });
    this.put(name, A4.margin + 11, this.y + 5, 10, { bold: true, color: "#1e3550" });
    this.y += 11;
  }

  title(text: string, color = BLACK) {
    let size = 20;
    const clean = this.clean(text);
    while (this.width(clean, size) > CONTENT && size > 13) size -= 0.5;
    for (const line of this.wrap(clean, CONTENT, size)) {
      this.put(line, A4.margin + (CONTENT - this.width(line, size)) / 2, this.y + size * PT, size, { bold: true, color });
      this.y += size * PT * 1.45;
    }
    this.y += 5;
  }

  /** Name and birth date. Empty values stay empty, to be written by hand. */
  identity(rows: [string, string][][]) {
    const size = 11.5;
    const line = size * PT * 1.45;
    const label = 25;
    const half = CONTENT / 2;
    const cells = rows.map((row) => row.map(([name, value]) => ({ name, lines: this.wrap(value, half - label - 6, size) })));
    const heights = cells.map((row) => Math.max(10, ...row.map((cell) => cell.lines.length * line + 4)));
    this.need(heights.reduce((sum, height) => sum + height, 0));
    cells.forEach((row, index) => {
      const height = heights[index];
      this.add({ kind: "rect", x: A4.margin, y: this.y, w: CONTENT, h: height, stroke: BLACK, width: 0.25 });
      row.forEach((cell, column) => {
        const x = A4.margin + column * half;
        if (column) this.rule(x, this.y, x, this.y + height, 0.25);
        this.rule(x + label, this.y, x + label, this.y + height, 0.25);
        this.put(cell.name, x + 3, this.y + height / 2 + size * PT * 0.35, size, { bold: true });
        const start = this.y + (height - cell.lines.length * line) / 2 + line * 0.72;
        cell.lines.forEach((text, at) => this.put(text, x + label + 3, start + at * line, size));
      });
      this.y += height;
    });
    this.y += 6;
  }

  heading(text: string, color = BLACK, keep = 18) {
    const size = 13;
    const lines = this.wrap(text, CONTENT, size);
    const line = size * PT * 1.5;
    this.need(3 + lines.length * line + keep);
    if (this.y > this.top) this.y += 3;
    for (const value of lines) { this.put(value, A4.margin, this.y + line * 0.75, size, { bold: true, color }); this.y += line; }
    this.y += 1.5;
  }

  /** Runs over to the next page between lines, never with a single line left behind. */
  text(text: string, { size = 11.5, bold, color, indent = 0, before = 0, after = 2.5, leading = 1.7, tail = 0 }: TextStyle = {}, marker = "") {
    const line = size * PT * leading;
    const lines = this.wrap(text, CONTENT - indent, size);
    this.y += before;
    lines.forEach((value, index) => {
      const rest = lines.length - index;
      const end = tail ? after + tail : 0;
      this.need(rest === 2 ? line * 2 + end : rest === 1 ? (lines.length === 1 ? line + end : line) : index === 0 ? line * 2 : line);
      if (index === 0 && marker) this.put(marker, A4.margin + Math.max(0, indent - 7), this.y + line * 0.7, size, { bold, color });
      this.put(value, A4.margin + indent, this.y + line * 0.7, size, { bold, color });
      this.y += line;
    });
    this.y += after;
  }

  /** A shaded note of the reference paper. */
  note(title: string, text: string) {
    const size = 10;
    const line = size * PT * 1.65;
    const lines = [...(title ? [{ text: title, bold: true }] : []), ...this.wrap(text, CONTENT - 9, size).map((value) => ({ text: value, bold: false }))];
    this.need(Math.min(lines.length, 3) * line + 4);
    const pad = () => { this.add({ kind: "rect", x: A4.margin, y: this.y, w: CONTENT, h: 2, fill: "#f0f3f7" }); this.add({ kind: "rect", x: A4.margin, y: this.y, w: 0.8, h: 2, fill: "#516880" }); this.y += 2; };
    pad();
    for (const value of lines) {
      this.need(line);
      this.add({ kind: "rect", x: A4.margin, y: this.y, w: CONTENT, h: line + 0.05, fill: "#f0f3f7" });
      this.add({ kind: "rect", x: A4.margin, y: this.y, w: 0.8, h: line + 0.05, fill: "#516880" });
      this.put(value.text, A4.margin + 4.5, this.y + line * 0.72, size, { bold: value.bold, color: "#27374a" });
      this.y += line;
    }
    if (this.y + 2 <= this.bottom) pad();
    this.y += 4;
  }

  /** Ruled lines to write on by hand. */
  ruled(count: number, spacing = 9.5) {
    for (let index = 0; index < count; index += 1) {
      this.need(spacing);
      this.y += spacing;
      this.rule(A4.margin, this.y, A4.margin + CONTENT, this.y, 0.2, "#555555");
    }
    this.y += 3;
  }

  /** Stays on one page when a page can hold it; a longer one breaks only between rows, with its headings repeated. */
  table(columns: Column[], rows: A4Cell[][], size = 11) {
    const line = size * PT * 1.45;
    const scale = CONTENT / columns.reduce((sum, column) => sum + column.width, 0);
    const widths = columns.map((column) => column.width * scale);
    const laid = rows.map((row) => row.map((cell, index) => this.wrap(cell.text || "", widths[index] - 5, size)));
    const heights = laid.map((row) => Math.max(11, ...row.map((lines) => lines.length * line + 4.5)));
    const head = columns.some((column) => column.title) ? 9 : 0;
    const total = head + heights.reduce((sum, height) => sum + height, 0);
    this.need(Math.min(total, this.bottom - this.top));
    const frame = (height: number) => {
      this.add({ kind: "rect", x: A4.margin, y: this.y, w: CONTENT, h: height, stroke: BLACK, width: 0.25 });
      let x: number = A4.margin;
      widths.slice(0, -1).forEach((width) => { x += width; this.rule(x, this.y, x, this.y + height, 0.25); });
    };
    const header = () => {
      if (!head) return;
      frame(head);
      let x: number = A4.margin;
      columns.forEach((column, index) => {
        const title = column.title || "";
        this.put(title, x + (widths[index] - this.width(title, size)) / 2, this.y + head / 2 + size * PT * 0.35, size, { bold: true });
        x += widths[index];
      });
      this.y += head;
    };
    header();
    rows.forEach((row, at) => {
      const height = heights[at];
      if (this.y + height > this.bottom + 0.01) { this.newPage(); header(); }
      frame(height);
      let x: number = A4.margin;
      row.forEach((cell, index) => {
        if (cell.choice !== undefined) this.choice(x, widths[index], this.y + height / 2, cell.choice, size);
        else {
          const lines = laid[at][index];
          const start = this.y + (height - lines.length * line) / 2 + line * 0.72;
          lines.forEach((text, order) => this.put(text, x + 2.5, start + order * line, size));
        }
        x += widths[index];
      });
      this.y += height;
    });
    this.y += 4;
  }
  private choice(x: number, width: number, middle: number, value: "" | "yes" | "no", size: number) {
    const box = 3.6;
    const parts = [["yes", "예"], ["no", "아니오"]] as const;
    const widths = parts.map(([, label]) => box + 1.4 + this.width(label, size));
    let at = x + (width - widths[0] - widths[1] - 4) / 2;
    parts.forEach(([id, label], index) => {
      this.add({ kind: "rect", x: at, y: middle - box / 2, w: box, h: box, stroke: BLACK, width: 0.25 });
      if (value === id) {
        this.rule(at + 0.7, middle, at + 1.5, middle + 1.1, 0.5);
        this.rule(at + 1.5, middle + 1.1, at + 3, middle - 1.2, 0.5);
      }
      this.put(label, at + box + 1.4, middle + size * PT * 0.35, size);
      at += widths[index] + 4;
    });
  }

  /** Date and signature, always empty and always together on one page. */
  signature(role = "작성자") {
    const size = 12;
    this.need(SIGNATURE_HEIGHT);
    this.y += 9;
    const date = "작성일: 20      년      월      일";
    this.put(date, A4.margin + (CONTENT - this.width(date, size)) / 2, this.y, size);
    this.y += 13;
    const start = A4.margin + CONTENT / 2 - 35;
    const label = role + ":";
    this.put(label, start, this.y, size);
    const from = start + this.width(label, size) + 2;
    this.rule(from, this.y + 1.2, from + 42, this.y + 1.2, 0.2);
    this.put("(서명)", from + 44, this.y, size);
    this.y += 5;
  }

  finish(): A4Page[] {
    const total = this.pages.length;
    return this.pages.map((page, index) => {
      const marks: A4Page = [];
      const center = (text: string, y: number, size: number, style: { bold?: boolean; color?: string } = {}) => marks.push({ kind: "text", text, size, x: (A4.width - this.width(text, size)) / 2, y, bold: style.bold, color: style.color || BLACK });
      if (this.options.banner) {
        const width = this.width(this.options.banner, 12) + 12;
        marks.push({ kind: "rect", x: (A4.width - width) / 2, y: 9, w: width, h: 9, stroke: "#b42318", width: 0.5 });
        center(this.options.banner, 15.1, 12, { bold: true, color: "#b42318" });
      }
      if (this.options.footer) marks.push({ kind: "text", text: this.options.footer, size: 9, x: A4.margin, y: 287, color: "#555555" });
      if (total > 1) center(`${index + 1} / ${total}`, 287, 10);
      return [...page, ...marks];
    });
  }
}
