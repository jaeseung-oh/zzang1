"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import PrisonApplicationFields, { type PrisonApplicationFieldsValue } from "@/app/components/prison-application-fields";
import { formatApplicationKrw, prisonEducationProducts } from "@/lib/course/application-products";
import { PRISON_DOCUMENTS, PRISON_PAYMENT_METHODS, PRISON_TEMPLATE_FIELDS, prisonStageLabel, normalizePrisonApplicationRecord } from "@/lib/prison/workflow";
import { platformCourseCategories } from "@/lib/course/platform-courses";
import {
  callPrisonApi, downloadPrisonBlob, exportPrisonRows, type Application, type PrisonCourseSettings, type WorkbookVersion,
} from "./admin-service";
import PrisonAdminDetail from "./prison-admin-detail";
import { hasPrisonCourseTemplate } from "@/lib/prison/course-templates";
import { prisonDocumentFields } from "@/lib/prison/pdf";

export const inputClass = "min-h-10 w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm";
export const buttonClass = "inline-flex min-h-10 items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-bold text-[#173968] hover:bg-slate-50 disabled:opacity-50";
export const primaryClass = "prison-admin-primary inline-flex min-h-10 items-center justify-center rounded-md border px-3 py-1.5 text-sm font-bold disabled:opacity-50";

export function Field({ name, label, children, initial = "", type = "text", required = false }: {
  name: string; label: string; children?: ReactNode; initial?: string | number; type?: string; required?: boolean;
}) {
  return <label className="grid gap-1.5 text-sm font-semibold text-slate-700">{label}
    {children ?? <input name={name} type={type} required={required} defaultValue={initial} className={inputClass} />}
  </label>;
}

const paymentLabels: Record<string, string> = { pending: "입금대기", awaiting_deposit: "입금대기", paid: "결제 완료", cancelled: "취소", refunded: "환불" };
export const paymentLabel = (status: string) => paymentLabels[status] || status;
export const dateOnly = (value?: string) => value?.slice(0, 10) || "—";
const issued = (row: Application) => Object.keys(PRISON_DOCUMENTS).every((kind) => row.documents[kind as keyof typeof PRISON_DOCUMENTS]?.currentVersion);
const stats: [string, (row: Application) => boolean][] = [
  ["전체 신청", () => true],
  ["입금대기", (row) => ["pending", "awaiting_deposit"].includes(row.paymentStatus)],
  ["교재 제작 필요", (row) => row.stage === "교재 제작 필요"],
  ["교재 발송대기", (row) => row.stage === "교재 준비 중"],
  ["교육 진행 중", (row) => ["교재 발송 완료", "교육 진행 중"].includes(row.stage)],
  ["작성자료 회신 완료", (row) => row.stage === "작성자료 회신 완료"],
  ["검토 대기", (row) => ["제출자료 검토 중", "추가 작성자료 요청"].includes(row.stage)],
  ["문서 발급 완료", issued],
];

export default function PrisonAdmin() {
  const [rows, setRows] = useState<Application[]>([]);
  const [courses, setCourses] = useState<PrisonCourseSettings[]>([]);
  const [view, setView] = useState("list");
  const [activeId, setActiveId] = useState("");
  const [filter, setFilter] = useState(0);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [productId, setProductId] = useState("");
  const [issuedFilter, setIssuedFilter] = useState("");
  const [dueBy, setDueBy] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setMessage("");
    try {
      const [applicationResult, courseResult] = await Promise.all([callPrisonApi("applications"), callPrisonApi("courses")]);
      const applicationData = await applicationResult.json();
      const courseData = await courseResult.json();
      setRows(applicationData.applications.map(normalizePrisonApplicationRecord).sort((a: Application, b: Application) => b.appliedAt.localeCompare(a.appliedAt)));
      setCourses(courseData.courses);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "목록을 불러오지 못했습니다.");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { void load(); }, []);

  const term = search.trim().toLowerCase();
  const shown = rows.filter((row) => stats[filter][1](row)
    && (!term || [row.id, row.studentName, row.applicantName, row.applicantPhone, row.studyCourseTitle, row.facility, row.assignedTo, dateOnly(row.appliedAt), row.stage].join(" ").toLowerCase().includes(term))
    && (!status || paymentLabel(row.paymentStatus) === status)
    && (!productId || row.productId === productId)
    && (!issuedFilter || issued(row) === (issuedFilter === "yes"))
    && (!dueBy || Boolean(row.dueDate && row.dueDate <= dueBy)));

  function open(id: string) {
    setActiveId(id);
    setView("detail");
    setMessage("");
  }

  async function exportRows() {
    const reason = window.prompt("엑셀 다운로드 사유를 입력해 주세요.");
    if (!reason?.trim()) return;
    try {
      const response = await callPrisonApi("export", { ids: shown.map((row) => row.id), reason });
      const { rows: exported } = await response.json();
      downloadPrisonBlob(await exportPrisonRows(exported), "수용자교육_신청내역.xlsx");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "엑셀 파일을 만들지 못했습니다.");
    }
  }

  return (
    <main className="mx-auto min-h-[65vh] max-w-[1450px] px-4 py-8 text-slate-950 sm:px-6">
      <Link href="/admin/dashboard/" className="text-sm font-bold text-[#173968] underline">관리자 대시보드</Link>
      <h1 className="mt-3 text-3xl font-black text-[#173968]">수용자교육 관리</h1>
      <div className="my-5 flex flex-wrap gap-2">
        <button className={buttonClass} onClick={() => { setView("list"); void load(); }}>전체 신청내역</button>
        <button className={primaryClass} onClick={() => setView("create")}>+ 수용자교육 직접 등록</button>
        <button className={buttonClass} onClick={() => setView("courses")}>교육과정별 교재 관리</button>
        <button className={buttonClass} onClick={() => { setView("list"); setFilter(7); }}>문서 발급내역</button>
      </div>
      {message ? <p role="status" className="my-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{message}</p> : null}
      {view === "create" ? <DirectRegistration courses={courses} onSaved={(id) => { open(id); void load(); }} /> : null}
      {view === "courses" ? <CourseManager courses={courses} onSaved={load} /> : null}
      {view === "detail" ? <PrisonAdminDetail key={activeId} id={activeId} courses={courses} /> : null}
      {view === "list" ? <>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 xl:grid-cols-8">
          {stats.map(([label, match], index) => <button key={label} aria-pressed={filter === index} className={`rounded-lg border p-3 text-left text-sm ${filter === index ? "border-[#173968] bg-[#EEF4FB]" : "border-slate-200 bg-white"}`} onClick={() => setFilter(index)}><span className="block font-semibold">{label}</span><strong className="mt-2 block text-xl">{rows.filter(match).length}</strong></button>)}
        </div>
        <div className="my-5 grid items-end gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Field name="search" label="이름·연락처·과정·시설·신청일·담당자"><input className={inputClass} value={search} onChange={(event) => setSearch(event.target.value)} /></Field>
          <Field name="payment" label="결제 상태"><select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value)}><option value="">전체</option>{[...new Set(Object.values(paymentLabels))].map((value) => <option key={value}>{value}</option>)}</select></Field>
          <Field name="product" label="상품"><select className={inputClass} value={productId} onChange={(event) => setProductId(event.target.value)}><option value="">전체</option>{prisonEducationProducts.map((product) => <option key={product.id} value={product.id}>{product.planId === "basic" ? "기본과정" : "심화솔루션과정"}</option>)}</select></Field>
          <Field name="issued" label="문서 발급"><select className={inputClass} value={issuedFilter} onChange={(event) => setIssuedFilter(event.target.value)}><option value="">전체</option><option value="yes">발급 완료</option><option value="no">진행 중</option></select></Field>
          <Field name="due" label="자료 제출 희망일 이전"><input className={inputClass} type="date" value={dueBy} onChange={(event) => setDueBy(event.target.value)} /></Field>
          <button className={buttonClass} disabled={!shown.length} onClick={() => void exportRows()}>엑셀 다운로드</button>
        </div>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full min-w-[1300px] text-left text-sm">
            <thead className="bg-[#EEF4FB] text-[#173968]"><tr>{["신청번호", "신청일", "실제 교육생", "신청자", "연락처", "교육과정", "상품", "결제금액", "결제상태", "수용시설", "교재 상태", "교육 진행", "제출 희망일", "담당자", "발급상태", "상세"].map((label) => <th key={label} className="px-3 py-2">{label}</th>)}</tr></thead>
            <tbody>
              {shown.map((row) => {
                const due = row.dueDate && Math.abs(new Date(row.dueDate).getTime() - Date.now()) < 7 * 86400000;
                return <tr key={row.id} className="border-t border-slate-200 align-top">
                  <td className="max-w-32 break-all p-3">{row.id}</td><td className="p-3">{dateOnly(row.appliedAt)}</td><td className="p-3 font-bold">{row.studentName}</td><td className="p-3">{row.applicantName}</td><td className="p-3">{row.applicantPhone}</td>
                  <td className="p-3">{row.studyCourseTitle}</td><td className="p-3 whitespace-nowrap">{row.productId.endsWith("-basic") ? "기본" : "심화"}</td><td className="p-3 whitespace-nowrap">{row.paidAmount === null ? "—" : formatApplicationKrw(row.paidAmount + (row.additionalPaid || 0))}</td>
                  <td className="p-3">{paymentLabel(row.paymentStatus)}</td><td className="p-3">{row.facility || "—"}</td><td className="p-3">{row.shipment?.sentAt ? "발송 완료" : row.workbookVersion ? "준비 중" : "제작 필요"}</td><td className="p-3">{prisonStageLabel(row)}</td>
                  <td className={`p-3 ${due ? "font-black text-amber-800" : ""}`}>{dateOnly(row.dueDate)}</td><td className="p-3">{row.assignedTo || "—"}</td><td className="p-3">{issued(row) ? "발급 완료" : "진행 중"}</td>
                  <td className="p-3"><button className={buttonClass} onClick={() => open(row.id)}>열기</button></td>
                </tr>;
              })}
            </tbody>
          </table>
          {loading || !shown.length ? <p className="p-5 text-sm text-slate-600">{loading ? "신청내역을 불러오는 중입니다." : "해당하는 신청이 없습니다."}</p> : null}
        </div>
      </> : null}
    </main>
  );
}

function DirectRegistration({ courses, onSaved }: { courses: PrisonCourseSettings[]; onSaved: (id: string) => void }) {
  const [fields, setFields] = useState<PrisonApplicationFieldsValue>({});
  const [productId, setProductId] = useState<string>(prisonEducationProducts[0].id);
  const product = prisonEducationProducts.find((item) => item.id === productId) || prisonEducationProducts[0];
  const [amount, setAmount] = useState<number>(product.price);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      const response = await callPrisonApi("create", { ...params, application: fields, productId, paidAmount: amount, paid: params.paid === "on" });
      const { id } = await response.json();
      onSaved(id);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "등록할 수 없습니다.");
    } finally { setBusy(false); }
  }
  // noValidate: entries such as "모름" in an email field must not block registration; the server keeps them in the notes.
  return <form onSubmit={submit} noValidate className="grid max-w-4xl gap-5 rounded-xl border border-slate-200 p-5 sm:p-7">
    <h2 className="text-xl font-black text-[#173968]">수용자교육 직접 등록</h2>
    <p className="text-sm text-slate-600">교육과정, 교육생 성명·생년월일, 교육 시작일·종료일만 있으면 등록됩니다(수료증에 출력되는 항목). 나머지는 비워 두어도 됩니다.</p>
    <Field name="productId" label="신청 상품"><select value={productId} className={inputClass} onChange={(event) => {
      const next = prisonEducationProducts.find((item) => item.id === event.target.value);
      if (next) { setProductId(next.id); setAmount(next.price); }
    }}>{prisonEducationProducts.map((item) => <option key={item.id} value={item.id}>{item.title} · {formatApplicationKrw(item.price)}</option>)}</select></Field>
    <PrisonApplicationFields value={fields} onChange={setFields} courses={courses} />
    <div className="grid gap-3 border-t border-slate-200 pt-4 sm:grid-cols-2">
      <Field name="appliedAt" label="신청일" type="date" />
      <Field name="assignedTo" label="담당 관리자" />
      <Field name="educationStart" label="교육 시작일" type="date" />
      <Field name="educationEnd" label="교육 종료일" type="date" />
      <Field name="uid" label="연결 회원 UID (선택)" />
      <Field name="paymentId" label="기존 결제번호 (선택)" />
      <Field name="source" label="결제방법"><select name="source" defaultValue="계좌이체" className={inputClass}>{PRISON_PAYMENT_METHODS.map((method) => <option key={method}>{method}</option>)}</select></Field>
      <Field name="paidAmount" label={`실제 결제금액 (교육비 ${formatApplicationKrw(product.price)})`}><input value={amount} min="0" type="number" className={inputClass} onChange={(event) => setAmount(Number(event.target.value))} /></Field>
      <Field name="payerName" label="입금자명" />
      <Field name="paidAt" label="실제 입금일" type="date" />
      <Field name="reason" label="결제 및 내부 메모" />
      <label className="flex items-center gap-2 self-end py-2 text-sm font-bold"><input name="paid" type="checkbox" />입금 확인</label>
    </div>
    {error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null}
    <button className={primaryClass} disabled={busy}>수용자교육 신청 등록</button>
  </form>;
}

function CourseManager({ courses, onSaved }: { courses: PrisonCourseSettings[]; onSaved: () => Promise<void> }) {
  const [courseId, setCourseId] = useState(courses[0]?.id || "");
  const [versions, setVersions] = useState<WorkbookVersion[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [versionId, setVersionId] = useState("");
  const saved = courses.find((course) => course.id === courseId);
  const catalog = [...new Map([
    ...platformCourseCategories.map((course) => [course.slug, { id: course.slug, title: course.title }] as const),
    ...courses.map((course) => [course.id, course] as const),
  ]).values()];
  const courseTitle = catalog.find((course) => course.id === courseId)?.title || "";
  async function listVersions() {
    if (!courseId) return;
    const response = await callPrisonApi("workbooks?id=" + encodeURIComponent(courseId));
    setVersions((await response.json()).versions);
  }
  useEffect(() => {
    setVersionId("");
    setVersions([]);
    void listVersions().catch((error) => setMessage(error.message));
  // Only the selected course changes the requested version list.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  async function saveWorkbookTemplate(event: FormEvent<HTMLFormElement>, workbookId: string) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await callPrisonApi("workbook-document-template", {
        workbookId,
        reviewed: data.get("reviewed") === "on",
        template: {
          source: data.get("source"),
          content: Object.fromEntries(prisonDocumentFields.map(([key]) => [key, String(data.get(key) || "")])),
        },
      });
      await listVersions();
      setMessage("검토한 교재 기반 문서 양식을 등록했습니다.");
    } catch (error) {
      setMessage((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function saveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    try {
      await callPrisonApi("course", { id: courseId, title: courseTitle, active: form.has("active"), basic: form.has("basic"), advanced: form.has("advanced"),
        workbookStatus: form.get("workbookStatus"), requiredTypes: String(form.get("requiredTypes") || "").split("\n"),
        educationPurpose: form.get("educationPurpose"), curriculum: form.get("curriculum") });
      setMessage("과정 설정을 저장했습니다.");
      await onSaved();
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("courseId", courseId);
    form.set("versionId", versionId);
    form.set("publish", form.has("publish") ? "true" : "false");
    setBusy(true);
    try {
      const result = await callPrisonApi("workbook", form);
      const { id } = await result.json();
      setVersionId(form.get("publish") === "true" ? "" : id);
      setMessage("교재 파일을 저장했습니다.");
      await listVersions();
      await onSaved();
    } catch (error) { setMessage((error as Error).message); }
    finally { setBusy(false); }
  }
  return <section className="grid max-w-4xl gap-5 rounded-xl border border-slate-200 p-5">
    <h2 className="text-xl font-black text-[#173968]">교육과정별 전문교재 및 이수 양식</h2>
    <Field name="course" label="교육과정"><select className={inputClass} value={courseId} onChange={(event) => setCourseId(event.target.value)}><option value="">선택</option>{catalog.map((course) => <option key={course.id} value={course.id}>{course.title}</option>)}</select></Field>
    <button className={buttonClass} disabled={busy} onClick={async () => {
      if (!window.confirm("기존 과정 설정을 유지하면서 전체 교육과정의 수용자교육 신청을 활성화할까요?")) return;
      setBusy(true);
      try { await callPrisonApi("enable-courses", { courses: catalog.map(({ id, title }) => ({ id, title })) }); setMessage("전체 과정의 수용자 신청을 활성화했습니다."); await onSaved(); }
      catch (error) { setMessage((error as Error).message); } finally { setBusy(false); }
    }}>전체 교육과정 신청 활성화</button>
    {courseId ? <>
      <p className="rounded-lg bg-[#F5F7FA] p-3 text-sm" role="note">{hasPrisonCourseTemplate(courseId)
        ? "문서 자동 생성: 리셋 공식 교육과정 문서의 수료증 본문, 교육목적, 세부 교육내용, 인지행동·준법의식 교육, 실천계획이 신청 건을 열 때 자동으로 들어갑니다. 교재 버전에 검토 양식을 등록하면 그 양식이 우선합니다."
        : "문서 자동 생성 문구 없음: 이 과정은 교재 버전에 검토된 문서 양식을 등록해야 자동 생성됩니다."}</p>
      <form key={courseId + String(saved?.active)} onSubmit={saveCourse} className="grid gap-4">
        <div className="flex flex-wrap gap-4">{[["active", "수용자교육 활성"], ["basic", "기본과정 신청 허용"], ["advanced", "심화과정 신청 허용"]].map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" name={key} defaultChecked={Boolean(saved?.[key as "active" | "basic" | "advanced"])} />{label}</label>)}</div>
        <Field name="status" label="교재 제작상태"><select name="workbookStatus" defaultValue={saved?.workbookStatus || "미제작"} className={inputClass}>{["미제작", "제작 중", "제작 완료", "개정 중"].map((status) => <option key={status}>{status}</option>)}</select></Field>
        <Field name="required" label="필수 제출자료 (한 줄에 하나)"><textarea name="requiredTypes" rows={3} defaultValue={saved?.requiredTypes?.join("\n")} className={inputClass} /></Field>
        <Field name="purpose" label="교육이수상세내역서 기본 교육 목적"><textarea name="educationPurpose" rows={3} defaultValue={saved?.educationPurpose} className={inputClass} /></Field>
        <Field name="curriculum" label="실제 교재 기준 세부 교육내용"><textarea name="curriculum" rows={6} defaultValue={saved?.curriculum} className={inputClass} /></Field>
        <button className={primaryClass} disabled={busy}>과정 설정 저장</button>
      </form>
      {saved ? <form key={courseId + versionId} onSubmit={upload} className="grid gap-4 border-t border-slate-200 pt-4">
        <h3 className="font-bold text-[#173968]">교재와 작성자료 파일 등록</h3>
        <Field name="version" label="파일을 추가할 버전"><select className={inputClass} value={versionId} onChange={(event) => setVersionId(event.target.value)}><option value="">새 버전</option>{versions.filter((version) => !version.published).map((version) => <option key={version.id} value={version.id}>{version.versionLabel}</option>)}</select></Field>
        <Field name="title" label="교재명" required initial={versions.find((version) => version.id === versionId)?.title} />
        <Field name="versionLabel" label="버전 명칭" required initial={versions.find((version) => version.id === versionId)?.versionLabel} />
        <Field name="pages" type="number" label="교재 페이지 수" initial={versions.find((version) => version.id === versionId)?.pages || 0} />
        <Field name="type" label="파일 분류" required />
        <Field name="file" label="PDF, DOCX, JPG 또는 PNG"><input name="file" type="file" required accept=".pdf,.docx,.jpg,.jpeg,.png" className={inputClass} /></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="publish" />이 파일 등록 후 버전을 확정하고 발송에 사용</label>
        <button className={primaryClass} disabled={busy}>파일 등록</button>
      </form> : null}
      <div className="space-y-3">{versions.map((version) => <div key={version.id} className="rounded-lg border border-slate-200 p-3">
        <p className="font-bold">{version.title} · {version.versionLabel} · {version.published ? "확정" : "작업 중"}</p>
        <ul className="mt-2 grid gap-2">{version.files.map((file) => <li key={file.id}><button className={buttonClass} onClick={async () => {
          try { const response = await callPrisonApi(`workbook-file?id=${version.id}&fileId=${file.id}`); downloadPrisonBlob(await response.blob(), file.name); }
          catch (error) { setMessage((error as Error).message); }
        }}>{file.type || "자료"} · {file.name}</button></li>)}</ul>
        {version.documentTemplate ? <p className="mt-3 text-sm">문서 양식 {version.documentTemplate.version} · {version.documentTemplate.source}</p>
          : version.published && <details className="mt-3">
            <summary className="cursor-pointer font-bold">검토된 문서 양식 등록</summary>
            <form className="mt-3 grid gap-3" onSubmit={(event) => void saveWorkbookTemplate(event, version.id)}>
              <Field name="source" label="교재명·버전·근거 페이지" required />
              {prisonDocumentFields.map(([key, label]) => <Field key={key} name={key} label={label}>
                <textarea name={key} rows={3} maxLength={PRISON_TEMPLATE_FIELDS[key]} className={inputClass}
                  required={["purpose", "curriculum", "certificateBody", "certificateSummary", "criteria"].includes(key)} />
              </Field>)}
              <label className="flex items-center gap-2 text-sm"><input name="reviewed" required type="checkbox" />
                이 교재 원문에 근거한 교육내용과 교육 이수기준을 검토했습니다.</label>
              <button className={primaryClass} disabled={busy}>교재 버전 양식 저장</button>
            </form>
          </details>}

      </div>)}</div>
    </> : null}
    {message ? <p role="status" className="text-sm text-[#173968]">{message}</p> : null}
  </section>;
}
