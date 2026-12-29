"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { requireAuthenticatedUser } from "@/lib/firebase/session";
import { paymentApiUrl } from "@/lib/payment/attempt-log";
import { getApplicationProduct } from "@/lib/course/application-products";

type Attempt = Record<string, string | boolean | null | undefined>;
type Day = { day: string; visits: number; attempts: number; openFailed: number; cancelled: number; completed: number };
type Report = { days: Day[]; reasons: { reason: string; count: number }[]; attempts: Attempt[]; limited: boolean };
type Missing = { paymentId: string; paidAt: string; amount: number | null; orderName: string | null; uid: string | null };
type MissingReport = { checkedAt: string; days: number; checked: number; limited: boolean; missing: Missing[] };

async function adminGet<T>(path: string): Promise<T> {
  const user = await requireAuthenticatedUser();
  const response = await fetch(paymentApiUrl(path), { headers: { Authorization: "Bearer " + await user.getIdToken() } });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload?.message || "불러오지 못했습니다.");
  return payload as T;
}

const koreanDay = (offset = 0) => new Date(Date.now() + 9 * 3600_000 + offset * 86400_000).toISOString().slice(0, 10);
const time = (value: unknown) => value ? new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(new Date(String(value))) : "-";
const seconds = (from: unknown, to: unknown) => from && to ? `${((Date.parse(String(to)) - Date.parse(String(from))) / 1000).toFixed(1)}초` : "-";
const methods: Record<string, string> = { CARD: "카드", TRANSFER: "계좌이체", VIRTUAL_ACCOUNT: "무통장 입금", EASY_PAY: "간편결제" };
const reasons: Record<string, string> = {
  WINDOW_NOT_OPENED: "8초 안에 결제창이 안 열림", SDK_LOAD_FAILED: "결제 프로그램을 내려받지 못함", ORDER_REQUEST_FAILED: "주문 서버에 연결 못 함",
  WINDOW_CALL_FAILED: "결제창 호출 오류", POPUP_BLOCKED: "팝업 차단", ACTIVE_ENROLLMENT_EXISTS: "이미 결제한 교육", NAVER_PROFILE_INCOMPLETE: "네이버 가입 미완료",
};
const card = "rounded-2xl border border-[#d7deea] bg-white p-5";
const cell = "whitespace-nowrap border-t border-slate-100 px-3 py-2 text-left";

/** Red notice on the dashboard when a paid order has no course access. Shows nothing when all is well. */
export function PaidWithoutAccessAlert() {
  const [count, setCount] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    adminGet<MissingReport>("/api/admin/paid-without-access").then((report) => setCount(report.missing.length)).catch(() => setFailed(true));
  }, []);
  if (failed) return <p className="mb-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 font-bold text-amber-900">결제 후 수강 미개설 점검을 하지 못했습니다. <Link className="underline" href="/admin/payment-attempts">다시 점검하기</Link></p>;
  if (!count) return null;
  return <p role="alert" className="mb-4 rounded-2xl border border-red-300 bg-red-50 p-4 font-bold text-red-900">결제했는데 수강이 열리지 않은 주문이 {count}건 있습니다. <Link className="underline" href="/admin/payment-attempts">확인하기</Link></p>;
}

export function PaymentAttemptsAdminView() {
  const [from, setFrom] = useState(koreanDay(-6));
  const [to, setTo] = useState(koreanDay());
  const [report, setReport] = useState<Report | null>(null);
  const [missing, setMissing] = useState<MissingReport | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (first: string, last: string) => {
    setLoading(true);
    const results = await Promise.allSettled([
      adminGet<Report>(`/api/admin/payment-attempts?from=${first}&to=${last}`).then(setReport),
      adminGet<MissingReport>("/api/admin/paid-without-access").then(setMissing),
    ]);
    setErrors(results.flatMap((result, index) => result.status === "rejected" ? [`${index ? "수강 미개설 점검" : "결제 시도 기록"}: ${result.reason instanceof Error ? result.reason.message : "오류"}`] : []));
    setLoading(false);
  }, []);
  useEffect(() => { void load(koreanDay(-6), koreanDay()); }, [load]);

  return (
    <section className="space-y-5">
      <h2 className="text-3xl font-semibold">결제 시도 기록</h2>
      <form className="flex flex-wrap items-end gap-3" onSubmit={(event) => { event.preventDefault(); void load(from, to); }}>
        <label className="text-sm font-bold">시작일<input type="date" value={from} max={to} onChange={(event) => setFrom(event.target.value)} className="mt-1 block rounded-xl border border-[#d7deea] px-3 py-2" /></label>
        <label className="text-sm font-bold">종료일<input type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} className="mt-1 block rounded-xl border border-[#d7deea] px-3 py-2" /></label>
        <button type="submit" disabled={loading} className="rounded-xl bg-[#173968] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{loading ? "불러오는 중" : "조회"}</button>
      </form>
      {errors.map((error) => <p key={error} role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-900">{error}</p>)}

      <div className={card}>
        <h3 className="text-lg font-bold">결제했는데 수강이 안 열린 주문 (최근 14일)</h3>
        {!missing ? <p className="mt-2 text-sm">점검 전입니다.</p> : missing.missing.length === 0
          ? <p className="mt-2 text-sm">없습니다. 결제 완료 {missing.checked}건을 확인했습니다.{missing.limited ? " 최근 500건까지만 확인했습니다." : ""}</p>
          : <>
            <p className="mt-2 text-sm">결제 완료 {missing.checked}건 가운데 {missing.missing.length}건입니다. <Link className="font-bold underline" href="/admin/payments">결제관리</Link>에서 결제번호를 찾아 확인해 주세요. 같은 교육을 두 번 결제한 주문도 여기에 나옵니다.</p>
            <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr>{["결제 시각", "주문명", "금액", "결제번호", "회원번호"].map((label) => <th key={label} className={cell}>{label}</th>)}</tr></thead>
              <tbody>{missing.missing.map((row) => <tr key={row.paymentId}><td className={cell}>{time(row.paidAt)}</td><td className={cell}>{row.orderName || "-"}</td><td className={cell}>{row.amount?.toLocaleString("ko-KR") || "-"}원</td><td className={cell}>{row.paymentId}</td><td className={cell}>{row.uid || "-"}</td></tr>)}</tbody></table></div>
          </>}
      </div>

      {report ? <>
        <div className={card}>
          <h3 className="text-lg font-bold">날짜별</h3>
          <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr>{["날짜", "결제 화면 방문", "결제 시도", "결제창 못 엶", "취소", "완료"].map((label) => <th key={label} className={cell}>{label}</th>)}</tr></thead>
            <tbody>{report.days.map((day) => <tr key={day.day}><td className={cell}>{day.day}</td><td className={cell}>{day.visits}</td><td className={cell}>{day.attempts}</td><td className={`${cell} ${day.openFailed ? "font-bold text-red-700" : ""}`}>{day.openFailed}</td><td className={cell}>{day.cancelled}</td><td className={cell}>{day.completed}</td></tr>)}</tbody></table></div>
          {report.days.length === 0 ? <p className="mt-2 text-sm">이 기간에 기록이 없습니다.</p> : null}
          {report.limited ? <p className="mt-2 text-sm">1,000건까지만 집계했습니다. 기간을 줄여 주세요.</p> : null}
        </div>
        <div className={card}>
          <h3 className="text-lg font-bold">완료되지 않은 이유</h3>
          <ul className="mt-2 text-sm">{report.reasons.map((row) => <li key={row.reason}>{reasons[row.reason] || row.reason}: {row.count}건</li>)}</ul>
        </div>
        <div className={card}>
          <h3 className="text-lg font-bold">최근 시도</h3>
          <div className="mt-3 overflow-x-auto"><table className="w-full text-sm"><thead><tr>{["시작", "상품", "결제수단", "기기", "클릭 → 결제창 호출", "호출 → 열림", "결과", "번호"].map((label) => <th key={label} className={cell}>{label}</th>)}</tr></thead>
            <tbody>{report.attempts.filter((row) => row.clicked || row.reason).map((row) => <tr key={String(row.attemptId)}>
              <td className={cell}>{time(row.startedAt)}</td>
              <td className={cell}>{getApplicationProduct(String(row.categoryId), String(row.productId))?.title || String(row.productId || "-")}</td>
              <td className={cell}>{methods[String(row.method)] || "-"}</td>
              <td className={cell}>{row.device || "-"}</td>
              <td className={cell}>{seconds(row.stage_click, row.stage_window_requested)}</td>
              <td className={cell}>{seconds(row.stage_window_requested, row.stage_window_opened)}</td>
              <td className={cell}>{row.completed ? "완료" : row.reason ? reasons[String(row.reason)] || row.reason : "진행 중"}</td>
              <td className={cell}>{row.attemptId}</td>
            </tr>)}</tbody></table></div>
        </div>
      </> : null}
    </section>
  );
}
