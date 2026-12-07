export const PRISON_CATEGORY = "prison-education";
export const PRISON_DOCUMENTS = Object.freeze({
  completion: "재범방지교육 수료증",
  detail: "교육이수상세내역서",
  opinion: "개인별 맞춤형 기관종합의견서",
});
export function getPrisonDocumentKinds(productId) {
  return productId === "prison-education-advanced"
    ? ["completion", "detail", "opinion"]
    : ["completion", "detail"];
}

export function hasPrisonDocumentContent(kind, content) {
  const required = kind === "opinion" ? ["reflection", "completion"]
    : kind === "detail" ? ["purpose", "curriculum", "reflection", "completion"] : [];
  return required.every((field) => typeof content?.[field] === "string" && content[field].trim());
}
export const PRISON_OFFICIAL_TEMPLATE = "reset-correspondence-2";

// Official documents use the Korean calendar date for the issue date and the education period check.
export function prisonKoreaDate(now = new Date()) {
  return new Date(now.getTime() + 9 * 3600 * 1000).toISOString().slice(0, 10);
}

// An official completion document may be issued only after the recorded education period has ended.
export function prisonEducationPeriodComplete(application, today = prisonKoreaDate()) {
  const start = application?.educationStart || "";
  const end = application?.educationEnd || "";
  return isPrisonDate(start) && isPrisonDate(end) && start <= end && end <= today;
}
// Issuance needs only what the documents print (user directive 2026-12-06). A direct registration
// issues once its education period is two real dates in order; an online application also waits for
// the period to end, as its approval does.
export const PRISON_RELAXED_DOCUMENTS = ["completion", "detail"];

// The relaxed issuance rules apply to an administrator's direct registration: one marked as such, or
// one with no linked payment that did not come through the online checkout. An online record that
// lost its payment ID is not treated as direct.
export function isDirectPrisonRegistration(application) {
  return application?.registration === "admin" || (!application?.paymentId && application?.source !== "온라인");
}

export function prisonPeriodIssuable(application, today = prisonKoreaDate(), kind = "completion") {
  const start = application?.educationStart || "";
  const end = application?.educationEnd || "";
  if (!isPrisonDate(start) || !isPrisonDate(end) || start > end) return false;
  return (PRISON_RELAXED_DOCUMENTS.includes(kind) && isDirectPrisonRegistration(application)) || end <= today;
}
export const PRISON_TEMPLATE_FIELDS = Object.freeze({
  purpose: 5000, curriculum: 22000, cbt: 5000, reflection: 5000, completion: 3000, extra: 3000,
  certificateBody: 350, certificateSummary: 130, criteria: 1500, compliance: 5000,
});

// The reset-correspondence-1 API rebuilds a saved draft's content from these fields only, so a save
// through a rolled-back API Worker drops the official (v2) fields: the keys disappear. The v2 API
// writes every key (an explicit clear is ""), keeps each draft's content in a top-level backup the
// older API never writes (Supabase merges top-level keys), and both the API and the admin screen
// refill keys that are absent: from the backup, otherwise from the course's automatic template.
export const PRISON_LEGACY_DRAFT_FIELDS = Object.freeze(["purpose", "curriculum", "cbt", "reflection", "completion", "extra"]);
export const PRISON_DRAFT_BACKUP = "officialDraftBackups";
const officialOnlyFields = () => Object.keys(PRISON_TEMPLATE_FIELDS).filter((key) => !PRISON_LEGACY_DRAFT_FIELDS.includes(key));

function fillAbsentFields(draft, source) {
  if (!draft?.content || !source || typeof source !== "object") return draft;
  const restored = officialOnlyFields().filter((key) => !Object.hasOwn(draft.content, key) && typeof source[key] === "string" && source[key]);
  return restored.length ? { ...draft, content: { ...draft.content, ...Object.fromEntries(restored.map((key) => [key, source[key]])) } } : draft;
}

// Older or partially written application records may lack the collection fields; screens and actions
// treat them as empty instead of failing (the record itself is not rewritten).
export function normalizePrisonApplicationRecord(application) {
  if (!application || typeof application !== "object") return application;
  const object = (value) => (value && typeof value === "object" && !Array.isArray(value) ? value : {});
  const list = (value) => (Array.isArray(value) ? value : []);
  return {
    ...application,
    documents: object(application.documents), materials: list(application.materials), requiredTypes: list(application.requiredTypes),
    productId: application.productId || "", appliedAt: application.appliedAt || application.createdAt || "", stage: application.stage || "",
  };
}

export function restorePrisonDocumentDrafts(application) {
  const backups = application?.[PRISON_DRAFT_BACKUP];
  if (!application?.documents || !backups || typeof backups !== "object") return application;
  let documents = application.documents;
  for (const [kind, backup] of Object.entries(backups)) {
    const draft = documents[kind];
    const filled = fillAbsentFields(draft, backup?.content);
    if (filled !== draft) documents = { ...documents, [kind]: filled };
  }
  return documents === application.documents ? application : { ...application, documents };
}

export function normalizePrisonDocumentTemplate(template) {
  const rawContent = template?.content;
  if (!rawContent || typeof rawContent !== "object" || typeof template.source !== "string" || !template.source.trim() || template.source.length > 300) return null;
  const content = Object.fromEntries(Object.entries(PRISON_TEMPLATE_FIELDS).map(([key, limit]) => [
    key, typeof rawContent[key] === "string" && rawContent[key].length <= limit ? rawContent[key].trim() : "",
  ]));
  if (Object.entries(rawContent).some(([key, value]) => !Object.hasOwn(PRISON_TEMPLATE_FIELDS, key) || typeof value !== "string" || value.length > PRISON_TEMPLATE_FIELDS[key])) return null;
  if (!content.purpose || !content.curriculum || !content.certificateBody || !content.certificateSummary || !content.criteria) return null;
  return { source: template.source.trim(), version: PRISON_OFFICIAL_TEMPLATE, content };
}

export function getAssignedPrisonDocumentTemplate(application, workbook) {
  if (!application?.workbookVersion || !workbook?.published || workbook.id !== application.workbookVersion ||
      workbook.courseId !== application.studyCourseId || workbook.documentTemplate?.version !== PRISON_OFFICIAL_TEMPLATE) return null;
  return normalizePrisonDocumentTemplate(workbook.documentTemplate);
}

export function getOfficialPrisonDraft(kind, saved, template) {
  // A draft the server stored from an automatic issuance was never edited by an admin, so it follows
  // the course's current text: a corrected reissue picks up later wording fixes (user directive
  // 2026-12-07). A draft an admin saved has no automatic marker and keeps its own text.
  if (saved && kind !== "opinion" && saved.automatic === true && template?.content) {
    return { ...saved, content: { ...template.content }, contentSource: template.source || saved.contentSource || "" };
  }
  if (saved) return kind === "opinion" ? saved : fillAbsentFields(saved, template?.content);
  if (kind === "opinion" || !template) return null;
  return { content: template.content, draftStatus: "ready", automatic: true };
}

export function hasOfficialPrisonDraft(kind, draft) {
  if (draft?.draftStatus !== "ready") return false;
  const content = draft.content;
  if (kind === "completion") return Boolean(content?.certificateBody?.trim() && content?.certificateSummary?.trim());
  if (kind === "opinion") return hasPrisonDocumentContent(kind, content);
  // The completion confirmation lines come from the approval record, so an edited draft needs no
  // additional free text beyond what an automatic draft has.
  return Boolean(content?.purpose?.trim() && content?.curriculum?.trim() && content?.criteria?.trim());
}

export const PRISON_STAGES = [
  "신청 접수", "교재 제작 필요", "교재 준비 중", "교재 발송 완료", "교육 진행 중",
  "작성자료 회신 완료", "제출자료 검토 중", "추가 작성자료 요청", "교육 이수 승인", "문서 발급 완료", "자료 전달 완료",
];
// Listed roughly by past demand, most purchased first (user directive 2026-12-07; an estimate, not
// counted from payment records). The application screens show courses in this order.
export const PRISON_DEFAULT_COURSES = [
  { id: "dui-prevention", title: "음주운전 재범방지교육" },
  { id: "sexual-offense-prevention", title: "성범죄 재범방지교육" },
  { id: "fraud-prevention", title: "사기 재범방지교육" },
  { id: "violence-prevention", title: "폭력범죄 재범방지교육" },
  { id: "drug-addiction-relapse-prevention", title: "마약중독 재범방지교육" },
  { id: "digital-sexual-crime-prevention", title: "디지털성범죄 재범방지교육" },
  { id: "prostitution-prevention", title: "성매매 재범방지교육" },
  { id: "gambling-relapse-prevention", title: "도박중독 재발방지교육" },
  { id: "voice-phishing-prevention", title: "보이스피싱 재범방지교육" },
  { id: "digital-crime-prevention", title: "디지털범죄 재범방지교육" },
  { id: "property-crime-prevention", title: "재산범죄 재범방지교육" },
  { id: "unlicensed-driving-prevention", title: "무면허운전 재범방지교육" },
  { id: "hangover-driving-prevention", title: "숙취운전 재발방지교육" },
  { id: "reckless-retaliatory-driving-prevention", title: "난폭·보복운전 재범방지교육" },
  { id: "domestic-violence-prevention", title: "가정폭력 재발방지교육" },
  { id: "gambling-venue-prevention", title: "도박장개설죄 재범방지교육" },
  { id: "corporate-crime-prevention", title: "횡령,배임,담합 등 기업범죄 재범방지교육" },
  { id: "defamation-insult-prevention", title: "악플·모욕·명예훼손 재범방지교육" },
  { id: "obstruction-public-duty-prevention", title: "공무집행방해 재범방지교육" },
  { id: "school-violence-prevention", title: "학교폭력 재발방지교육" },
  { id: "legal-compliance-awareness", title: "준법의식 교육" },
].map((course) => ({ ...course, active: true, basic: true, advanced: true }));
export const PRISON_PAYMENT_METHODS = ["온라인", "계좌이체", "제휴", "기타"];
export const PRISON_RELATIONS = ["가족", "보호자", "변호사", "법률사무소", "기타"];
export const PRISON_DELIVERY_TYPES = ["교정시설", "신청자", "법률사무소", "지정 수령처"];
export const PRISON_RECIPIENT_TYPES = ["신청자", "교육생", "법률사무소", "지정 수령인"];

export function prisonText(value, limit = 120) {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

export function isPrisonDate(value) {
  return isDate(value);
}

function isDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function readPrisonApplicationFields(input) {
  return {
    studyCourseId: prisonText(input?.studyCourseId),
    applicantName: prisonText(input?.applicantName),
    applicantPhone: prisonText(input?.applicantPhone, 32),
    applicantEmail: prisonText(input?.applicantEmail, 160),
    relation: prisonText(input?.relation),
    studentName: prisonText(input?.studentName),
    studentBirthDate: prisonText(input?.studentBirthDate, 10),
    facility: prisonText(input?.facility),
    prisonerNumber: prisonText(input?.prisonerNumber, 40),
    courtDate: prisonText(input?.courtDate, 10),
    dueDate: prisonText(input?.dueDate, 10),
    notes: prisonText(input?.notes, 1500),
    deliveryType: prisonText(input?.deliveryType),
    deliveryName: prisonText(input?.deliveryName),
    deliveryAddress: prisonText(input?.deliveryAddress, 300),
    deliveryPhone: prisonText(input?.deliveryPhone, 32),
    deliveryNotes: prisonText(input?.deliveryNotes, 800),
    recipientType: prisonText(input?.recipientType),
    recipientEmail: prisonText(input?.recipientEmail, 160),
    recipientPhone: prisonText(input?.recipientPhone, 32),
    recipientMethod: prisonText(input?.recipientMethod),
    authorized: input?.authorized === true,
  };
}

const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

export function normalizePrisonApplication(input) {
  const data = readPrisonApplicationFields(input);
  const emails = [data.applicantEmail, data.recipientEmail].filter(Boolean);
  const dates = [data.studentBirthDate, data.courtDate, data.dueDate].filter(Boolean);
  if (!/^[a-z0-9][a-z0-9-]{1,90}$/.test(data.studyCourseId) || !data.applicantName || !data.applicantPhone ||
      !data.studentName || !data.studentBirthDate || dates.some((value) => !isDate(value)) ||
      emails.some((value) => !isEmail(value)) ||
      !PRISON_RELATIONS.includes(data.relation) || !PRISON_DELIVERY_TYPES.includes(data.deliveryType) ||
      !PRISON_RECIPIENT_TYPES.includes(data.recipientType) || !data.authorized ||
      !data.deliveryName || !data.deliveryAddress || !data.deliveryPhone ||
      (data.deliveryType === "교정시설" && (!data.facility || !data.prisonerNumber)) ||
      (!data.recipientEmail && !data.recipientPhone) || !data.recipientMethod) {
    return null;
  }
  return data;
}

// Administrator registration and edits (user directive 2026-12-06): only the course and the
// student's name are required, since documents can be issued from those. Other fields are kept as
// entered; a date or email that is not well formed (e.g. "모름") is stored as text in the notes and
// left blank in its field, so it is never used for issuance or delivery. The public checkout keeps
// normalizePrisonApplication.
export function normalizeAdminPrisonApplication(input) {
  const data = readPrisonApplicationFields(input);
  if (!/^[a-z0-9][a-z0-9-]{1,90}$/.test(data.studyCourseId) || !data.studentName) return null;
  const unusable = [];
  for (const [key, label] of [["studentBirthDate", "교육생 생년월일"], ["courtDate", "재판 예정일"], ["dueDate", "자료 제출 희망일"]]) {
    if (data[key] && !isDate(data[key])) { unusable.push(label + ": " + data[key]); data[key] = ""; }
  }
  for (const [key, label] of [["applicantEmail", "신청자 이메일"], ["recipientEmail", "수령인 이메일"]]) {
    if (data[key] && !isEmail(data[key])) { unusable.push(label + ": " + data[key]); data[key] = ""; }
  }
  if (!PRISON_RELATIONS.includes(data.relation)) data.relation = "";
  if (!PRISON_DELIVERY_TYPES.includes(data.deliveryType)) data.deliveryType = "";
  if (!PRISON_RECIPIENT_TYPES.includes(data.recipientType)) data.recipientType = "";
  const note = unusable.length ? "[입력 그대로 보관] " + unusable.join(", ") : "";
  // The kept entries go last and the earlier notes are shortened first, so a later save (which cuts
  // notes to 1,500 characters) never drops them.
  if (note && !data.notes.includes(note)) {
    const kept = note.slice(0, 1500);
    const room = 1500 - kept.length - 1;
    data.notes = room > 0 && data.notes ? data.notes.slice(0, room) + "\n" + kept : kept;
  }
  return data;
}

// Applications an administrator registered directly (not through the online checkout) count as
// approved for completion from the moment they are registered (user directive 2026-12-06). Online
// checkout applications always carry their payment ID and the "온라인" source.
export function isManualPrisonRegistration(application) {
  return application?.registration === "admin" || !application?.paymentId || application?.source !== "온라인";
}

export function isPrisonEducationApproved(application, materials, requiredTypes) {
  if (isManualPrisonRegistration(application)) return true;
  return Boolean(application?.approvedAt) && canApprovePrisonEducation(application, materials, requiredTypes);
}

// Whether the course's required written materials were submitted and all reviewed. Printed in the
// detail confirmation only when true, independent of approval (direct registrations need no materials).
export function prisonMaterialsReviewed(materials, requiredTypes) {
  const submitted = (materials || []).filter((file) => file.active !== false);
  return (requiredTypes || []).length > 0 && submitted.length > 0 && submitted.every((file) => file.reviewStatus === "reviewed") &&
    requiredTypes.every((type) => submitted.some((file) => file.type === type));
}

const approvedStageIndex = PRISON_STAGES.indexOf("교육 이수 승인");

// Stage label for the admin screens. The stored stage stays the work stage (filters use it); a direct
// registration before the approved stage is labelled approved.
export function prisonStageLabel(application) {
  const stage = application?.stage || "";
  if (!application || !isManualPrisonRegistration(application) || PRISON_STAGES.indexOf(stage) >= approvedStageIndex) return stage;
  return stage ? `교육 이수 승인 · ${stage}` : "교육 이수 승인";
}

export function canApprovePrisonEducation(application, materials, requiredTypes) {
  const submitted = materials.filter((file) => file.active !== false);
  return application.paymentStatus === "paid" &&
    isDate(application.educationStart || "") && isDate(application.educationEnd || "") &&
    application.educationStart <= application.educationEnd &&
    application.educationEnd <= new Date().toISOString().slice(0, 10) &&
    submitted.length > 0 && submitted.every((file) => file.reviewStatus === "reviewed") &&
    requiredTypes.every((type) => submitted.some((file) => file.type === type));
}
