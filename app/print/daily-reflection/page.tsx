"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { getUserProfile, getCertificateIdentity } from "@/lib/firebase/user-profile";
import { DAILY_REFLECTION_EXAMPLES } from "@/lib/daily-reflection/examples";
import { DAILY_REFLECTION_QUESTIONS, type DailyReflectionAnswers, type DailyReflectionRiskFlag } from "@/lib/daily-reflection/config";

type Reflection = {
  id: string;
  client_request_id: string;
  category_id: string;
  subject_date: string;
  risk_flag: DailyReflectionRiskFlag | null;
  answers: DailyReflectionAnswers;
  status: "draft" | "complete";
  created_at?: string;
  updated_at?: string;
  expires_at?: string;
};

type PrintIdentity = { name: string; dateOfBirth: string };

const apiBase = () => process.env.NEXT_PUBLIC_AUTH_API_BASE_URL?.replace(/\/$/, "") || "";
const koreaToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const dottedDate = (value?: string) => value ? value.slice(0, 10).replaceAll("-", ".") : "";
const dottedBirthDate = (value?: string) => {
  const digits = String(value || "").replace(/\D/g, "").slice(0, 8);
  return /^\d{8}$/.test(digits) ? `${digits.slice(0, 4)}.${digits.slice(4, 6)}.${digits.slice(6, 8)}.` : "";
};
const dateTime = (value?: string) => value ? new Date(value).toLocaleString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }) : "";
const riskLabel = (value: Reflection["risk_flag"]) => value === "yes" ? "있었음" : value === "no" ? "없었음" : "잘 모르겠음";
const safeFilenamePart = (value: string) => value.replace(/[^0-9A-Za-z가-힣_-]/g, "").slice(0, 40) || "회원";

async function loadReflections() {
  const user = await requireAuthenticatedUser();
  const response = await fetch(`${apiBase()}/api/daily-reflections`, { cache: "no-store", headers: { Authorization: `Bearer ${await user.getIdToken()}` } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || "출력할 기록을 불러오지 못했습니다.");
  return { user, identity: (payload.identity || {}) as Partial<PrintIdentity>, records: (payload.records || []) as Reflection[] };
}

function InfoCell({ label, value, wide = false }: { label: string; value?: string; wide?: boolean }) {
  return <><th>{label}</th><td colSpan={wide ? 3 : 1}>{value || " "}</td></>;
}

function ReflectionDocument({ record, identity, multiple, index, total }: { record: Reflection; identity: PrintIdentity; multiple: boolean; index: number; total: number }) {
  const courseTitle = DAILY_REFLECTION_EXAMPLES[record.category_id]?.courseTitle || "심리상담 종합과정";
  const authorLabel = `${identity.name || ""}${identity.dateOfBirth ? `(${dottedBirthDate(identity.dateOfBirth)})` : ""}`;
  return <article className="reflection-sheet">
    <header className="document-heading">
      <h1>재범방지 실천·성찰 일일기록지</h1>
      <p className="document-subtitle">작성자 본인의 자기성찰 및 재범예방 실천 기록</p>
      {multiple ? <p className="document-sequence">수록 기록 {index + 1} / {total}</p> : null}
    </header>

    <table className="identity-table" aria-label="작성자 기본정보"><tbody>
      <tr><InfoCell label="작성자 성명" value={authorLabel || " "} /><InfoCell label="교육유형" value={courseTitle} wide /></tr>
      <tr><InfoCell label="점검 대상일" value={dottedDate(record.subject_date)} /><InfoCell label="위험상황 유무" value={riskLabel(record.risk_flag)} wide /></tr>
    </tbody></table>

    <table className="reflection-table" aria-label="재범방지 실천 및 성찰 기록"><tbody>
      {DAILY_REFLECTION_QUESTIONS.map((question, questionIndex) => <tr key={question.key}>
        <th><span className="question-number">{String(questionIndex + 1).padStart(2, "0")}</span><span>{question.title}</span></th>
        <td><div className="answer-text">{record.answers[question.key] || " "}</div></td>
      </tr>)}
    </tbody></table>

  </article>;
}

function PrintView() {
  const searchParams = useSearchParams();
  const [records, setRecords] = useState<Reflection[]>([]);
  const [identity, setIdentity] = useState<PrintIdentity>({ name: "", dateOfBirth: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => { document.body.classList.add("daily-reflection-print-mode"); return () => document.body.classList.remove("daily-reflection-print-mode"); }, []);
  useEffect(() => { let cancelled = false; void (async () => { try {
    const requestedIds = new Set((searchParams.get("ids") || "").split(",").filter((id) => /^[0-9a-f-]{36}$/i.test(id)));
    const { user, identity: serverIdentity, records: allRecords } = await loadReflections();
    const selected = allRecords.filter((record) => !requestedIds.size || requestedIds.has(record.id)).sort((a, b) => a.subject_date.localeCompare(b.subject_date) || String(a.created_at).localeCompare(String(b.created_at)));
    if (!selected.length) throw new Error("출력할 유효한 기록이 없습니다.");
    const profile = await getUserProfile(user.uid).catch(() => null);
    const certificateIdentity = getCertificateIdentity(profile);
    if (!cancelled) { setRecords(selected); setIdentity({ name: serverIdentity.name || certificateIdentity.realName || profile?.realName || profile?.fullName || user.displayName || "", dateOfBirth: serverIdentity.dateOfBirth || certificateIdentity.dateOfBirth || profile?.dateOfBirth || profile?.birthDate || "" }); }
  } catch (caught) { if (!cancelled) setError(caught instanceof Error ? caught.message : "출력 문서를 만들지 못했습니다."); } finally { if (!cancelled) setLoading(false); } })(); return () => { cancelled = true; }; }, [searchParams]);

  const filename = useMemo(() => { if (!records.length) return "RESET_재범방지실천성찰기록"; const first = records[0].subject_date.replaceAll("-", ""); const last = records.at(-1)!.subject_date.replaceAll("-", ""); return `RESET_재범방지실천성찰기록_${safeFilenamePart(identity.name)}_${first}-${last}`; }, [records, identity.name]);
  const printDocument = () => { const previous = document.title; document.title = filename; window.addEventListener("afterprint", () => { document.title = previous; }, { once: true }); window.print(); };

  return <main className="daily-reflection-print-root">
    <style>{`
      body.daily-reflection-print-mode > header, body.daily-reflection-print-mode > footer { display:none !important; }
      body.daily-reflection-print-mode > div { min-height:0 !important; background:#e8ebef !important; }
      .daily-reflection-print-root{min-height:100vh;padding:24px 12px 48px;color:#181818;font-family:"Noto Sans KR","Pretendard","Malgun Gothic",sans-serif}
      .print-toolbar{position:sticky;top:12px;z-index:20;display:flex;align-items:center;justify-content:space-between;gap:16px;max-width:210mm;margin:0 auto 18px;padding:14px 16px;border:1px solid #cbd1d8;border-radius:12px;background:#fff;box-shadow:0 10px 28px rgba(15,23,42,.12)}
      .print-toolbar h2{font-size:16px;font-weight:800}.print-toolbar p{margin-top:3px;font-size:12px;color:#64748b}.print-toolbar button{min-height:44px;padding:0 20px;border:0;border-radius:8px;background:#173968;color:#fff;font-weight:800}
      .print-message{max-width:210mm;margin:40px auto;padding:28px;background:#fff;border:1px solid #bbb;text-align:center}
      .reflection-sheet{box-sizing:border-box;position:relative;width:210mm;min-height:297mm;margin:0 auto 20px;padding:12mm 12mm 14mm;background:#fff;box-shadow:0 16px 45px rgba(15,23,42,.16);page-break-after:always;break-after:page}
      .reflection-sheet:last-child{page-break-after:auto;break-after:auto}
      .document-heading{position:relative;text-align:center;border-bottom:.7pt solid #343a40;padding:5mm 0 7mm}
      .document-heading h1{margin:0 0 2mm;font-size:22pt;line-height:1.25;font-weight:800;letter-spacing:.05em}.document-subtitle{font-size:10pt;color:#555}.document-sequence{position:absolute;right:0;bottom:2.5mm;font-size:9pt;color:#555}
      table{width:100%;border-collapse:collapse;table-layout:fixed}.identity-table{margin-top:6mm;font-size:10.5pt}.identity-table th,.identity-table td{border:.6pt solid #3f474f;padding:2.8mm 2.5mm;vertical-align:middle}.identity-table th{width:30mm;background:#edf7fc;text-align:center;font-weight:700;white-space:nowrap}.identity-table td{width:auto}
      .reflection-table{margin-top:6mm;font-size:11.5pt}.reflection-table th,.reflection-table td{border:.6pt solid #3f474f;vertical-align:top}.reflection-table th{width:45mm;padding:4mm 3mm;background:#edf7fc;text-align:left;font-weight:750;line-height:1.55}.question-number{display:block;margin-bottom:2mm;font-size:10pt;color:#234f67}.reflection-table td{padding:4mm;line-height:1.75;background:#fff}.answer-text{min-height:17mm;white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word}
      a[href]::after{content:none !important}
      @page{size:A4 portrait;margin:12mm 12mm 14mm 12mm}
      @media print{
        html,body{width:210mm;background:#fff !important;-webkit-print-color-adjust:exact;print-color-adjust:exact}
        body.daily-reflection-print-mode > header,body.daily-reflection-print-mode > footer,.print-toolbar,.no-print,button,input,select,textarea{display:none !important}
        body.daily-reflection-print-mode > div{background:#fff !important}
        .daily-reflection-print-root{padding:0;background:#fff}
        .reflection-sheet{width:auto;min-height:271mm;margin:0;padding:0;box-shadow:none;page-break-after:always;break-after:page}
        .reflection-sheet:last-child{page-break-after:auto;break-after:auto}
        .document-heading,.identity-table,.reflection-table tr{break-inside:avoid;page-break-inside:avoid}
        .reflection-table td,.answer-text{overflow:visible}
        a,a:visited{color:inherit;text-decoration:none}a[href]::after{content:none !important}
      }
      @media(max-width:800px){.daily-reflection-print-root{padding:12px 0 32px}.print-toolbar{position:static;margin:0 12px 12px}.reflection-sheet{width:100%;min-height:auto;margin:0;padding:8mm 5mm;box-shadow:none}.document-heading h1{font-size:19pt}.identity-table,.reflection-table{font-size:9.5pt}.identity-table th{width:25mm}.reflection-table th{width:34mm;padding:3mm 2mm}.reflection-table td{padding:3mm}}
    `}</style>
    <div className="print-toolbar no-print"><div><h2>일일기록 출력 미리보기</h2><p>A4 문서 본문만 PDF 또는 프린터로 출력됩니다.</p></div><button type="button" disabled={loading || Boolean(error)} onClick={printDocument}>{loading ? "문서 준비 중" : "PDF 저장 / 인쇄"}</button></div>
    {loading ? <p className="print-message">출력 문서를 준비하고 있습니다…</p> : error ? <p className="print-message" role="alert">{error}</p> : records.map((record, index) => <ReflectionDocument key={record.id} record={record} identity={identity} multiple={records.length > 1} index={index} total={records.length} />)}
  </main>;
}

export default function DailyReflectionPrintPage() {
  return <Suspense fallback={<main className="print-message">출력 문서를 준비하고 있습니다…</main>}><PrintView /></Suspense>;
}
