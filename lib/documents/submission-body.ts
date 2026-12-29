import type { PreventionDocumentCategory } from "@/lib/course/prevention-documents";
import { courseWritingMaterials } from "@/lib/course/course-writing-materials";
import { splitWritingExample } from "@/lib/course/handwriting-guidance";
import { newCourseDocumentBodies } from "@/lib/course/new-course-document-fulltext";
import { getDocumentContent, type BasicPreventionDocumentKind } from "@/lib/course/prevention-document-packs";
import { fullPreventionPlanBodies } from "@/lib/course/prevention-plan-fulltext";
import { submissionForms } from "@/lib/course/submission-forms";

/** `own`: a short place for the member's own words. `checks`: the table the member ticks. */
export type BodyBlock =
  | { type: "heading" | "sub" | "text" | "bullet"; text: string }
  | { type: "table"; columns: string[]; rows: string[][] }
  | { type: "own"; field: 0 | 1 | 2 }
  | { type: "checks" }
  | { type: "promise" };
export type SubmissionBody = { blocks: BodyBlock[]; checks: string[] };

// Lines that explain how to write, or that the form prints itself (name, date, signature).
const INSTRUCTION = /참고용 (?:작성|서식)|작성 참고자료|수정·보완하여 작성|작성 코멘트를 참고|서약문을 참고|작성해 주|참고용 예시입니다|계획을 수립하는 자료입니다|수립하는 데 목적이 있습니다/;
const SIGNATURE = /^(?:작성일|작성자|서약자|성명|이름|생년월일|서명|연락처|주소|관계|확인자)(?:[ (:]|$)|서명 또는 전자서명|^본인 확인 체크|^_+년 _+월 _+일$/;

const SUBHEADING = /^(?:(?:[가-하]\. )?(?:단기|중기|장기) 목표|[가-하]\. .{2,40}(?:경우|상황|때))$/;

// The two courses below were written as one person's story. Statements about what happened in that story would be
// untrue for other members, so the form says the same thing without them.
const GENERAL: [start: string, text: string][] = [
  ["저는 당시 경제적으로 보다", "경제적으로 여유로운 생활을 하고 싶다는 생각이나 단기간에 높은 수익을 얻을 수 있다는 기대는 그 일이 적법한지, 다른 사람에게 어떠한 피해를 줄 수 있는지 충분히 살피지 못하게 만들 수 있습니다. 어려움 자체보다 그것을 해결하기 위해 어떤 방법을 선택하는지가 더 중요하다는 점을 깊이 새기고, 제 선택과 판단을 돌아보겠습니다."],
  ["과거에는 제가 직접 도박장을", "불법 도박은 여러 사람의 역할과 가담을 통해 유지되고 확대될 수 있습니다. 직접 도박장을 개설하지 않았다는 이유로 관련된 행동을 가볍게 생각해서는 안 된다는 점을 인식하고 있습니다. 앞으로는 제가 수행하는 업무가 어떠한 목적을 가지고 있으며 사회에 어떤 영향을 미치는지까지 고려하겠습니다."],
  ["이번 교육에서 도박중독의", "도박에 참여하는 사람들은 경제적인 손실을 경험하면서도 쉽게 도박을 중단하지 못할 수 있습니다. 이용자가 스스로 선택한 행동이라고만 여기지 않고, 그들이 겪을 수 있는 부채와 생활고, 가족관계의 악화 및 심리적 고통까지 생각하겠습니다. 누군가에게는 가족을 부양하기 위한 생활비이거나 어렵게 마련한 저축일 수 있다는 점에서 제 행동의 사회적 의미를 깊이 돌아보겠습니다."],
  ["저는 당시 '이번 한 번만 돈을", "‘이번 한 번만 돈을 벌면 된다’, ‘내가 직접 도박을 하는 것은 아니니 괜찮다’는 생각은 잘못된 행동을 합리화하고 문제를 직면하지 못하게 만듭니다. 앞으로 경제적인 어려움이 발생하더라도 그것이 위법행위를 선택할 수 있는 이유가 될 수 없다는 원칙을 지키겠습니다. 또한 제가 얻을 수 있는 이익보다 그 행동의 적법성과 타인에게 미칠 영향을 먼저 고려하겠습니다."],
  ["저에게 가장 큰 재범 위험요인은", "경제적인 어려움과 높은 수익에 대한 기대를 주요 위험요인으로 보고 관리하겠습니다. 생활비가 부족하거나 소득이 기대에 미치지 못하는 상황에서 불법적인 일을 제안받으면 판단이 흔들릴 수 있다는 점을 미리 인식하겠습니다. 앞으로는 경제적인 어려움이 심해지기 전에 제 생활환경을 점검하고 필요한 도움을 요청하겠습니다."],
  ["저는 당시 경제적인 어려움과 업무상", "경제적인 어려움과 업무상 부담을 당장 해결해야 한다는 생각은 그 선택이 적법한지, 회사와 다른 사람에게 어떠한 영향을 미칠 수 있는지 충분히 고려하지 못하게 만들 수 있습니다. 압박과 업무상 권한, 행동을 정당화하는 사고방식이 서로 영향을 미친다는 점을 인식하고 제 판단 과정을 돌아보겠습니다. 앞으로는 문제를 급하게 해결하려 하기보다 적법한 방법인지 먼저 확인하겠습니다."],
  ["저는 과거 업무를 수행하면서", "회사로부터 부여받은 권한과 개인적으로 행사할 수 있는 권한은 다릅니다. 업무상 권한은 개인적인 편의나 이익을 위해 부여된 것이 아니라 정해진 목적과 책임을 수행하기 위해 맡겨진 것임을 깊이 새기겠습니다. 업무 경험을 이유로 제 판단을 지나치게 신뢰하지 않고, 확인과 검토 절차를 반드시 거치겠습니다."],
  ["과거에는 기업에서 발생하는", "기업의 손실은 회사 내부의 재산상 문제에 그치지 않고 직원들의 급여와 고용 안정성, 거래처의 경영 상황, 투자자들의 재산에까지 영향을 미칠 수 있습니다. 회사의 자금이나 회계자료는 단순한 숫자가 아니라 여러 사람의 생활과 경제적 판단에 연결되어 있다는 사실을 기억하고, 제 행동이 미칠 영향을 먼저 생각하겠습니다."],
  ["저는 당시 '이번 한 번만 예외적으로", "‘이번 한 번만 예외적으로 처리하면 된다’, ‘나중에 문제가 해결되면 원래대로 돌려놓을 수 있다’는 생각은 문제를 해결하는 방법이 아니라 잘못된 행동을 허용하는 근거가 될 수 있습니다. 앞으로는 이러한 생각이 들 때 업무를 멈추고 적법성과 절차를 먼저 확인하겠습니다."],
  ["저에게 가장 중요한 재범", "업무상 압박과 제 판단에 대한 과도한 신뢰를 주요 위험요인으로 보고 관리하겠습니다. 경제적으로 어렵거나 짧은 시간 안에 업무성과를 만들어야 할 때, 혼자 업무를 처리하고 결과를 확인받지 않을 때 잘못된 판단을 하기 쉽다는 점을 인식하겠습니다. 앞으로 중요한 결정은 혼자 내리지 않고 다른 사람의 확인과 검토를 받겠습니다."],
];
const general = (text: string) => GENERAL.find(([start]) => text.startsWith(start))?.[1] ?? text;

function sourceBlocks(category: PreventionDocumentCategory, kind: BasicPreventionDocumentKind): { blocks: BodyBlock[]; checks: string[] } {
  const blocks: BodyBlock[] = [];
  const material = courseWritingMaterials[category]?.[kind];
  const body = newCourseDocumentBodies[category]?.[kind] || (kind === "prevention-plan" ? fullPreventionPlanBodies[category] : "") || "";
  if (material) {
    let comment = false;
    for (const block of material.split("\n").slice(1).join("\n").trim().split(/\n{2,}/)) {
      if (block.startsWith("### ")) { comment = false; blocks.push({ type: "heading", text: block.slice(4) }); continue; }
      if (/^\*\*\[작성 (?:예시|코멘트)\]\*\*$/.test(block)) { comment = block.includes("코멘트"); continue; }
      if (comment) continue;
      if (block.startsWith("**") && block.endsWith("**")) blocks.push({ type: "sub", text: block.slice(2, -2) });
      else if (block.startsWith("|")) {
        const [columns, , ...rows] = block.split("\n").map((row) => row.slice(1, -1).split("|").map((cell) => cell.trim()));
        blocks.push({ type: "table", columns, rows });
      } else if (block.startsWith("- ")) block.split("\n").forEach((item) => blocks.push({ type: "bullet", text: item.slice(2) }));
      else blocks.push({ type: "text", text: general(block) });
    }
    return { blocks, checks: [] };
  }
  if (body) {
    for (const block of splitWritingExample(body.split("\n").slice(1).join("\n").trimStart(), false)) {
      if (block.note) continue;
      if (block.heading) { blocks.push({ type: /^\d+\.\s/.test(block.text) ? "heading" : "sub", text: block.text }); continue; }
      for (const line of block.text.split("\n")) if (line.trim()) blocks.push(/^[•●]\s/.test(line) ? { type: "bullet", text: line.slice(2) } : { type: SUBHEADING.test(line.trim()) ? "sub" : "text", text: line.trim() });
    }
    return { blocks, checks: [] };
  }
  const content = getDocumentContent(category, kind);
  blocks.push({ type: "heading", text: "작성 취지" }, ...content.purpose.map((text) => ({ type: "text" as const, text })));
  for (const section of content.sections) {
    const inside: BodyBlock[] = [
      ...(section.paragraphs ?? []).map((text) => ({ type: "text" as const, text })),
      ...(section.items ?? []).map((text) => ({ type: "bullet" as const, text })),
    ];
    if (inside.length) blocks.push({ type: "heading", text: section.title }, ...inside);
  }
  blocks.push({ type: "heading", text: "향후 다짐" }, ...content.closing.map((text) => ({ type: "text" as const, text })));
  return { blocks, checks: content.sections.flatMap((section) => section.table ?? []) };
}

/** What the member puts in the blanks (____) of one line: the words ticked and the text of each blank, in order. */
export type BlankInput = { picks: string[]; values: string[] };
const BLANK = /_{2,}/;

/** A line with blanks, cut up for the screen: its name, words to tick ("회식, 혼술, 기타 ____") and the text around the blanks. */
export function readBlanks(text: string): { label: string; choices: string[]; pieces: string[] } | null {
  if (!BLANK.test(text)) return null;
  const colon = text.indexOf(":");
  const label = text.slice(0, colon).trim();
  const rest = text.slice(colon + 1).trim();
  const words = rest.split(", ");
  const choices = words.length > 1 && /^기타 _+$/.test(words[words.length - 1]) ? words.slice(0, -1) : [];
  return { label, choices, pieces: (choices.length ? words[words.length - 1] : rest).split(/_{2,}/) };
}

/** The line as it is printed. Untouched blanks stay for the pen; once one is filled, the unused options of the line go. */
export function fillBlanks(text: string, input?: BlankInput): string {
  const line = readBlanks(text);
  const values = (input?.values ?? []).map((value) => (value ?? "").trim());
  const picks = line?.choices.filter((choice) => input?.picks.includes(choice)) ?? [];
  if (!line || (!values.some(Boolean) && !picks.length)) return text;
  if (line.choices.length) return `${line.label}: ${[...picks, ...(values[0] ? [values[0]] : [])].join(", ")}`;
  let at = 0;
  const parts = text.slice(text.indexOf(":") + 1).trim().split(" / ").map((part) => {
    let used = false;
    const filled = part.replace(/_{2,}/g, (blank) => { const value = values[at++]; if (value) used = true; return value || blank; });
    return { filled, used };
  });
  return `${line.label}: ${parts.filter((part) => part.used).map((part) => part.filled.replace(/^기타 /, "")).join(" / ")}`;
}

/** The existing text of the document without its writing notes, with short places for the member's own words. */
export function getSubmissionBody(category: PreventionDocumentCategory, kind: BasicPreventionDocumentKind): SubmissionBody {
  const source = sourceBlocks(category, kind);
  let blocks = source.blocks.filter((block) => !("text" in block) || !(INSTRUCTION.test(block.text) || SIGNATURE.test(block.text.trim())));
  // Questions to tick (□ …) that the text already has become the table the member fills in.
  const questions = kind === "action-plan" ? blocks.flatMap((block) => "text" in block && block.text.startsWith("□") ? [block.text.replace(/^□\s*/, "")] : []) : [];
  if (questions.length) {
    const first = blocks.findIndex((block) => "text" in block && block.text.startsWith("□"));
    blocks[first] = { type: "checks" };
    blocks = blocks.filter((block) => !("text" in block && block.text.startsWith("□")));
  }
  // A heading left without text goes too; the numbers then run from 1.
  blocks = blocks.filter((block, index) => block.type !== "heading" || (blocks[index + 1] && blocks[index + 1].type !== "heading"));
  const at = (pattern: RegExp) => blocks.findIndex((block) => block.type === "heading" && pattern.test(block.text));
  const insertAfterSection = (pattern: RegExp, added: BodyBlock[]) => {
    const from = at(pattern);
    const next = blocks.findIndex((block, index) => index > from && block.type === "heading");
    blocks.splice(from < 0 || next < 0 ? blocks.length : next, 0, ...added);
  };
  const beforeLast = (added: BodyBlock[]) => blocks.splice(blocks.map((block) => block.type).lastIndexOf("heading"), 0, ...added);
  if (kind === "prevention-plan") {
    insertAfterSection(/이해와 점검|판단과정에 대한 이해|인식 및 책임|책임 인식|책임에 대한 인식/, [{ type: "own", field: 0 }]);
    insertAfterSection(/위험요인/, [{ type: "own", field: 1 }]);
    insertAfterSection(/대처계획|대응전략|대응계획/, [{ type: "own", field: 2 }]);
  } else if (kind === "action-plan" && !questions.length) beforeLast([{ type: "heading", text: "본인 실천 점검표" }, { type: "checks" }]);
  else if (kind === "pledge") blocks.push({ type: "promise" });
  let number = 0;
  blocks = blocks.map((block) => block.type === "heading" ? { ...block, text: `${number += 1}. ${block.text.replace(/^\d+\.\s*/, "")}` } : block);
  return { blocks, checks: questions.length ? questions : source.checks.length ? source.checks : submissionForms[category].checks };
}
