"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import ReviewCard from "@/app/components/review-card";
import { reviewApi, type MyReview, type PublicReview, type ReviewEligibility } from "@/lib/reviews/client";

type FormState = { enrollmentReference: string; publicNickname: string; title: string; content: string; rating: string };
const emptyForm: FormState = { enrollmentReference: "", publicNickname: "익명", title: "", content: "", rating: "" };
const statusLabel: Record<string, string> = { pending: "승인대기", approved: "공개 중", rejected: "수정 요청", hidden: "비공개" };

export default function ReviewsBoard() {
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [courseId, setCourseId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [writing, setWriting] = useState(false);
  const [myReviews, setMyReviews] = useState<MyReview[]>([]);
  const [eligibility, setEligibility] = useState<ReviewEligibility[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const loadPublic = useCallback(async () => {
    setLoading(true); setError("");
    try { const data = await reviewApi(`/api/reviews?limit=100${courseId ? `&courseId=${encodeURIComponent(courseId)}` : ""}`); setReviews(data.reviews || []); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "이용후기를 불러오지 못했습니다."); }
    finally { setLoading(false); }
  }, [courseId]);
  useEffect(() => { void loadPublic(); }, [loadPublic]);

  const courses = useMemo(() => Array.from(new Map(reviews.map((review) => [review.courseId, review.courseName])).entries()), [reviews]);

  const openWriter = async () => {
    setMessage("");
    try {
      const data = await reviewApi("/api/reviews/me", {}, true);
      setMyReviews(data.reviews || []); setEligibility(data.eligibility || []); setWriting(true);
      const first = (data.eligibility || []).find((item: ReviewEligibility) => !item.alreadyReviewed);
      setForm({ ...emptyForm, enrollmentReference: first?.enrollmentReference || "" }); setEditingId("");
    } catch (cause) {
      if (cause instanceof Error && cause.message.includes("로그인")) window.location.href = "/login?next=/reviews";
      else setMessage(cause instanceof Error ? cause.message : "후기 작성 자격을 확인하지 못했습니다.");
    }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      await reviewApi(editingId ? `/api/reviews/${editingId}` : "/api/reviews", { method: editingId ? "PATCH" : "POST", body: JSON.stringify(form) }, true);
      setMessage(editingId ? "수정된 후기가 승인대기로 전환되었습니다." : "후기가 등록되었습니다. 관리자 승인 후 공개됩니다.");
      const data = await reviewApi("/api/reviews/me", {}, true); setMyReviews(data.reviews || []); setEligibility(data.eligibility || []); setForm(emptyForm); setEditingId(""); await loadPublic();
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "후기를 저장하지 못했습니다."); }
    finally { setSaving(false); }
  };

  const edit = (review: MyReview) => {
    setEditingId(review.id); setForm({ enrollmentReference: review.enrollment_reference, publicNickname: review.public_nickname, title: review.title, content: review.content, rating: review.rating ? String(review.rating) : "" }); setMessage("");
  };

  const remove = async (review: MyReview) => {
    if (!window.confirm("이 후기를 비공개 처리하시겠습니까? 기록은 운영 감사 목적으로 보존됩니다.")) return;
    try { await reviewApi(`/api/reviews/${review.id}`, { method: "DELETE" }, true); const data = await reviewApi("/api/reviews/me", {}, true); setMyReviews(data.reviews || []); setEligibility(data.eligibility || []); await loadPublic(); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : "후기를 비공개 처리하지 못했습니다."); }
  };

  return (
    <main className="min-h-screen bg-[#DCEAFF] pb-20 text-[#102A43]">
      <section className="bg-[#173968] px-5 py-12 text-white sm:px-6 sm:py-16">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-black tracking-[.16em] text-[#AFCBFF]">RESET EDU REVIEWS</p>
            <h1 className="review-hero-title mt-3 text-3xl font-black sm:text-4xl">이용후기</h1>
            <div className="mt-4 max-w-3xl space-y-2 break-keep text-sm leading-7 text-[#DCE8F8] sm:text-base">
              <p className="font-black text-white">교육을 이용하면서 도움이 되었던 점을 알려주세요.</p>
              <p>교육내용과 수강 편의성, 수료증·이수증 발급, 재범방지계획서 작성, 심리상담 경험 등 실제 이용하신 내용을 자유롭게 작성해 주세요.</p>
              <p>회원님의 후기는 교육과정 선택을 고민하는 다른 이용자에게 도움이 됩니다.</p>
              <p className="font-black text-[#FFE6A8]">※ 개인정보와 구체적인 사건정보는 작성하지 마세요.</p>
            </div>
          </div>
          <button type="button" onClick={() => void openWriter()} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-white px-6 font-black text-[#173968] shadow-lg">이용후기 작성하기</button>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-8 sm:px-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-[#BFD1EA] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="text-sm font-black">교육과정별 보기 <select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="ml-2 min-h-10 rounded-lg border border-slate-300 bg-white px-3 font-semibold"><option value="">전체 과정 · 최신순</option>{courses.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
          <p className="text-xs font-semibold text-[#64748B]">모든 후기는 최신 작성일 순으로 표시됩니다.</p>
        </div>
        {message ? <p className="mt-4 rounded-xl border border-[#BFD1EA] bg-white px-4 py-3 text-sm font-bold text-[#173968]">{message}</p> : null}
        {loading ? <p className="py-16 text-center font-bold text-[#475569]">이용후기를 불러오는 중입니다.</p> : error ? <p className="py-16 text-center font-bold text-rose-700">{error}</p> : reviews.length ? <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{reviews.map((review) => <ReviewCard key={review.id} review={review} />)}</div> : <p className="mt-6 rounded-2xl border border-[#BFD1EA] bg-white px-5 py-16 text-center font-bold text-[#475569]">아직 등록된 이용후기가 없습니다. 교육을 이용하신 회원님의 첫 후기를 기다립니다.</p>}
      </section>

      {writing ? <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#0B1D35]/70 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="이용후기 작성"><div className="mx-auto max-w-3xl rounded-2xl bg-white p-5 shadow-2xl sm:p-7"><div className="flex items-start justify-between gap-4"><div><h2 className="text-2xl font-black">{editingId ? "내 후기 수정" : "이용후기 작성"}</h2><p className="mt-2 text-sm leading-6 text-rose-700">실명, 연락처, 이메일, 회원정보와 구체적인 사건 내용은 작성하지 마세요.</p></div><button type="button" onClick={() => setWriting(false)} className="rounded-lg border px-3 py-2 text-sm font-black">닫기</button></div>
          <form onSubmit={submit} className="mt-6 grid gap-4">
            <label className="text-sm font-black">이용 교육과정<select disabled={Boolean(editingId)} required value={form.enrollmentReference} onChange={(event) => setForm({ ...form, enrollmentReference: event.target.value })} className="mt-2 min-h-12 w-full rounded-xl border px-3"><option value="">결제한 수강권을 선택하세요</option>{eligibility.filter((item) => !item.alreadyReviewed || item.existingReviewId === editingId).map((item) => <option key={item.enrollmentReference} value={item.enrollmentReference}>{item.courseName}</option>)}</select></label>
            {!editingId && !eligibility.some((item) => !item.alreadyReviewed) ? <p className="rounded-xl bg-amber-50 p-4 text-sm font-bold text-amber-900">작성 가능한 결제 수강권이 없습니다. 같은 이용 건에는 후기 한 건만 작성할 수 있습니다.</p> : null}
            <label className="text-sm font-black">공개용 이름<input value={form.publicNickname} maxLength={12} onChange={(event) => setForm({ ...form, publicNickname: event.target.value })} className="mt-2 min-h-12 w-full rounded-xl border px-3" placeholder="익명 또는 안전한 별명" /></label>
            <label className="text-sm font-black">후기 제목<input required minLength={5} maxLength={80} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="mt-2 min-h-12 w-full rounded-xl border px-3" /></label>
            <label className="text-sm font-black">후기 본문<textarea required minLength={30} maxLength={3000} rows={8} value={form.content} onChange={(event) => setForm({ ...form, content: event.target.value })} className="mt-2 w-full rounded-xl border p-3" /></label>
            <label className="text-sm font-black">만족도 평가 (선택)<select value={form.rating} onChange={(event) => setForm({ ...form, rating: event.target.value })} className="mt-2 min-h-12 w-full rounded-xl border px-3"><option value="">평가하지 않음</option>{[5,4,3,2,1].map((rating) => <option key={rating} value={rating}>{rating}점</option>)}</select></label>
            <button disabled={saving || (!editingId && !form.enrollmentReference)} className="min-h-12 rounded-xl bg-[#173968] px-5 font-black text-white disabled:opacity-50">{saving ? "저장 중" : editingId ? "수정하고 재승인 요청" : "후기 등록"}</button>
          </form>
          {myReviews.length ? <section className="mt-8 border-t pt-6"><h3 className="font-black">내가 작성한 후기</h3><div className="mt-3 grid gap-3">{myReviews.map((review) => <article key={review.id} className="rounded-xl border bg-slate-50 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong>{review.title}</strong><span className="rounded-full bg-white px-2 py-1 text-xs font-black">{statusLabel[review.status] || review.status}</span></div>{review.rejection_reason ? <p className="mt-2 text-sm font-bold text-rose-700">수정 요청: {review.rejection_reason}</p> : null}<div className="mt-3 flex gap-2"><button type="button" onClick={() => edit(review)} className="rounded-lg border bg-white px-3 py-2 text-sm font-black">수정</button><button type="button" onClick={() => void remove(review)} className="rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-black text-rose-700">비공개 요청</button></div></article>)}</div></section> : null}
        </div></div> : null}
    </main>
  );
}
