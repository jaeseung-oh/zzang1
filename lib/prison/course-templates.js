// Official prison document text built from the center's existing course documents: the completion
// certificate wording (lib/course/certificate-body.ts) and the completion detail chapters
// (lib/course/completion-detail-content.ts) for the same offense type. Only wording about the
// delivery method changes (lecture and script references become "교재"); no educational content is added.
import { PRISON_OFFICIAL_TEMPLATE, normalizePrisonDocumentTemplate, getAssignedPrisonDocumentTemplate } from "./workflow.js";
import { basicCompletionCertificateBodies } from "../course/certificate-body.ts";
import { completionDetailContent } from "../course/completion-detail-content.ts";
import { PRISON_COURSE_CONTENT } from "./course-content.js";

const officialSources = { certificateBodies: basicCompletionCertificateBodies, detailContent: completionDetailContent, prisonContent: PRISON_COURSE_CONTENT };

export const PRISON_COURSE_TEMPLATE_SOURCE = "리셋 공식 교육과정 문서";
// Certificate wording stored under the online course key when it differs from the prison course ID.
const certificateBodyKeys = { "digital-crime-prevention": "digital-crime" };
const criteria = "전문교재 학습, 과정별 필수 작성자료 제출, 기관의 제출자료 검토 및 교육 이수 승인";
const markerPrefix = "### ";

function hasBatchim(text) {
  const code = text.trim().slice(-1).charCodeAt(0);
  return code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
}

// Prison education is self-study with written material, so verbs that say the center taught or
// explained in person become study wording. Online course documents keep their own text.
function writtenEducation(text) {
  return text.replaceAll("강의 내용을", "교재 내용을").replaceAll("강의의", "교재의")
    .replaceAll("인지행동대본에서", "인지행동 교재에서").replaceAll("준법의식대본에서", "준법의식 교재에서")
    .replaceAll("해당 행동기술을 교육에서 설명하였음.", "해당 행동기술은 작성자료를 통해 스스로 적용해 보도록 하였음.")
    .replaceAll("교육에서 설명한", "교재에서 설명한").replaceAll("교육에서 설명하였", "교재에서 학습하도록 하였")
    .replaceAll("준법의식교육에서는", "준법의식 교재에서는").replaceAll("준법의식 교육에서는", "준법의식 교재에서는")
    .replaceAll("의사소통 교육에서는", "의사소통 단원에서는").replaceAll("인지행동교육을 통해", "인지행동 교재를 통해")
    .replaceAll("하는 교육을 실시하였", "하도록 구성하였").replaceAll("도록 교육하였", "도록 구성하였").replaceAll("도록 설명하였", "도록 안내하였")
    .replaceAll("교육하였", "학습하도록 하였").replaceAll("설명하였", "살펴보도록 하였");
}

function stripNumber(heading) {
  return heading.replace(/^(?:제\d+장\.|\d+\)|\d{2}\.)\s*/, "").trim();
}

function certificateBody(courseId, title, bodies, summary) {
  const online = bodies[certificateBodyKeys[courseId] || courseId];
  if (online && online.includes("」 과정에 참여하여")) {
    return online.replace("」 과정에 참여하여", "」 전문교재 기반 서면교육 과정에 참여하여");
  }
  // No dedicated certificate wording: list the chapters of the course's own completion detail.
  return `위 사람은 본 기관에서 실시한 「${title}」 전문교재 기반 서면교육 과정에 참여하여 ${summary} 등 소정의 교육과정을 이수하였기에 본 수료증을 발급합니다.`;
}

function purposeFrom(body, summary) {
  const scope = body.match(/과정에 참여하여 (.+?) 등 소정의 (?:서면)?교육 ?과정을/)?.[1]
    || body.match(/과정에 참여하여 (.+?)(?:을|를) 다루는 교육과정을/)?.[1];
  if (!scope || scope === summary) return `본 과정은 전문교재 학습과 작성자료를 통해 ${summary}${hasBatchim(summary) ? "을" : "를"} 학습하는 것을 목적으로 구성하였음.`;
  return `본 과정은 전문교재 학습과 작성자료를 통해 ${scope}${hasBatchim(scope) ? "을" : "를"} 목적으로 구성하였음.`;
}

function block(sections) {
  return sections.map(({ heading, paragraphs }) => [markerPrefix + stripNumber(heading), ...paragraphs.map(writtenEducation)].join("\n")).join("\n");
}

export function buildPrisonCourseTemplate(course, sources = officialSources) {
  const prison = sources.prisonContent?.[course?.id];
  const sections = prison?.sections || sources.detailContent[course?.id];
  if (!course?.id || !sections?.length) return null;
  const cbt = [];
  const compliance = [];
  const practice = [];
  const curriculum = [];
  for (const section of sections) {
    const heading = stripNumber(section.heading);
    if (prison?.sections) curriculum.push(section); // supplied areas keep their own order under ③
    else if (heading.includes("인지행동")) cbt.push(section);
    else if (/^준법의식(?: 및|과) 책임 있는 의사결정/.test(heading)) compliance.push(section);
    else if (/계획|실천|30일/.test(heading)) practice.push(section);
    else curriculum.push(section);
  }
  const topics = curriculum.map((section) => stripNumber(section.heading));
  let summary = "";
  for (const topic of topics) {
    const next = summary ? summary + ", " + topic : topic;
    if ((next + " 및 재범방지 실천계획").length > 88) break; // two lines in the certificate table
    summary = next;
  }
  summary += " 및 재범방지 실천계획";
  const body = prison?.certificateBody || certificateBody(course.id, course.title, sources.certificateBodies, summary);
  return normalizePrisonDocumentTemplate({
    source: prison ? `리셋 수용자교육 교재 문서(${prison.version}${prison.sections ? "" : ", 상세내역 온라인 과정 문서"}): ${course.title}` : `${PRISON_COURSE_TEMPLATE_SOURCE}: ${course.title}`,
    version: PRISON_OFFICIAL_TEMPLATE,
    content: {
      purpose: purposeFrom(body, summary),
      curriculum: block(curriculum),
      cbt: block(cbt),
      compliance: block(compliance),
      reflection: block(practice),
      certificateBody: body,
      certificateSummary: summary,
      criteria,
    },
  });
}

// A reviewed template registered on the assigned workbook version takes precedence; otherwise the
// course's official documents apply. Both the admin screen and the API Worker call this, so the
// preview and the issued snapshot use the same text.
export function getPrisonDocumentTemplate(application, workbook, sources = officialSources) {
  const reviewed = getAssignedPrisonDocumentTemplate(application, workbook);
  if (reviewed) return reviewed;
  if (!application?.studyCourseId) return null;
  return buildPrisonCourseTemplate({ id: application.studyCourseId, title: application.studyCourseTitle || "" }, sources);
}

export function hasPrisonCourseTemplate(courseId, sources = officialSources) {
  return Boolean(sources.detailContent[courseId]?.length);
}

// Splits a section field into renderable sections; "### " lines start a titled section.
export function prisonFieldSections(text, fallbackHeading) {
  const sections = [];
  for (const raw of String(text || "").split(/\n+/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith(markerPrefix)) sections.push({ heading: line.slice(markerPrefix.length).trim(), paragraphs: [] });
    else if (sections.length) sections.at(-1).paragraphs.push(line);
    else sections.push({ heading: fallbackHeading, paragraphs: [line] });
  }
  return sections.filter((section) => section.paragraphs.length);
}
