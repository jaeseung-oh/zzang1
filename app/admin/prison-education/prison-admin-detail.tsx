"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import PrisonApplicationFields, { type PrisonApplicationFieldsValue } from "@/app/components/prison-application-fields";
import { formatApplicationKrw } from "@/lib/course/application-products";
import { getPrisonDocumentTemplate, prisonFieldSections } from "@/lib/prison/course-templates";
import { PRISON_DOCUMENTS, PRISON_STAGES, getPrisonDocumentKinds, isManualPrisonRegistration, isPrisonEducationApproved, normalizePrisonApplicationRecord, prisonMaterialsReviewed, prisonStageLabel, getOfficialPrisonDraft, restorePrisonDocumentDrafts, prisonPeriodIssuable, isDirectPrisonRegistration, PRISON_RELAXED_DOCUMENTS, prisonKoreaDate, hasOfficialPrisonDraft, PRISON_OFFICIAL_TEMPLATE, PRISON_TEMPLATE_FIELDS } from "@/lib/prison/workflow";
import { buildPrisonPdf, prisonDocumentFields, prisonOpinionFields, type PrisonDocumentKind, type PrisonDraftFields } from "@/lib/prison/pdf";
import {
  callPrisonApi, downloadPrisonBlob, prisonFilePath, safeFilename,
  type Application, type DocumentVersion, type History, type PrisonCourseSettings, type StoredFile, type WorkbookVersion,
} from "./admin-service";
import { Field, buttonClass, dateOnly, inputClass, paymentLabel, primaryClass } from "./prison-admin";

const tabs = ["기본정보", "결제정보", "교재 및 발송", "작성자료 및 교육 검토", "문서 발급", "처리이력"];
const defaultTypes = ["자기성찰 활동지", "반성문", "재범방지계획서", "실천계획서", "재범방지 서약서", "교육소감문", "사회복귀계획서", "기타"];
const blankContent = Object.fromEntries(prisonDocumentFields.map(([key]) => [key, ""])) as PrisonDraftFields;
const tags = new Map([["reviewed", "검토 완료"], ["submitted", "제출 완료"], ["needs_work", "보완 필요"]]);

function fieldsFrom(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return Object.fromEntries(new FormData(event.currentTarget));
}

export default function PrisonAdminDetail({ id, courses }: { id: string; courses: PrisonCourseSettings[] }) {
  const [tab, setTab] = useState(0);
  const [application, setApplication] = useState<Application | null>(null);
  const [versions, setVersions] = useState<DocumentVersion[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [fields, setFields] = useState<PrisonApplicationFieldsValue>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ url: string; title: string; mime: string }>();
  const issuing = useRef(false);
  const [selected, setSelected] = useState<PrisonDocumentKind[]>(["completion", "detail"]);
  const [book, setBook] = useState<WorkbookVersion | null>(null);
  // An older API Worker (after a rollback) keeps only the original draft fields, so saving through it
  // would drop the official document text. Drafts stay read-only until the API supports them.
  const [officialApi, setOfficialApi] = useState(true);

  const load = useCallback(async () => {
    const response = await callPrisonApi("application?id=" + encodeURIComponent(id));
    const data = await response.json();
    setOfficialApi(data.api?.officialDrafts === PRISON_OFFICIAL_TEMPLATE);
    const loaded = normalizePrisonApplicationRecord(data.application);
    setApplication(restorePrisonDocumentDrafts(loaded));
    setFields(loaded);
    setVersions(data.versions.sort((a: DocumentVersion, b: DocumentVersion) => b.issuedAt.localeCompare(a.issuedAt)));
    setHistory(data.history.sort((a: History, b: History) => b.createdAt.localeCompare(a.createdAt)));
  }, [id]);
  useEffect(() => {
    void load().catch((error) => setMessage(error.message));
  }, [load]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);
  const currentCourse = courses.find((course) => course.id === application?.studyCourseId);
  const workbookId = application?.workbookVersion || currentCourse?.currentWorkbookVersion;
  useEffect(() => {
    if (!workbookId || !application?.studyCourseId) return;
    let active = true;
    void callPrisonApi("workbooks?id=" + encodeURIComponent(application.studyCourseId))
      .then((response) => response.json())
      .then((data) => { if (active) setBook(data.versions.find((row: WorkbookVersion) => row.id === workbookId) || null); })
      .catch((error) => { if (active) setMessage(error.message); });
    return () => { active = false; };
  }, [application?.studyCourseId, workbookId]);

  const path = (action: string) => action + "?id=" + encodeURIComponent(id);
  function setBlob(blob: Blob, title: string) {
    setPreview({ url: URL.createObjectURL(blob), title, mime: blob.type });
  }

  async function execute(task: () => Promise<void>, success = "", refresh = true) {
    if (busy) return;
    setMessage("");
    setBusy(true);
    try {
      await task();
      if (refresh) await load();
      setMessage(success);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "작업을 완료하지 못했습니다.");
      if (refresh) await load().catch(() => undefined);
    } finally { setBusy(false); }
  }

  async function mutate(action: string, body: Record<string, unknown> | FormData, success = "저장했습니다.") {
    await execute(async () => { await callPrisonApi(path(action), body); }, success);
  }

  async function showFile(file: StoredFile, mode: "open" | "download") {
    await execute(async () => {
      const response = await callPrisonApi(prisonFilePath(id, file.id, mode === "open"));
      const blob = await response.blob();
      if (mode === "open") setBlob(blob, file.name);
      else downloadPrisonBlob(blob, safeFilename(file.name));
    }, "", false);
  }

  if (!application) return <p className="rounded-lg bg-[#F5F7FA] p-4" role="status">{message || "교육생 신청을 불러오는 중입니다."}</p>;
  const record = application;
  const kinds = getPrisonDocumentKinds(record.productId);
  const missing = kinds.filter((kind) => !record.documents[kind]?.currentVersion);
  const template = getPrisonDocumentTemplate(record, book);
  const manual = isManualPrisonRegistration(record);
  const approved = isPrisonEducationApproved(record, record.materials.map((file) => ({ ...file, type: file.type || "" })), record.requiredTypes);
  // The certificate and completion detail of a direct registration need only the printed fields; the
  // payment note holds them back only when cancelled or refunded. The opinion keeps the stricter rules.
  const direct = isDirectPrisonRegistration(record);
  const relaxed = (kind: PrisonDocumentKind) => direct && !record.paymentId && PRISON_RELAXED_DOCUMENTS.includes(kind);
  const paidFor = (kind: PrisonDocumentKind) => relaxed(kind) ? !["cancelled", "refunded"].includes(record.paymentStatus) : record.paymentStatus === "paid";
  const periodFor = (kind: PrisonDocumentKind) => prisonPeriodIssuable(record, undefined, kind);
  const paid = paidFor("completion");
  // Documents print name and birth date; facility and prisoner number only when entered.
  const facilityChecked = Boolean(record.studentName && /^\d{4}-\d{2}-\d{2}$/.test(record.studentBirthDate || ""));
  const periodComplete = periodFor("completion");
  const preparable = (kind: PrisonDocumentKind) => approved && paidFor(kind) && facilityChecked && periodFor(kind) &&
    hasOfficialPrisonDraft(kind, getOfficialPrisonDraft(kind, record.documents[kind], template));
  const selectedMissing = missing.filter((kind) => selected.includes(kind));
  const canBatch = selectedMissing.length > 0 && selectedMissing.every(preparable);
  const baseMissing = missing.filter((kind) => kind !== "opinion");

  function issue(kindsToIssue: PrisonDocumentKind[], reason = "") {
    if (issuing.current) return;
    issuing.current = true;
    void execute(async () => {
      for (const kind of kindsToIssue) {
        const response = await callPrisonApi(path("prepare"), { kind, reason, templateVersion: PRISON_OFFICIAL_TEMPLATE });
        const { snapshot } = await response.json();
        if (snapshot.templateVersion !== PRISON_OFFICIAL_TEMPLATE) throw new Error("공식 문서 발급 API 버전을 확인해 주세요.");
        const pdf = await buildPrisonPdf(snapshot);
        const form = new FormData();
        form.set("file", pdf, safeFilename(`${snapshot.title}_${snapshot.studentName}_${snapshot.course}.pdf`));
        form.set("mode", "issued");
        form.set("kind", kind);
        form.set("number", snapshot.number);
        await callPrisonApi(path("file"), form);
      }
    }, "발급 PDF와 발급이력을 저장했습니다.").finally(() => { issuing.current = false; });
  }

  async function bundle(format: "zip" | "pdf", includeSubmissions: boolean) {
    await execute(async () => {
      if (baseMissing.length) throw new Error("수료증과 교육이수상세내역서를 먼저 발급해 주세요.");
      const latest = kinds.map((kind) => versions.find((version) => version.id === record.documents[kind]?.currentVersion));
      const files = [...latest, ...(includeSubmissions ? record.materials.filter((file) => file.active !== false) : [])].filter((file): file is StoredFile => Boolean(file));
      const results = await Promise.all(files.map(async (file) => {
        const response = await callPrisonApi(prisonFilePath(id, file.id));
        return { file, bytes: await response.arrayBuffer() };
      }));
      if (format === "zip") {
        const { default: JSZip } = await import("jszip");
        const zip = new JSZip();
        for (const [index, entry] of results.entries()) zip.file(`${index + 1}_${safeFilename(entry.file.name)}`, entry.bytes);
        downloadPrisonBlob(await zip.generateAsync({ type: "blob" }), safeFilename(`수용자교육_전체발급자료_${record.studentName}.zip`));
      } else {
        const { PDFDocument } = await import("pdf-lib");
        const merged = await PDFDocument.create();
        for (const result of results) {
          const document = await PDFDocument.load(result.bytes);
          for (const page of await merged.copyPages(document, document.getPageIndices())) merged.addPage(page);
        }
        downloadPrisonBlob(new Blob([(await merged.save()).buffer as ArrayBuffer], { type: "application/pdf" }), safeFilename(`수용자교육_통합_${record.studentName}.pdf`));
      }
    }, "", false);
  }

  return <section className="grid gap-4">
    <div className="rounded-lg border border-slate-200 bg-[#F5F7FA] p-5">
      <h2 className="text-xl font-black text-[#173968]">{record.studentName} · {record.studyCourseTitle}</h2>
      <p className="mt-2 break-keep text-sm leading-6 text-slate-700">{record.productTitle} · {paymentLabel(record.paymentStatus)} · {prisonStageLabel(record)} · 제출 희망일 {dateOnly(record.dueDate)} · 담당 {record.assignedTo || "미지정"}</p>
      <p className="text-sm leading-6 text-slate-700">신청일 {dateOnly(record.appliedAt)} · 결제금액 {record.paidAmount == null ? "미확인" : formatApplicationKrw(record.paidAmount + (record.additionalPaid || 0))}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className={buttonClass} onClick={() => setTab(0)}>교육생 정보 수정</button>
        <button className={buttonClass} onClick={() => setTab(3)}>진행상태 변경</button>
        <button className={primaryClass} disabled={busy || !canBatch} onClick={() => issue(selectedMissing)}>선택 문서 발급</button>
      </div>
      {!canBatch ? <p className="mt-2 text-xs text-slate-600">{missing.length ? "교육 이수 승인과 선택한 문서의 양식 또는 최종 초안을 확인해 주세요." : "대상 문서가 모두 발급되었습니다."}</p> : null}
    </div>
    <div role="tablist" aria-label="수용자교육 상세관리" className="flex flex-wrap gap-2">
      {tabs.map((name, index) => <button key={name} role="tab" aria-selected={tab === index} onClick={() => setTab(index)} className={tab === index ? primaryClass : buttonClass}>{name}</button>)}
    </div>
    {message ? <p role="status" className="break-keep rounded-lg bg-[#EEF4FB] p-3 text-sm text-[#173968]">{message}</p> : null}
    <div role="tabpanel" className="min-w-0 rounded-lg border border-slate-200 bg-white p-5">
      {tab === 0 ? <form noValidate className="grid max-w-4xl gap-4" onSubmit={(event) => void mutate("info", { ...fieldsFrom(event), application: fields })}>
        <PrisonApplicationFields value={fields} onChange={setFields} courses={courses} lockCourse />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field name="educationStart" label="교육 시작일" type="date" initial={record.educationStart} />
          <Field name="educationEnd" label="교육 종료일" type="date" initial={record.educationEnd} />
          <Field name="assignedTo" label="담당 관리자" initial={record.assignedTo} />
          <Field name="reason" label="변경 사유" required />
        </div>
        <button className={primaryClass} disabled={busy}>교육생 정보 저장</button>
      </form> : null}
      {tab === 1 ? <div className="grid max-w-4xl gap-5">
        <p className="text-sm leading-7">신청 방식 {record.source} · 정가 {formatApplicationKrw(record.listPrice)} · 입금일 {dateOnly(record.paidAt)} · 결제번호 {record.paymentId || "관리자 등록"}</p>
        {record.paymentId ? <p className="text-sm text-slate-600">포트원 결제나 환불은 기존 결제 관리 화면에서 확인할 수 있습니다.</p> :
          <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
            const form = fieldsFrom(event);
            void mutate("payment", { ...form, paidAmount: Number(form.paidAmount) });
          }}>
            <Field name="paymentStatus" label="결제상태"><select name="paymentStatus" className={inputClass} defaultValue={record.paymentStatus}>{["pending", "paid", "cancelled", "refunded"].map((status) => <option key={status} value={status}>{paymentLabel(status)}</option>)}</select></Field>
            <Field name="paidAmount" label="실제 입금금액" type="number" required initial={record.paidAmount ?? record.listPrice} />
            <Field name="paidAt" label="입금 확인일" type="date" initial={record.paidAt?.slice(0, 10)} />
            <Field name="payerName" label="입금자명" initial={record.payerName} />
            <Field name="reason" label="변경 사유" required />
            <button className={primaryClass} disabled={busy}>입금 및 환불 정보 저장</button>
          </form>}
        {record.productId.endsWith("-basic") ? <form className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2" onSubmit={(event) => {
          const form = fieldsFrom(event);
          void mutate("upgrade", { ...form, additionalPaid: Number(form.additionalPaid) });
        }}><Field name="additionalPaid" label="심화솔루션과정 추가 입금금액" type="number" initial={100000} required /><Field name="reason" label="상품 변경 및 추가 입금 근거" required /><button className={buttonClass} disabled={busy || record.paymentStatus !== "paid"}>심화솔루션과정으로 변경</button></form> : null}
      </div> : null}
      {tab === 2 ? <div className="grid max-w-4xl gap-5">
        <p className="text-sm leading-7">{record.workbookVersion ? "신청에 연결된 교재" : "현재 발송 가능한 교재"} · {book ? `${book.title} ${book.versionLabel}` : "준비된 교재 없음"}<br />{String(record.deliveryType || "")} · {String(record.deliveryName || "")} · {String(record.deliveryAddress || "")}<br />발송일 {dateOnly(record.shipment?.sentAt)}</p>
        {book ? <div className="flex flex-wrap gap-2">{book.files.map((file) => <button key={file.id} className={buttonClass} onClick={() => void execute(async () => {
          const res = await callPrisonApi(`workbook-file?id=${book.id}&fileId=${file.id}`);
          downloadPrisonBlob(await res.blob(), file.name);
        }, "", false)}>{file.type || "교재"} 다운로드</button>)}<button className={buttonClass} onClick={() => void execute(async () => {
          const { default: JSZip } = await import("jszip");
          const zip = new JSZip();
          for (const file of book.files) {
            const response = await callPrisonApi(`workbook-file?id=${book.id}&fileId=${file.id}`);
            zip.file(safeFilename(file.name), await response.blob());
          }
          downloadPrisonBlob(await zip.generateAsync({ type: "blob" }), "수용자교육_교육자료.zip");
        }, "", false)}>전체 교육자료 다운로드</button></div> : null}
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={(event) => {
          const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          const form = fieldsFrom(event);
          void mutate("shipment", { ...form, sent: submitter?.value === "sent", checklistComplete: Boolean(form.checklistComplete), delivered: Boolean(form.delivered), resend: Boolean(form.resend) });
        }}>
          <Field name="method" label="발송 방법" initial={record.shipment?.method} required />
          <Field name="tracker" label="등기번호 또는 운송장번호" initial={record.shipment?.tracker} />
          <Field name="memo" label="배송 메모" initial={record.shipment?.memo} />
          <Field name="reason" label="처리 사유" required />
          <div className="flex flex-wrap gap-3 sm:col-span-2">{[["checklistComplete", "교재 및 작성자료 준비를 확인했습니다."], ["delivered", "배송 확인"], ["resend", "재발송"]].map(([name, label]) => <label key={name} className="flex items-center gap-2 text-sm"><input type="checkbox" name={name} />{label}</label>)}</div>
          <button className={buttonClass} disabled={busy}>발송정보 저장</button><button className={primaryClass} value="sent" disabled={busy || !book}>교재 발송 완료 처리</button>
        </form>
      </div> : null}
      {tab === 3 ? <div className="grid gap-5">
        <div className="grid gap-4 md:grid-cols-2">
          <form className="grid gap-3 rounded-lg border border-slate-200 p-4" onSubmit={(event) => {
            const form = fieldsFrom(event);
            void mutate("stage", form);
          }}><h3 className="font-bold">진행상태 변경</h3>
            <select name="stage" className={inputClass} defaultValue={record.stage}>{PRISON_STAGES.slice(0, 8).filter((stage) => stage !== "교재 발송 완료").map((stage) => <option key={stage}>{stage}</option>)}</select>
            <Field name="reason" label="변경 사유" required /><button className={buttonClass} disabled={busy}>상태 저장</button>
          </form>
          {manual ? <div className="grid content-start gap-2 rounded-lg border border-slate-200 p-4">
            <h3 className="font-bold">교육 이수 승인</h3><p className="text-sm text-slate-700">직접 등록한 교육생은 등록과 동시에 교육 이수 승인으로 처리됩니다. 별도 승인 절차가 필요 없습니다.</p>
          </div> : <form className="grid gap-3 rounded-lg border border-slate-200 p-4" onSubmit={(event) => void mutate("approve", fieldsFrom(event), "교육 이수를 승인했습니다.")}>
            <h3 className="font-bold">교육 이수 승인</h3><p className="text-sm text-slate-700">결제 확인과 교육기간, 필수 제출자료의 검토가 완료되어야 합니다. 필수 자료 {record.requiredTypes.join(", ") || "과정 공통"}.</p>
            <Field name="reason" label="이수 승인 근거" required /><button className={primaryClass} disabled={busy || record.paymentStatus !== "paid"}>교육 이수 승인</button>
          </form>}
        </div>
        <form className="grid gap-3 rounded-lg border border-slate-200 p-4 sm:grid-cols-2" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const files = form.getAll("files");
          if (form.get("replace") && files.length > 1) { setMessage("기존 자료 교체는 파일 한 개를 선택해 주세요."); return; }
          void execute(async () => {
            for (const file of files) {
              const single = new FormData();
              for (const field of ["type", "title", "replace"]) single.set(field, String(form.get(field) || ""));
              single.set("file", file);
              await callPrisonApi(path("file"), single);
            }
          }, "작성자료를 저장했습니다.");
        }}>
          <h3 className="font-bold sm:col-span-2">자필 작성자료 등록</h3>
          <Field name="type" label="자료 유형"><select name="type" required className={inputClass}>{[...new Set([...record.requiredTypes, ...defaultTypes])].map((type) => <option key={type}>{type}</option>)}</select></Field>
          <Field name="title" label="자료 제목" required />
          <Field name="replace" label="교체할 기존 자료"><select name="replace" className={inputClass}><option value="">새 자료 추가</option>{record.materials.filter((file) => file.active !== false).map((file) => <option key={file.id} value={file.id}>{file.title || file.name}</option>)}</select></Field>
          <Field name="files" label="PDF 및 이미지"><input name="files" type="file" multiple accept=".pdf,.jpg,.jpeg,.png" required className={inputClass} /></Field>
          <button className={primaryClass} disabled={busy}>작성자료 저장</button>
        </form>
        {record.materials.map((file) => <div className="rounded-lg border border-slate-200 p-4" key={file.id}>
          <p className="font-bold">{file.title || file.name} · {file.active === false ? "이전 버전" : tags.get(file.reviewStatus)} · {dateOnly(file.submittedAt)}</p>
          <div className="my-2 flex flex-wrap gap-2"><button className={buttonClass} onClick={() => void showFile(file, "open")}>미리보기</button><button className={buttonClass} onClick={() => void showFile(file, "download")}>다운로드</button></div>
          {file.active !== false ? <form className="grid gap-2 sm:grid-cols-[160px_1fr_auto]" onSubmit={(event) => void mutate("review", { ...fieldsFrom(event), fileId: file.id })}><select name="status" defaultValue={file.reviewStatus} className={inputClass}>{[...tags].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select><input name="reason" aria-label="개별 검토의견" placeholder="개별 검토의견" required defaultValue={file.reviewNote || ""} className={inputClass} /><button className={primaryClass} disabled={busy}>검토 저장</button></form> : null}
        </div>)}
      </div> : null}
      {tab === 4 ? <div className="grid gap-5">
        <div className="grid gap-1 text-sm text-slate-700">
          <p>{record.studentName} · {dateOnly(record.studentBirthDate)} · {record.facility || "수용기관 미등록"} · {record.prisonerNumber || "수용번호 없음"}</p>
          <p>{record.studyCourseTitle} · {record.productTitle} · {dateOnly(record.educationStart)} ~ {dateOnly(record.educationEnd)}</p>
          {!facilityChecked && <p role="status">교육생 성명과 생년월일을 입력해 주세요. 문서에 출력되는 항목입니다.</p>}
          {!paid && <p role="status">{record.paymentId ? "연결된 결제가 결제 완료여야 발급할 수 있습니다." : "결제상태가 취소 또는 환불이라 발급할 수 없습니다. 결제정보 탭에서 결제상태를 확인해 주세요."}</p>}
          {!periodComplete && <p role="status">{direct ? `교육 시작일과 종료일을 입력해 주세요(현재 ${record.educationStart || "시작일 없음"} ~ ${record.educationEnd || "종료일 없음"}). 신청정보 탭에서 고칠 수 있습니다.` : `교육기간(${record.educationStart || "시작일 없음"} ~ ${record.educationEnd || "종료일 없음"})이 끝난 뒤에 정식 발급할 수 있습니다. 미리보기는 가능합니다.`}</p>}
        </div>
        <fieldset className="flex flex-wrap gap-3">
          <legend className="text-sm font-bold">일괄 발급 대상</legend>
          {missing.map((kind) => <label key={kind} className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={selected.includes(kind)} onChange={(event) => {
              const checked = event.target.checked;
              setSelected((prior) => checked ? [...prior, kind] : prior.filter((value) => value !== kind));
            }} />{PRISON_DOCUMENTS[kind]}
          </label>)}
        </fieldset>
        {kinds.map((kind) => <DocumentEditor key={kind + (record.documents[kind]?.updatedAt || "") + (template?.version || "")} kind={kind} application={record} template={template} workbookLabel={book?.id === record.workbookVersion ? book?.versionLabel : undefined} busy={busy} preparable={preparable(kind)} versions={versions.filter((version) => version.kind === kind)}
          onSave={(content, final) => officialApi || kind === "opinion" ? mutate("draft", { kind, content, final })
            : Promise.resolve(setMessage("API 서버가 이전 버전이라 공식 문서 항목이 지워질 수 있어 저장하지 않았습니다. 기존 초안은 그대로 보존됩니다."))}
          onPreview={(content) => void execute(async () => {
            const blob = await buildPrisonPdf({ kind, title: PRISON_DOCUMENTS[kind], number: "발급 전", issuedAt: prisonKoreaDate(),
              studentName: record.studentName, studentBirthDate: record.studentBirthDate, course: record.studyCourseTitle,
              educationStart: record.educationStart, educationEnd: record.educationEnd, content, prisonerNumber: record.prisonerNumber,
              facility: record.facility, confirmed: approved, requiredMaterialsReviewed: prisonMaterialsReviewed(record.materials.map((file) => ({ ...file, type: file.type || "" })), record.requiredTypes),
              submittedMaterials: record.materials.filter((file) => file.active !== false).map((file) => file.title || file.type || file.name) }, true);
            setBlob(blob, PRISON_DOCUMENTS[kind]);
          }, "", false)}
          onIssue={() => {
            const reason = record.documents[kind]?.currentNumber ? window.prompt("정정 또는 재발급 사유를 입력해 주세요.") : "";
            if (reason !== null && (!record.documents[kind]?.currentNumber || reason.trim())) issue([kind], reason);
          }} onCancel={() => {
            const reason = window.prompt("발급 취소 사유를 입력해 주세요.");
            if (reason?.trim()) void mutate("cancel-document", { kind, reason });
          }} onFile={showFile} />)}
        <div className="flex flex-wrap gap-2">
          <button className={buttonClass} disabled={busy || Boolean(baseMissing.length)} onClick={() => void bundle("zip", false)}>전체 발급문서 ZIP</button>
          <button className={buttonClass} disabled={busy || Boolean(baseMissing.length)} onClick={() => void bundle("pdf", false)}>전체 발급문서 통합 PDF</button>
          <button className={buttonClass} disabled={busy || Boolean(baseMissing.length)} onClick={() => void bundle("zip", true)}>자필 작성자료 포함 ZIP</button>
          <button className={primaryClass} disabled={busy || Boolean(missing.length)} onClick={() => {
            const reason = window.prompt("확인한 수령 권한과 전달 방법을 입력해 주세요.");
            if (reason?.trim()) void mutate("delivered", { reason });
          }}>자료 전달 완료</button>
        </div>
      </div> : null}
      {tab === 5 ? <div className="grid gap-3">{history.length ? history.map((event) => <article key={event.id} className="border-b border-slate-200 pb-3"><h3 className="font-bold">{event.action} · {new Date(event.createdAt).toLocaleString("ko-KR")}</h3><p className="break-all text-sm text-slate-700">{event.actor} {event.reason ? `· ${event.reason}` : ""}</p><p className="break-all text-xs text-slate-500">{JSON.stringify(event.before)} → {JSON.stringify(event.after)}</p></article>) : <p className="text-sm">처리이력이 없습니다.</p>}</div> : null}
    </div>
    {preview ? <div role="dialog" aria-modal="true" aria-label="자료 미리보기" className="fixed inset-0 z-[100] grid place-items-center bg-black/55 p-3">
      <div className="flex h-[90vh] w-full max-w-5xl flex-col rounded-lg bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><strong>{preview.title}</strong><div className="flex gap-2"><a className={buttonClass} href={preview.url} target="_blank" rel="noreferrer">새 창에서 보기 및 인쇄</a><button className={buttonClass} onClick={() => setPreview(undefined)}>닫기</button></div></div>
        {preview.mime.startsWith("image/") ? <img className="min-h-0 flex-1 object-contain" src={preview.url} alt={preview.title} /> : <iframe title={preview.title} src={preview.url} className="min-h-0 w-full flex-1 rounded border-0" />}
      </div>
    </div> : null}
  </section>;
}

function DocumentEditor({ kind, application, template, workbookLabel, busy, preparable, versions, onSave, onPreview, onIssue, onCancel, onFile }: {
  kind: PrisonDocumentKind; application: Application; template: ReturnType<typeof getPrisonDocumentTemplate>; workbookLabel?: string; busy: boolean; preparable: boolean;
  versions: DocumentVersion[]; onSave: (content: PrisonDraftFields, final: boolean) => Promise<void>; onPreview: (content: PrisonDraftFields) => void;
  onIssue: () => void; onCancel: () => void; onFile: (file: StoredFile, mode: "open" | "download") => Promise<void>;
}) {
  const saved = application.documents[kind];
  const automatic = kind !== "opinion" ? template?.content : undefined;
  // A saved draft missing official fields (saved through an older API) shows them from the template.
  const initial = { ...blankContent, ...(saved ? getOfficialPrisonDraft(kind, saved, template)?.content : automatic) };
  const [content, setContent] = useState<PrisonDraftFields>(initial);
  const [editing, setEditing] = useState(false);
  const dirty = JSON.stringify(content) !== JSON.stringify(initial);
  const allowedFields = kind === "opinion" ? prisonOpinionFields
    : kind === "completion" ? prisonDocumentFields.filter(([field]) => field === "certificateBody" || field === "certificateSummary") : prisonDocumentFields.filter(([field]) => !field.startsWith("certificate"));
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty) event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  return <details open className="rounded-lg border border-slate-200 p-4">
    <summary className="cursor-pointer font-black text-[#173968]">{PRISON_DOCUMENTS[kind]}</summary>
    <p className="mt-2 text-sm text-slate-700">{saved?.currentVersion ? "발급 완료" : saved?.draftStatus === "ready" ? "최종저장" : saved?.draftStatus === "draft" ? "임시저장" : "미작성"} · 발급번호 {saved?.currentNumber || "—"} · 수정일 {dateOnly(saved?.updatedAt)} · 발급일 {dateOnly(saved?.issuedAt)} {dirty ? "· 저장되지 않은 변경사항" : ""}</p>
    <div className="mt-4 grid gap-3">
      <p className="text-sm text-slate-700">{application.studyCourseTitle} · 교재 {workbookLabel || "배정 버전 미확인"} · 문서 서식 {PRISON_OFFICIAL_TEMPLATE}
        {kind !== "opinion" && (template ? ` · 자동 생성 문구 · ${template.source}` : " · 자동 생성 문구 없음(검토 양식 등록 필요)")}</p>
      {editing ? allowedFields.map(([key, label]) => <Field key={key} name={key} label={label}>
        <textarea rows={kind === "detail" ? 5 : 3} maxLength={PRISON_TEMPLATE_FIELDS[key]} className={inputClass} value={content[key]}
          onChange={(event) => setContent({ ...content, [key]: event.target.value })} />
      </Field>) : <details className="rounded border border-slate-200 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">문서 내용 보기{kind === "detail" ? ` · 주요 교육내용 ${["curriculum", "cbt", "compliance", "reflection"].reduce((count, key) => count + prisonFieldSections(content[key as keyof PrisonDraftFields], "").length, 0)}개 영역` : ""}</summary>
        {allowedFields.filter(([key]) => content[key]).map(([key, label]) => <div key={key} className="mt-2 text-sm">
        <strong>{label}</strong>{prisonFieldSections(content[key], "").map((section, index) => <div key={index} className="mt-1">
          {section.heading && <p className="font-bold text-slate-800">{section.heading}</p>}
          {section.paragraphs.map((paragraph, line) => <p key={line} className="whitespace-pre-wrap break-words">{paragraph}</p>)}
        </div>)}
      </div>)}
      </details>}
      {editing && kind === "detail" && <p className="text-xs text-slate-600">‘### 제목’으로 시작하는 줄은 상세내역서의 소제목이 됩니다.</p>}
      <div className="flex flex-wrap gap-2">
        <button className={buttonClass} disabled={busy} onClick={() => setEditing(!editing)}>{editing ? "편집 접기" : "내용 확인 및 수정"}</button>
        {automatic && <button className={buttonClass} disabled={busy} onClick={() => {
          if ((saved || dirty) && !window.confirm("현재 작성 내용을 교재 양식으로 바꿀까요? 저장 전까지 기존 초안은 보존됩니다.")) return;
          setContent({ ...blankContent, ...automatic });
        }}>자동 생성</button>}
        {editing && <>
          <button className={buttonClass} disabled={busy} onClick={() => void onSave(content, false)}>임시저장</button>
          <button className={buttonClass} disabled={busy} onClick={() => void onSave(content, true)}>최종저장</button>
        </>}
        <button className={buttonClass} disabled={busy} onClick={() => onPreview(content)}>A4 미리보기</button>
        <button className={primaryClass} disabled={busy || !preparable || dirty} onClick={onIssue}>{saved?.currentVersion ? "정정·재발급" : "PDF 발급"}</button>
        {saved?.currentVersion ? <button className={buttonClass} disabled={busy} onClick={onCancel}>발급 취소</button> : null}
      </div>
      {versions.map((version) => <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3 text-sm" key={version.id}>
        <span className="min-w-0 break-all">{version.number} · {dateOnly(version.issuedAt)} · {version.id === saved?.currentVersion ? "현재 유효" : "이전 발급본"}{version.reason ? ` · ${version.reason}` : ""}</span><button className={buttonClass} onClick={() => void onFile(version, "open")}>보기 및 인쇄</button><button className={buttonClass} onClick={() => void onFile(version, "download")}>PDF 다운로드</button>
      </div>)}
    </div>
  </details>;
}
