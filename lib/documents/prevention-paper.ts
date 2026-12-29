import type { PreventionDocumentCategory, PreventionDocumentIdentity } from "@/lib/course/prevention-documents";
import { courseWritingMaterials } from "@/lib/course/course-writing-materials";
import { getHandwritingGuidance, splitWritingExample } from "@/lib/course/handwriting-guidance";
import { newCourseDocumentBodies } from "@/lib/course/new-course-document-fulltext";
import { exampleNotice, getDocumentContent, type BasicPreventionDocumentKind } from "@/lib/course/prevention-document-packs";
import { fullPreventionPlanBodies } from "@/lib/course/prevention-plan-fulltext";
import { planQuestions, submissionForms } from "@/lib/course/submission-forms";
import { A4Paper, SIGNATURE_HEIGHT as tail, type A4Metrics, type A4Page } from "./a4";

export const REFERENCE_BANNER = "참고용 · 제출하지 마세요";
const CENTER = "리셋재범방지교육센터";
const NAVY = "#1e3550";

export type FormKind = BasicPreventionDocumentKind;
export type FormInput = {
  name: string;
  birthDate: string;
  /** Prevention plan: answers to the three questions, in their order. */
  answers: string[];
  /** Action plan: one entry per check item. */
  checks: { done: "" | "yes" | "no"; note: string }[];
  extra: string;
  /** Pledge: three ruled lines for a promise in the member's own hand. */
  promiseLines: boolean;
};
export type FormPaper = { pages: A4Page[]; missing: string[] };

export const formFileNames: Record<FormKind, string> = {
  "prevention-plan": "재발방지계획서",
  "action-plan": "실천계획서",
  pledge: "재발방지서약서",
};

export function isFormKind(kind: string): kind is FormKind {
  return kind in formFileNames;
}

/** The form that is handed in. Whatever the member left empty stays empty or becomes ruled lines. */
export function buildSubmission(metrics: A4Metrics, category: PreventionDocumentCategory, kind: FormKind, title: string, input: FormInput): FormPaper {
  const paper = new A4Paper(metrics);
  const form = submissionForms[category];
  paper.title(title);
  paper.identity([[["성명", input.name.trim()], ["생년월일", input.birthDate.trim()]]]);
  if (kind === "pledge") {
    paper.text(form.pledge.purpose, { after: 4 });
    form.pledge.items.forEach((item, index) => paper.text(item, { indent: 7, after: 2 }, `${index + 1}.`));
    paper.text(form.pledge.closing, { before: 2, tail: input.promiseLines ? 0 : tail });
    if (input.promiseLines) { paper.heading("나의 다짐", undefined, 32 + tail); paper.ruled(3); }
    paper.signature("서약자");
  } else if (kind === "prevention-plan") {
    paper.text("본인은 같은 일이 다시 일어나지 않도록 다음과 같이 계획을 세우고 이를 지키겠습니다.");
    planQuestions.forEach(({ heading }, index) => {
      const answer = (input.answers[index] || "").trim();
      const last = index === planQuestions.length - 1 ? tail : 0;
      paper.heading(`${index + 1}. ${heading}`, undefined, answer ? 14 : 41 + last);
      if (answer) paper.text(answer, { tail: last }); else paper.ruled(4);
    });
    paper.signature();
  } else {
    paper.text("본인은 일상에서 다음 사항을 실천하고 스스로 점검하겠습니다.");
    paper.table([{ title: "점검 항목", width: 82 }, { title: "실천 여부", width: 32 }, { title: "언제, 어떻게", width: 56 }],
      form.checks.map((item, index) => [{ text: `${index + 1}. ${item}` }, { choice: input.checks[index]?.done || "" }, { text: (input.checks[index]?.note || "").trim() }]));
    const extra = input.extra.trim();
    paper.heading("그 밖에 실천할 내용", undefined, extra ? 14 : 22 + tail);
    if (extra) paper.text(extra, { tail }); else paper.ruled(2);
    paper.signature();
  }
  return { pages: paper.finish(), missing: [...paper.missing] };
}

/** An empty ruled sheet to copy the document out by hand. */
export function buildRuledSheet(metrics: A4Metrics, kind: FormKind, title: string): FormPaper {
  const paper = new A4Paper(metrics);
  paper.title(title);
  paper.identity([[["성명", ""], ["생년월일", ""]]]);
  paper.ruled(Math.floor((paper.left - 32) / 10), 10);
  paper.signature(kind === "pledge" ? "서약자" : "작성자");
  return { pages: paper.finish(), missing: [] };
}

/** The example with its notes, marked on every page as not for submission. */
export function buildReference(metrics: A4Metrics, category: PreventionDocumentCategory, kind: FormKind, identity: PreventionDocumentIdentity, logo: string): FormPaper {
  const paper = new A4Paper(metrics, { banner: REFERENCE_BANNER, footer: CENTER });
  const start = (title: string, section: string) => {
    paper.letterhead(CENTER, logo);
    paper.title(title, NAVY);
    paper.note("", exampleNotice);
    paper.heading(section, NAVY);
    paper.identity([[["성명", identity.name], ["생년월일", identity.birthDate]], [["연락처", identity.phoneNumber], ["주소", identity.address]]]);
  };
  const guidance = (text: string, section: string, index: number, previous?: string) => paper.note("중요 작성내용", getHandwritingGuidance(category, kind, text, section, index, previous));

  const material = courseWritingMaterials[category]?.[kind];
  const body = material ? "" : newCourseDocumentBodies[category]?.[kind] || (kind === "prevention-plan" ? fullPreventionPlanBodies[category] : "") || "";
  if (material) {
    const [title, ...lines] = material.split("\n");
    start(title, "작성자 인적사항");
    for (const block of lines.join("\n").trim().split(/\n{2,}/)) {
      if (block.startsWith("### ")) paper.heading(block.slice(4), NAVY);
      else if (block.startsWith("**") && block.endsWith("**")) paper.text(block.slice(2, -2), { bold: true, after: 1 });
      else if (block.startsWith("|")) {
        const [headings, , ...rows] = block.split("\n").map((row) => row.slice(1, -1).split("|").map((cell) => cell.trim()));
        paper.table(headings.map((title, index) => ({ title, width: index ? 70 : 30 })), rows.map((row) => row.map((text) => ({ text }))), 10.5);
      } else if (block.startsWith("- ")) block.split("\n").forEach((item) => paper.text(item.slice(2), { indent: 7, after: 1 }, "•"));
      else paper.text(block);
    }
  } else if (body) {
    const [title, ...lines] = body.split("\n");
    start(title || "재발방지계획서", "1. 작성자 인적사항");
    const blocks = splitWritingExample(lines.join("\n").trimStart(), false);
    // The same pairing of text and note as AnnotatedWritingText on the screen.
    blocks.forEach((block, index) => {
      if (block.note) {
        const before = blocks[index - 1]?.index;
        if (before === null || before === undefined) guidance(block.text, "향후 다짐", index);
      } else if (block.heading) paper.heading(block.text, NAVY);
      else {
        paper.text(block.text);
        if (block.index !== null) guidance(block.text, block.section, block.index, blocks[index + 1]?.note ? blocks[index + 1].text.replace(/^\[작성 메모\]\s*/, "") : undefined);
      }
    });
  } else {
    const content = getDocumentContent(category, kind);
    start(content.heading, "1. 작성자 인적사항");
    paper.heading("2. 작성 취지", NAVY);
    content.purpose.forEach((text) => paper.text(text));
    if (content.purpose.length) guidance(content.purpose.join(" "), "작성 취지", 0);
    content.sections.forEach((section, index) => {
      const title = `${index + 3}. ${section.title}`;
      paper.heading(title, NAVY);
      section.paragraphs?.forEach((text) => paper.text(text));
      section.items?.forEach((text) => paper.text(text, { indent: 7, after: 1.5 }, "•"));
      const sample = [...(section.paragraphs ?? []), ...(section.items ?? [])].join(" ");
      if (sample) guidance(sample, title, 0);
      if (section.table) paper.table([{ width: 100 }, { width: 70 }], section.table.map((text) => [{ text }, { text: "" }]));
    });
    paper.heading(`${content.sections.length + 3}. 향후 다짐`, NAVY);
    content.closing.forEach((text) => paper.text(text));
    if (content.closing.length) guidance(content.closing.join(" "), "향후 다짐", 0);
    paper.signature(content.signatureLabel);
  }
  return { pages: paper.finish(), missing: [...paper.missing] };
}
