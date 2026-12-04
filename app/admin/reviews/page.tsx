"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminGuard } from "@/app/components/auth/AdminGuard";
import { reviewApi } from "@/lib/reviews/client";

type AdminReview = Record<string, unknown> & { id: string; status: string; course_id: string; course_name: string; public_nickname: string; title: string; content: string; rating: number | null; report_count: number; created_at: string; rejection_reason?: string | null };
const labels: Record<string, string> = { pending: "승인대기", approved: "공개 중", rejected: "반려", hidden: "비공개" };

export default function AdminReviewsPage() {
  return <AdminGuard><AdminReviews /></AdminGuard>;
}

function AdminReviews() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [status, setStatus] = useState("pending");
  const [courseId, setCourseId] = useState("");
  const [reported, setReported] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const courses = useMemo(() => Array.from(new Map(reviews.map((review) => [review.course_id, review.course_name])).entries()), [reviews]);
  const load = useCallback(async () => {
    setLoading(true); setMessage("");
    try { const params = new URLSearchParams(); if (status) params.set("status", status); if (courseId) params.set("courseId", courseId); if (reported) params.set("reported", "true"); const data = await reviewApi(`/api/admin/reviews?${params}`, {}, true); setReviews(data.reviews || []); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : "후기를 불러오지 못했습니다."); }
    finally { setLoading(false); }
  }, [courseId, reported, status]);
  useEffect(() => { void load(); }, [load]);

  const act = async (review: AdminReview, action: "approve" | "reject" | "hide" | "delete") => {
    let reason = "";
    if (action === "delete") {
      if (!window.confirm("이 후기를 삭제 처리하시겠습니까? 공개 및 관리자 목록에서 즉시 제외되며 감사기록은 보존됩니다.")) return;
      reason = "관리자 삭제";
    } else if (action !== "approve") { reason = window.prompt(action === "reject" ? "작성자에게 안내할 수정 사유를 입력하세요." : "비공개 사유를 입력하세요.")?.trim() || ""; if (!reason) return; }
    try { await reviewApi("/api/admin/reviews/action", { method: "POST", body: JSON.stringify({ reviewId: review.id, action, reason }) }, true); await load(); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : "상태를 변경하지 못했습니다."); }
  };

  return (
    <main className="min-h-screen bg-[#EEF3F8] px-4 py-6 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-4 rounded-2xl border bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"><div><p className="text-xs font-black tracking-[.14em] text-[#2457C5]">ADMIN</p><h1 className="mt-2 text-2xl font-black">이용후기 관리</h1><p className="mt-2 text-sm text-slate-600">본문을 수정하지 않고 승인·반려·비공개·삭제 상태만 관리합니다.</p></div><Link href="/admin/dashboard" className="rounded-xl border px-4 py-2 text-center text-sm font-black">관리자 대시보드</Link></div>
        <div className="mt-5 grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-[180px_minmax(0,1fr)_auto_auto]">
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="min-h-11 rounded-xl border px-3"><option value="">전체 상태</option>{Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
          <select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="min-h-11 rounded-xl border px-3"><option value="">전체 교육과정</option>{courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
          <label className="flex min-h-11 items-center gap-2 rounded-xl border px-3 text-sm font-black"><input type="checkbox" checked={reported} onChange={(event) => setReported(event.target.checked)} /> 신고 후기만</label>
          <button onClick={() => void load()} className="rounded-xl bg-[#173968] px-4 text-sm font-black text-white">새로고침</button>
        </div>
        {message ? <p className="mt-4 rounded-xl border border-rose-200 bg-white p-4 text-sm font-bold text-rose-700">{message}</p> : null}
        {loading ? <p className="py-16 text-center font-bold">불러오는 중입니다.</p> : reviews.length ? <div className="mt-5 grid gap-4 lg:grid-cols-2">{reviews.map((review) => <article key={review.id} className="rounded-2xl border bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-500"><span>{new Date(review.created_at).toLocaleString("ko-KR")}</span><span>{labels[review.status] || review.status} · 신고 {review.report_count || 0}건</span></div><p className="mt-3 text-xs font-black text-[#2457C5]">{review.course_name} · {review.public_nickname}</p><h2 className="mt-2 text-lg font-black">{review.title}</h2><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{review.content}</p>{review.rejection_reason ? <p className="mt-3 rounded-lg bg-rose-50 p-3 text-sm font-bold text-rose-700">반려 사유: {review.rejection_reason}</p> : null}<div className="mt-5 flex flex-wrap gap-2">{review.status !== "approved" ? <button onClick={() => void act(review, "approve")} className="rounded-lg bg-[#176B68] px-4 py-2 text-sm font-black text-white">승인</button> : null}<button onClick={() => void act(review, "reject")} className="rounded-lg border border-amber-300 px-4 py-2 text-sm font-black text-amber-800">수정 요청·반려</button>{review.status !== "hidden" ? <button onClick={() => void act(review, "hide")} className="rounded-lg border border-rose-300 px-4 py-2 text-sm font-black text-rose-700">비공개</button> : null}<button onClick={() => void act(review, "delete")} className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-black text-white">삭제</button></div></article>)}</div> : <p className="mt-5 rounded-2xl border bg-white px-5 py-14 text-center font-bold text-slate-500">조건에 맞는 후기가 없습니다.</p>}
      </div>
    </main>
  );
}
